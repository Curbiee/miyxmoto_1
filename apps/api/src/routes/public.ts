import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  createOrderSchema,
  ProductCustomFieldDTO,
  submitReviewSchema,
  trackOrderSchema,
  validateDynamicFieldValues,
} from '@miyxmoto/shared';
import { prisma } from '../lib/prisma';
import { eventBus } from '../lib/events';
import { notifyAdmins, sendCustomerEmail } from '../lib/notifications';
import { createPaymentSession } from '../lib/paymongo';
import { publicOrderRateLimiter } from '../middleware/auth';

const router = Router();

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const proofUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `proof-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP screenshots up to 5MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

function parseValidationRules(raw: string | null) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function mapCustomField(f: {
  id: string;
  productId: string;
  variationId: string | null;
  fieldKey: string;
  label: string;
  fieldType: string;
  placeholder: string | null;
  instructions: string | null;
  isRequired: boolean;
  validationRules: string | null;
  displayOrder: number;
  isActive: boolean;
}): ProductCustomFieldDTO {
  return {
    id: f.id,
    productId: f.productId,
    variationId: f.variationId,
    fieldKey: f.fieldKey,
    label: f.label,
    fieldType: f.fieldType as ProductCustomFieldDTO['fieldType'],
    placeholder: f.placeholder,
    instructions: f.instructions,
    isRequired: f.isRequired,
    validationRules: parseValidationRules(f.validationRules),
    displayOrder: f.displayOrder,
    isActive: f.isActive,
  };
}

function generateOrderRef(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MXM-${y}${m}${d}-${rand}`;
}

router.get('/settings', async (_req, res) => {
  let settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.storeSettings.create({ data: { id: 'default' } });
  }
  return res.json({
    storeName: settings.storeName,
    tagline: settings.tagline,
    logoUrl: settings.logoUrl,
    description: settings.description,
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    socialLinks: JSON.parse(settings.socialLinksJson || '{}'),
    announcementText: settings.announcementText,
    banners: JSON.parse(settings.bannersJson || '[]'),
    enabledPaymentMethods: JSON.parse(settings.enabledPaymentMethods || '["GCASH","QRPH","MANUAL"]'),
    manualPaymentInstructions: settings.manualPaymentInstructions,
    gcashAccountName: settings.gcashAccountName,
    gcashAccountNumber: settings.gcashAccountNumber,
    gcashQrUrl: settings.gcashQrUrl,
    maribankAccountName: settings.maribankAccountName,
    maribankAccountNumber: settings.maribankAccountNumber,
    maribankQrUrl: settings.maribankQrUrl,
    currency: settings.currency,
    timezone: settings.timezone,
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
  });
});

router.get('/categories', async (_req, res) => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
  return res.json({ categories });
});

router.get('/products', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const featured = req.query.featured === 'true';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';

  const where: Record<string, unknown> = { isActive: true };
  if (featured) where.isFeatured = true;
  if (categorySlug) {
    where.category = { slug: categorySlug, isActive: true };
  }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      category: true,
      variations: {
        orderBy: [{ displayOrder: 'asc' }, { priceCentavos: 'asc' }],
      },
      customFields: {
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }],
      },
      reviews: {
        where: { status: 'APPROVED' },
        select: { rating: true },
      },
    },
    orderBy:
      sort === 'bestsellers'
        ? [{ salesCount: 'desc' }, { createdAt: 'desc' }]
        : sort === 'price_asc'
          ? [{ basePriceCentavos: 'asc' }]
          : sort === 'price_desc'
            ? [{ basePriceCentavos: 'desc' }]
            : [{ isFeatured: 'desc' }, { salesCount: 'desc' }, { createdAt: 'desc' }],
  });

  const mapped = products.map((p) => {
    const ratings = p.reviews.map((r) => r.rating);
    const avg =
      ratings.length > 0
        ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
        : null;
    return {
      ...p,
      customFields: p.customFields.map(mapCustomField),
      approvedReviewsCount: ratings.length,
      averageRating: avg,
      reviews: undefined,
    };
  });

  return res.json({ products: mapped });
});

