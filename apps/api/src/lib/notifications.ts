import nodemailer from 'nodemailer';
import { prisma } from './prisma';
import { eventBus } from './events';

function getMailTransport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

export async function sendCustomerEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  const transport = getMailTransport();
  if (!transport) {
    console.log(`[Email:Dev] To=${params.to} | Subject="${params.subject}" | ${params.text}`);
    return;
  }

  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || 'MiyxMoto Shop <no-reply@miyxmoto.local>',
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
  } catch (err) {
    console.error('[Email] Failed to send email:', err);
  }
}

export async function notifyAdmins(params: {
  title: string;
  body: string;
  type: 'NEW_ORDER' | 'PAYMENT_VERIFIED' | 'MANUAL_PAYMENT' | 'NEW_REVIEW' | 'ORDER_ATTENTION';
  entityId?: string;
  deepLinkScreen?: string;
}) {
  const notification = await prisma.notification.create({
    data: {
      audience: 'ADMIN',
      title: params.title,
      body: params.body,
      type: params.type,
      entityId: params.entityId ?? null,
    },
  });

  eventBus.broadcast('notification.created', { notification }, true);

  // Dispatch push notifications to registered admin mobile devices (Expo Push / FCM)
  const tokens = await prisma.notificationDeviceToken.findMany({
    where: { isActive: true },
    select: { token: true },
  });

  const expoTokens = tokens
    .map((t) => t.token)
    .filter((t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken['));

  if (expoTokens.length > 0) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (process.env.EXPO_PUSH_ACCESS_TOKEN) {
        headers.Authorization = `Bearer ${process.env.EXPO_PUSH_ACCESS_TOKEN}`;
      }
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers,
        body: JSON.stringify(
          expoTokens.map((to) => ({
            to,
            sound: 'default',
            title: params.title,
            body: params.body,
            data: {
              type: params.type,
              entityId: params.entityId,
              screen: params.deepLinkScreen || 'OrderDetail',
            },
          })),
        ),
      });
    } catch (err) {
      console.error('[Push] Failed to send Expo push notifications:', err);
    }
  }

  return notification;
}
