import crypto from 'crypto';
import { PaymentMethod } from '@miyxmoto/shared';

interface CreateGatewaySessionParams {
  orderRef: string;
  amountCentavos: number;
  method: PaymentMethod;
  customerName: string;
  customerEmail: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
}

export interface GatewaySessionResult {
  provider: 'PAYMONGO' | 'MANUAL';
  gatewayRef: string;
  checkoutUrl: string | null;
  qrData: string | null;
  expiresAt: Date;
  isSandbox: boolean;
}

export async function createPaymentSession(
  params: CreateGatewaySessionParams,
): Promise<GatewaySessionResult> {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  if (params.method === 'MANUAL') {
    return {
      provider: 'MANUAL',
      gatewayRef: `MAN-${params.orderRef}-${Date.now()}`,
      checkoutUrl: null,
      qrData: null,
      expiresAt,
      isSandbox: false,
    };
  }

  const secretKey = process.env.PAYMONGO_SECRET_KEY?.trim();
  if (!secretKey) {
    // Development / unconfigured gateway fallback: generates a sandbox session
    // Order remains PENDING_PAYMENT until verified via webhook or sandbox-verify endpoint
    const gatewayRef = `pm_sandbox_${params.orderRef}_${crypto.randomBytes(4).toString('hex')}`;
    const qrPayload =
      params.method === 'QRPH'
        ? `00020101021227680012com.p2pqrph0111MIYXMOTO0216${params.orderRef}520459995303608540${(
            params.amountCentavos / 100
          ).toFixed(2)}5802PH5913MiyxMoto Shop6006Manila6304ABCD`
        : null;

    return {
      provider: 'PAYMONGO',
      gatewayRef,
      checkoutUrl: `${params.successUrl}&sandboxRef=${encodeURIComponent(gatewayRef)}`,
      qrData: qrPayload,
      expiresAt,
      isSandbox: true,
    };
  }

  const paymentMethodTypes =
    params.method === 'GCASH'
      ? ['gcash']
      : params.method === 'QRPH'
        ? ['qrph']
        : ['gcash', 'qrph', 'paymaya', 'card'];

  const authHeader = `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`;

  const response = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      data: {
        attributes: {
          billing: {
            name: params.customerName,
            email: params.customerEmail,
          },
          send_email_receipt: true,
          show_description: true,
          show_line_items: true,
          description: params.description,
          reference_number: params.orderRef,
          payment_method_types: paymentMethodTypes,
          line_items: [
            {
              currency: 'PHP',
              amount: params.amountCentavos,
              name: `MiyxMoto Order ${params.orderRef}`,
              quantity: 1,
            },
          ],
          success_url: params.successUrl,
          cancel_url: params.cancelUrl,
        },
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`PayMongo checkout session failed (${response.status}): ${errBody}`);
  }

  const json = (await response.json()) as {
    data: {
      id: string;
      attributes: {
        checkout_url?: string;
      };
    };
  };

  return {
    provider: 'PAYMONGO',
    gatewayRef: json.data.id,
    checkoutUrl: json.data.attributes.checkout_url ?? null,
    qrData: null,
    expiresAt,
    isSandbox: false,
  };
}

export function verifyPaymongoWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
): boolean {
  const webhookSecret = process.env.PAYMONGO_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    // Allow local dev testing only when webhook secret is unset
    return process.env.NODE_ENV !== 'production';
  }
  if (!signatureHeader) return false;

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((part) => {
      const [k, v] = part.split('=');
      return [k?.trim(), v?.trim()];
    }),
  );

  const timestamp = parts.t;
  const sig = parts.li || parts.te;
  if (!timestamp || !sig) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(sig, 'utf8');
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}