router.get('/products/:slug', async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { slug: req.params.slug, isActive: true },
    include: {
      category: true,
      variations: { orderBy: [{ displayOrder: 'asc' }, { priceCentavos: 'asc' }] },
      customFields: {
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }],
      },
      reviews: {
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const ratings = product.reviews.map((r) => r.rating);
  const avg =
    ratings.length > 0
      ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
      : null;

  return res.json({
    product: {
      ...product,
      customFields: product.customFields.map(mapCustomField),
      approvedReviewsCount: ratings.length,
      averageRating: avg,
    },
  });
});

router.post('/orders', publicOrderRateLimiter, async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid checkout payload',
    });
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  if (settings?.maintenanceMode) {
    return res.status(503).json({
      error: settings.maintenanceMessage || 'Store is currently in maintenance mode.',
    });
  }

  const enabledMethods: string[] = settings
    ? JSON.parse(settings.enabledPaymentMethods || '[]')
    : ['GCASH', 'QRPH', 'MANUAL'];

  if (!enabledMethods.includes(parsed.data.paymentMethod)) {
    return res.status(400).json({ error: 'Selected payment method is currently disabled.' });
  }

  // Authoritative server-side lookup & price calculation
  let totalCentavos = 0;
  const resolvedItems: Array<{
    productId: string;
    variationId: string;
    productNameSnapshot: string;
    variationNameSnapshot: string;
    unitPriceCentavos: number;
    quantity: number;
    subtotalCentavos: number;
    fieldEntries: Array<{ fieldKey: string; label: string; value: string }>;
  }> = [];

  for (const item of parsed.data.items) {
    const product = await prisma.product.findFirst({
      where: { id: item.productId, isActive: true, isAvailable: true },
      include: {
        variations: true,
        customFields: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
      },
    });

    if (!product) {
      return res.status(400).json({ error: 'One or more products are no longer available.' });
    }

    const variation = product.variations.find(
      (v) => v.id === item.variationId && v.isAvailable,
    );
    if (!variation) {
      return res.status(400).json({
        error: `Selected variation for ${product.name} is unavailable.`,
      });
    }

    // Applicable fields = product-wide fields (variationId null) + variation-specific fields
    const applicableFields = product.customFields
      .filter((f) => f.variationId === null || f.variationId === variation.id)
      .map(mapCustomField);

    const fieldErrors = validateDynamicFieldValues(applicableFields, item.fieldValues);
    if (Object.keys(fieldErrors).length > 0) {
      const firstErr = Object.values(fieldErrors)[0];
      return res.status(400).json({ error: firstErr, fieldErrors });
    }

    const subtotalCentavos = variation.priceCentavos * item.quantity;
    totalCentavos += subtotalCentavos;

    const fieldEntries = applicableFields
      .filter((f) => (item.fieldValues[f.fieldKey] ?? '').trim() !== '')
      .map((f) => ({
        fieldKey: f.fieldKey,
        label: f.label,
        value: item.fieldValues[f.fieldKey].trim(),
      }));

    resolvedItems.push({
      productId: product.id,
      variationId: variation.id,
      productNameSnapshot: product.name,
      variationNameSnapshot: variation.name,
      unitPriceCentavos: variation.priceCentavos,
      quantity: item.quantity,
      subtotalCentavos,
      fieldEntries,
    });
  }

  const orderRef = generateOrderRef();
  const webUrl = process.env.PUBLIC_WEB_URL || 'http://localhost:3000';
  const session = await createPaymentSession({
    orderRef,
    amountCentavos: totalCentavos,
    method: parsed.data.paymentMethod,
    customerName: parsed.data.customerName,
    customerEmail: parsed.data.customerEmail,
    description: resolvedItems
      .map((i) => `${i.productNameSnapshot} (${i.variationNameSnapshot}) x${i.quantity}`)
      .join(', '),
    successUrl: `${webUrl}/orders?ref=${encodeURIComponent(orderRef)}&email=${encodeURIComponent(
      parsed.data.customerEmail,
    )}`,
    cancelUrl: `${webUrl}/checkout?cancelled=${encodeURIComponent(orderRef)}`,
  });

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderRef,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail.toLowerCase(),
        customerPhone: parsed.data.customerPhone || null,
        totalCentavos,
        currency: 'PHP',
        status: 'PENDING_PAYMENT',
        paymentStatus: 'PENDING',
        paymentMethod: parsed.data.paymentMethod,
      },
    });

    for (const item of resolvedItems) {
      const createdItem = await tx.orderItem.create({
        data: {
          orderId: created.id,
          productId: item.productId,
          variationId: item.variationId,
          productNameSnapshot: item.productNameSnapshot,
          variationNameSnapshot: item.variationNameSnapshot,
          unitPriceCentavos: item.unitPriceCentavos,
          quantity: item.quantity,
          subtotalCentavos: item.subtotalCentavos,
        },
      });

      if (item.fieldEntries.length > 0) {
        await tx.orderCustomFieldValue.createMany({
          data: item.fieldEntries.map((fv) => ({
            orderId: created.id,
            orderItemId: createdItem.id,
            fieldKey: fv.fieldKey,
            label: fv.label,
            value: fv.value,
          })),
        });
      }
    }

    await tx.payment.create({
      data: {
        orderId: created.id,
        provider: session.provider,
        method: parsed.data.paymentMethod,
        gatewayRef: session.gatewayRef,
        checkoutUrl: session.checkoutUrl,
        qrData: session.qrData,
        amountCentavos: totalCentavos,
        currency: 'PHP',
        status: 'PENDING',
        expiresAt: session.expiresAt,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: created.id,
        fromStatus: null,
        toStatus: 'PENDING_PAYMENT',
        customerMessage: 'Order submitted. Awaiting payment verification.',
      },
    });

    return created;
  });

  eventBus.broadcast('order.created', {
    orderId: order.id,
    orderRef: order.orderRef,
    totalCentavos: order.totalCentavos,
  });

  await notifyAdmins({
    title: `New Order ${order.orderRef}`,
    body: `${order.customerName} placed an order (${order.paymentMethod}).`,
    type: 'NEW_ORDER',
    entityId: order.id,
    deepLinkScreen: 'OrderDetail',
  });

  await sendCustomerEmail({
    to: order.customerEmail,
    subject: `Order Received - ${order.orderRef}`,
    text: `Hi ${order.customerName}, thank you for your order ${order.orderRef}. Please complete your payment to begin fulfillment.`,
  });

  return res.status(201).json({
    order: {
      id: order.id,
      orderRef: order.orderRef,
      totalCentavos: order.totalCentavos,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
    },
    payment: {
      gatewayRef: session.gatewayRef,
      checkoutUrl: session.checkoutUrl,
      qrData: session.qrData,
      expiresAt: session.expiresAt,
      isSandbox: session.isSandbox,
    },
  });
});

