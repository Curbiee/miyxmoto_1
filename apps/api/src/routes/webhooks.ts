import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { eventBus } from '../lib/events';
import { notifyAdmins, sendCustomerEmail } from '../lib/notifications';
import { verifyPaymongoWebhookSignature } from '../lib/paymongo';

const router = Router();

async function markPaymentPaidIdempotent(params: {
  gatewayRef: string;
  idempotencyKey: string;
  rawPayload: string;
}) {
  const existingKey = await prisma.payment.findUnique({
    where: { idempotencyKey: params.idempotencyKey },
  });
  if (existingKey) {
    return { alreadyProcessed: true };
  }

  const payment = await prisma.payment.findUnique({
    where: { gatewayRef: params.gatewayRef },
    include: { order: true },
  });

  if (!payment) {
    return { notFound: true };
  }

  if (payment.status === 'PAID') {
    return { alreadyProcessed: true };
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: 'PAID',
        paidAt: now,
        idempotencyKey: params.idempotencyKey,
        rawPayload: params.rawPayload,
      },
    });

    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        status: 'PAID',
        paymentStatus: 'PAID',
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: payment.orderId,
        fromStatus: payment.order.status,
        toStatus: 'PAID',
        customerMessage: 'Payment verified! Your order is now queued for fulfillment.',
      },
    });
  });

  eventBus.broadcast('order.updated', {
    orderId: payment.orderId,
    orderRef: payment.order.orderRef,
    status: 'PAID',
    paymentStatus: 'PAID',
  });
  eventBus.broadcast('payment.updated', {
    orderId: payment.orderId,
    status: 'PAID',
  });

  await notifyAdmins({
    title: `Paid Order ${payment.order.orderRef}`,
    body: `Payment verified for ${payment.order.customerName}. Ready for manual fulfillment.`,
    type: 'PAYMENT_VERIFIED',
    entityId: payment.orderId,
    deepLinkScreen: 'OrderDetail',
  });

  await sendCustomerEmail({
    to: payment.order.customerEmail,
    subject: `Payment Confirmed - ${payment.order.orderRef}`,
    text: `Hi ${payment.order.customerName}, your payment for order ${payment.order.orderRef} has been verified. We will begin processing it shortly.`,
  });

  return { alreadyProcessed: false, orderId: payment.orderId };
}

router.post('/paymongo', async (req, res) => {
  const rawBody =
    typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  const signature = req.header('paymongo-signature');

  if (!verifyPaymongoWebhookSignature(rawBody, signature)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const eventId: string = event?.data?.id || `evt_${Date.now()}`;
  const eventType: string = event?.data?.attributes?.type || '';
  const resourceData = event?.data?.attributes?.data;
  const gatewayRef: string | undefined =
    resourceData?.id || resourceData?.attributes?.checkout_session_id;

  if (!gatewayRef) {
    return res.status(200).json({ received: true, ignored: 'No gateway reference' });
  }

  if (
    eventType === 'checkout_session.payment.paid' ||
    eventType === 'payment.paid'
  ) {
    const result = await markPaymentPaidIdempotent({
      gatewayRef,
      idempotencyKey: eventId,
      rawPayload: rawBody,
    });
    return res.json({ received: true, ...result });
  }

  if (eventType === 'payment.failed' || eventType === 'checkout_session.expired') {
    const newPayStatus = eventType === 'checkout_session.expired' ? 'EXPIRED' : 'FAILED';
    const payment = await prisma.payment.findUnique({
      where: { gatewayRef },
      include: { order: true },
    });
    if (payment && payment.status === 'PENDING') {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: newPayStatus, rawPayload: rawBody },
        });
        if (newPayStatus === 'EXPIRED') {
          await tx.order.update({
            where: { id: payment.orderId },
            data: { status: 'EXPIRED', paymentStatus: 'EXPIRED' },
          });
          await tx.orderStatusHistory.create({
            data: {
              orderId: payment.orderId,
              fromStatus: payment.order.status,
              toStatus: 'EXPIRED',
              customerMessage: 'Payment session expired before payment was completed.',
            },
          });
        } else {
          await tx.order.update({
            where: { id: payment.orderId },
            data: { paymentStatus: 'FAILED' },
          });
        }
      });

      eventBus.broadcast('order.updated', {
        orderId: payment.orderId,
        orderRef: payment.order.orderRef,
      });

      await sendCustomerEmail({
        to: payment.order.customerEmail,
        subject: `Payment ${newPayStatus} - ${payment.order.orderRef}`,
        text: `Hi ${payment.order.customerName}, your payment for order ${payment.order.orderRef} was ${newPayStatus.toLowerCase()}.`,
      });
    }
    return res.json({ received: true, status: newPayStatus });
  }

  return res.json({ received: true, ignored: eventType });
});

// Sandbox verification endpoint (only active when PAYMONGO_SECRET_KEY is not set)
router.post('/sandbox-verify', async (req, res) => {
  if (process.env.PAYMONGO_SECRET_KEY?.trim()) {
    return res.status(403).json({ error: 'Sandbox verification is disabled in live gateway mode' });
  }

  const gatewayRef = typeof req.body?.gatewayRef === 'string' ? req.body.gatewayRef.trim() : '';
  if (!gatewayRef.startsWith('pm_sandbox_')) {
    return res.status(400).json({ error: 'Invalid sandbox reference' });
  }

  const result = await markPaymentPaidIdempotent({
    gatewayRef,
    idempotencyKey: `sandbox_${gatewayRef}`,
    rawPayload: JSON.stringify({ sandbox: true, gatewayRef }),
  });

  if (result.notFound) {
    return res.status(404).json({ error: 'Payment session not found' });
  }

  return res.json({ ok: true, ...result });
});

export default router;