router.post(
  '/orders/upload-proof',
  publicOrderRateLimiter,
  proofUpload.single('screenshot'),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a receipt screenshot image.' });
    }
    const publicBase = process.env.PUBLIC_API_URL || 'http://localhost:4000';
    return res.status(201).json({
      url: `${publicBase}/uploads/${req.file.filename}`,
      filename: req.file.filename,
    });
  },
);

router.post('/orders/manual-proof', publicOrderRateLimiter, async (req, res) => {
  const orderRef = typeof req.body?.orderRef === 'string' ? req.body.orderRef.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const manualRef = typeof req.body?.manualRef === 'string' ? req.body.manualRef.trim() : '';
  const manualProofUrl =
    typeof req.body?.manualProofUrl === 'string' ? req.body.manualProofUrl.trim() : null;

  if (!orderRef || !email || (!manualRef && !manualProofUrl)) {
    return res
      .status(400)
      .json({ error: 'Order reference, email, and either a reference number or receipt screenshot are required.' });
  }

  const order = await prisma.order.findFirst({
    where: { orderRef, customerEmail: email },
    include: { payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });

  if (!order) {
    return res.status(404).json({ error: 'Order not found for the provided reference and email.' });
  }

  const latestPayment = order.payments[0];
  if (!latestPayment || latestPayment.status === 'PAID') {
    return res.status(400).json({ error: 'Order payment is already verified or unavailable.' });
  }

  // IMPORTANT: Never mark order PAID automatically on manual submission!
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: latestPayment.id },
      data: {
        manualRef: manualRef || 'Screenshot Submitted',
        manualProofUrl,
        status: 'AWAITING_REVIEW',
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'AWAITING_REVIEW' },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: order.status,
        customerMessage: `Payment proof submitted${manualRef ? ` (Ref: ${manualRef})` : ''} for admin verification.`,
      },
    });
  });

  eventBus.broadcast('order.updated', { orderId: order.id, orderRef: order.orderRef });

  await notifyAdmins({
    title: `Manual Payment Submitted: ${order.orderRef}`,
    body: `Reference ${manualRef} needs administrator review before fulfillment.`,
    type: 'MANUAL_PAYMENT',
    entityId: order.id,
    deepLinkScreen: 'OrderDetail',
  });

  return res.json({
    ok: true,
    message: 'Payment reference submitted. An administrator will verify your payment shortly.',
  });
});

router.post('/orders/track', publicOrderRateLimiter, async (req, res) => {
  const parsed = trackOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid tracking request' });
  }

  const order = await prisma.order.findFirst({
    where: {
      orderRef: parsed.data.orderRef.toUpperCase(),
      customerEmail: parsed.data.email.toLowerCase(),
    },
    include: {
      items: true,
      fieldValues: true,
      payments: { orderBy: { createdAt: 'desc' }, take: 1 },
      statusHistory: { orderBy: { createdAt: 'asc' } },
      reviews: { select: { productId: true, rating: true, status: true } },
    },
  });

  if (!order) {
    return res.status(404).json({
      error: 'No matching order found. Please check your Order Reference and Checkout Email.',
    });
  }

  const latestPayment = order.payments[0];
  return res.json({
    order: {
      orderRef: order.orderRef,
      customerName: order.customerName,
      totalCentavos: order.totalCentavos,
      currency: order.currency,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      customerNote: order.customerNote,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      completedAt: order.completedAt,
      items: order.items,
      fieldValues: order.fieldValues.map((fv) => ({
        label: fv.label,
        value: fv.value,
      })),
      payment: latestPayment
        ? {
            gatewayRef: latestPayment.gatewayRef,
            checkoutUrl: latestPayment.checkoutUrl,
            qrData: latestPayment.qrData,
            status: latestPayment.status,
            manualRef: latestPayment.manualRef,
            expiresAt: latestPayment.expiresAt,
            paidAt: latestPayment.paidAt,
          }
        : null,
      statusHistory: order.statusHistory.map((h) => ({
        toStatus: h.toStatus,
        customerMessage: h.customerMessage,
        createdAt: h.createdAt,
      })),
      reviewedProductIds: order.reviews.map((r) => r.productId),
      canReview: order.status === 'COMPLETED',
    },
  });
});

router.post('/orders/track/review', publicOrderRateLimiter, async (req, res) => {
  const parsed = submitReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review data' });
  }

  const order = await prisma.order.findFirst({
    where: {
      orderRef: parsed.data.orderRef.toUpperCase(),
      customerEmail: parsed.data.email.toLowerCase(),
    },
    include: { items: true },
  });

  if (!order) {
    return res.status(404).json({ error: 'Order not found for the provided reference and email.' });
  }

  if (order.status !== 'COMPLETED') {
    return res.status(400).json({ error: 'Reviews can only be submitted after order completion.' });
  }

  const purchased = order.items.some((i) => i.productId === parsed.data.productId);
  if (!purchased) {
    return res.status(400).json({ error: 'Product is not part of this order.' });
  }

  const existing = await prisma.review.findUnique({
    where: {
      orderId_productId: {
        orderId: order.id,
        productId: parsed.data.productId,
      },
    },
  });

  if (existing) {
    return res.status(409).json({ error: 'You have already reviewed this product for this order.' });
  }

  const review = await prisma.review.create({
    data: {
      orderId: order.id,
      productId: parsed.data.productId,
      customerName: order.customerName,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      status: 'PENDING',
    },
  });

  await notifyAdmins({
    title: `New Review (${review.rating}/5)`,
    body: `${order.customerName} submitted a review awaiting moderation.`,
    type: 'NEW_REVIEW',
    entityId: review.id,
    deepLinkScreen: 'Reviews',
  });

  return res.status(201).json({
    ok: true,
    message: 'Thank you! Your review has been submitted and is pending moderation.',
  });
});

export default router;
