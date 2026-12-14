import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  ALLOWED_ORDER_TRANSITIONS,
  categoryInputSchema,
  customFieldInputSchema,
  isSensitiveOrderTransition,
  moderateReviewSchema,
  OrderStatus,
  productInputSchema,
  slugify,
  updateOrderStatusSchema,
} from '@miyxmoto/shared';
import { prisma } from '../lib/prisma';
import { eventBus } from '../lib/events';
import { recordAuditLog } from '../lib/audit';
import { sendCustomerEmail } from '../lib/notifications';
import { requireAdmin } from '../middleware/auth';

const router = Router();
router.use(requireAdmin);

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WebP images up to 5MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

router.post('/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }
  const publicBase = process.env.PUBLIC_API_URL || 'http://localhost:4000';
  const url = `${publicBase}/uploads/${req.file.filename}`;
  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPLOAD_IMAGE',
    entityType: 'Media',
    details: { filename: req.file.filename, size: req.file.size },
    ipAddress: req.ip,
  });
  return res.status(201).json({ url, filename: req.file.filename });
});

router.get('/overview', async (_req, res) => {
  const [orders, unreadNotifications, pendingReviews] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    }),
    prisma.notification.count({ where: { audience: 'ADMIN', isRead: false } }),
    prisma.review.count({ where: { status: 'PENDING' } }),
  ]);

  const counts = {
    totalOrders: orders.length,
    pendingPayment: 0,
    paid: 0,
    processing: 0,
    completed: 0,
    cancelled: 0,
    expired: 0,
    refunded: 0,
  };

  let totalSalesCentavos = 0;
  let todaySalesCentavos = 0;

  const manilaToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const dailyMap = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
    dailyMap.set(key, 0);
  }

  for (const o of orders) {
    if (o.status === 'PENDING_PAYMENT') counts.pendingPayment++;
    if (o.status === 'PAID') counts.paid++;
    if (o.status === 'PROCESSING') counts.processing++;
    if (o.status === 'COMPLETED') counts.completed++;
    if (o.status === 'CANCELLED') counts.cancelled++;
    if (o.status === 'EXPIRED') counts.expired++;
    if (o.status === 'REFUNDED') counts.refunded++;

    const isRevenue = ['PAID', 'PROCESSING', 'COMPLETED'].includes(o.status);
    if (isRevenue) {
      totalSalesCentavos += o.totalCentavos;
      const dayKey = new Date(o.createdAt).toLocaleDateString('en-CA', {
        timeZone: 'Asia/Manila',
      });
      if (dayKey === manilaToday) {
        todaySalesCentavos += o.totalCentavos;
      }
      if (dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, (dailyMap.get(dayKey) || 0) + o.totalCentavos);
      }
    }
  }

  const salesChart = Array.from(dailyMap.entries()).map(([date, salesCentavos]) => ({
    date,
    salesCentavos,
  }));

  return res.json({
    totalSalesCentavos,
    todaySalesCentavos,
    counts,
    unreadNotifications,
    pendingReviews,
    salesChart,
    recentOrders: orders.slice(0, 8),
  });
});

router.get('/notifications', async (_req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { audience: 'ADMIN' },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  return res.json({ notifications });
});

router.patch('/notifications/read-all', async (_req, res) => {
  await prisma.notification.updateMany({
    where: { audience: 'ADMIN', isRead: false },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});

// ==================== CATEGORIES ====================
router.get('/categories', async (_req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: true } } },
  });
  return res.json({ categories });
});

router.post('/categories', async (req, res) => {
  const parsed = categoryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
  }
  const slug = parsed.data.slug || slugify(parsed.data.name);
  const existing = await prisma.category.findUnique({ where: { slug } });
  if (existing) {
    return res.status(409).json({ error: 'A category with this slug already exists.' });
  }

  const category = await prisma.category.create({
    data: {
      name: parsed.data.name,
      slug,
      description: parsed.data.description ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      isActive: parsed.data.isActive,
      displayOrder: parsed.data.displayOrder,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'CREATE_CATEGORY',
    entityType: 'Category',
    entityId: category.id,
    details: { name: category.name },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'category', id: category.id });
  return res.status(201).json({ category });
});

router.put('/categories/:id', async (req, res) => {
  const parsed = categoryInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category' });
  }

  const category = await prisma.category.update({
    where: { id: req.params.id },
    data: {
      name: parsed.data.name,
      slug: parsed.data.slug || slugify(parsed.data.name),
      description: parsed.data.description ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      isActive: parsed.data.isActive,
      displayOrder: parsed.data.displayOrder,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPDATE_CATEGORY',
    entityType: 'Category',
    entityId: category.id,
    details: { name: category.name, isActive: category.isActive },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'category', id: category.id });
  return res.json({ category });
});

router.delete('/categories/:id', async (req, res) => {
  const assignedCount = await prisma.product.count({
    where: { categoryId: req.params.id },
  });

  const reassignTo =
    typeof req.query.reassignTo === 'string' ? req.query.reassignTo : null;
  const confirmDelete = req.query.confirmDelete === 'true';

  if (assignedCount > 0 && !reassignTo && !confirmDelete) {
    return res.status(409).json({
      error: `This category still has ${assignedCount} product(s). Reassign them or confirm deletion.`,
      assignedCount,
      requiresConfirmation: true,
    });
  }

  if (assignedCount > 0 && reassignTo) {
    if (reassignTo === req.params.id) {
      return res.status(400).json({ error: 'Cannot reassign to the same category.' });
    }
    await prisma.product.updateMany({
      where: { categoryId: req.params.id },
      data: { categoryId: reassignTo },
    });
  } else if (assignedCount > 0 && confirmDelete) {
    return res.status(400).json({
      error: 'Please reassign assigned products to another category before deleting.',
    });
  }

  await prisma.category.delete({ where: { id: req.params.id } });
  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'DELETE_CATEGORY',
    entityType: 'Category',
    entityId: req.params.id,
    details: { reassignTo },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'category', id: req.params.id });
  return res.json({ ok: true });
});

// ==================== PRODUCTS ====================
router.get('/products', async (_req, res) => {
  const products = await prisma.product.findMany({
    orderBy: [{ updatedAt: 'desc' }],
    include: {
      category: true,
      variations: { orderBy: [{ displayOrder: 'asc' }, { priceCentavos: 'asc' }] },
      customFields: { orderBy: [{ displayOrder: 'asc' }] },
    },
  });

  const mapped = products.map((p) => ({
    ...p,
    customFields: p.customFields.map((f) => ({
      ...f,
      validationRules: f.validationRules ? JSON.parse(f.validationRules) : null,
    })),
  }));
  return res.json({ products: mapped });
});

router.post('/products', async (req, res) => {
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product' });
  }

  const baseSlug = parsed.data.slug || slugify(parsed.data.name);
  const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
  const minPrice = Math.min(...parsed.data.variations.map((v) => v.priceCentavos));

  const product = await prisma.product.create({
    data: {
      categoryId: parsed.data.categoryId,
      name: parsed.data.name,
      slug,
      description: parsed.data.description,
      imageUrl: parsed.data.imageUrl ?? null,
      basePriceCentavos: parsed.data.basePriceCentavos || minPrice,
      isAvailable: parsed.data.isAvailable,
      isActive: parsed.data.isActive,
      isFeatured: parsed.data.isFeatured,
      variations: {
        create: parsed.data.variations.map((v, idx) => ({
          name: v.name,
          sku: v.sku ?? null,
          priceCentavos: v.priceCentavos,
          isAvailable: v.isAvailable,
          displayOrder: v.displayOrder ?? idx,
        })),
      },
    },
    include: {
      category: true,
      variations: true,
      customFields: true,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'CREATE_PRODUCT',
    entityType: 'Product',
    entityId: product.id,
    details: { name: product.name, variationsCount: product.variations.length },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'product', id: product.id });
  return res.status(201).json({ product });
});

router.put('/products/:id', async (req, res) => {
  const parsed = productInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product' });
  }

  const existing = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { variations: true },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const minPrice = Math.min(...parsed.data.variations.map((v) => v.priceCentavos));

  const updated = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.update({
      where: { id: req.params.id },
      data: {
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        slug: parsed.data.slug || existing.slug,
        description: parsed.data.description,
        imageUrl: parsed.data.imageUrl ?? null,
        basePriceCentavos: parsed.data.basePriceCentavos || minPrice,
        isAvailable: parsed.data.isAvailable,
        isActive: parsed.data.isActive,
        isFeatured: parsed.data.isFeatured,
      },
    });

    const incomingIds = new Set(
      parsed.data.variations.map((v) => v.id).filter(Boolean) as string[],
    );

    // Disable removed variations if referenced in historical orders, otherwise delete
    for (const oldVar of existing.variations) {
      if (!incomingIds.has(oldVar.id)) {
        const usedInOrders = await tx.orderItem.count({ where: { variationId: oldVar.id } });
        if (usedInOrders > 0) {
          await tx.productVariation.update({
            where: { id: oldVar.id },
            data: { isAvailable: false },
          });
        } else {
          await tx.productVariation.delete({ where: { id: oldVar.id } });
        }
      }
    }

    for (let idx = 0; idx < parsed.data.variations.length; idx++) {
      const v = parsed.data.variations[idx];
      if (v.id && existing.variations.some((ev) => ev.id === v.id)) {
        await tx.productVariation.update({
          where: { id: v.id },
          data: {
            name: v.name,
            sku: v.sku ?? null,
            priceCentavos: v.priceCentavos,
            isAvailable: v.isAvailable,
            displayOrder: v.displayOrder ?? idx,
          },
        });
      } else {
        await tx.productVariation.create({
          data: {
            productId: prod.id,
            name: v.name,
            sku: v.sku ?? null,
            priceCentavos: v.priceCentavos,
            isAvailable: v.isAvailable,
            displayOrder: v.displayOrder ?? idx,
          },
        });
      }
    }

    return tx.product.findUnique({
      where: { id: prod.id },
      include: {
        category: true,
        variations: { orderBy: [{ displayOrder: 'asc' }, { priceCentavos: 'asc' }] },
        customFields: { orderBy: [{ displayOrder: 'asc' }] },
      },
    });
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPDATE_PRODUCT',
    entityType: 'Product',
    entityId: req.params.id,
    details: { name: parsed.data.name, minPriceCentavos: minPrice },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'product', id: req.params.id });
  return res.json({ product: updated });
});

router.delete('/products/:id', async (req, res) => {
  const orderRefs = await prisma.orderItem.count({ where: { productId: req.params.id } });
  if (orderRefs > 0) {
    // Archive instead of hard-delete to preserve order integrity
    await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false, isAvailable: false },
    });
  } else {
    await prisma.product.delete({ where: { id: req.params.id } });
  }

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'DELETE_PRODUCT',
    entityType: 'Product',
    entityId: req.params.id,
    details: { archivedDueToOrders: orderRefs > 0 },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'product', id: req.params.id });
  return res.json({ ok: true, archived: orderRefs > 0 });
});

// ==================== DYNAMIC CHECKOUT INFORMATION BUILDER ====================
router.get('/products/:productId/fields', async (req, res) => {
  const fields = await prisma.productCustomField.findMany({
    where: { productId: req.params.productId },
    orderBy: [{ displayOrder: 'asc' }],
  });
  return res.json({
    fields: fields.map((f) => ({
      ...f,
      validationRules: f.validationRules ? JSON.parse(f.validationRules) : null,
    })),
  });
});

router.post('/products/:productId/fields', async (req, res) => {
  const parsed = customFieldInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid field' });
  }

  const field = await prisma.productCustomField.create({
    data: {
      productId: req.params.productId,
      variationId: parsed.data.variationId || null,
      fieldKey: parsed.data.fieldKey,
      label: parsed.data.label,
      fieldType: parsed.data.fieldType,
      placeholder: parsed.data.placeholder ?? null,
      instructions: parsed.data.instructions ?? null,
      isRequired: parsed.data.isRequired,
      validationRules: parsed.data.validationRules
        ? JSON.stringify(parsed.data.validationRules)
        : null,
      displayOrder: parsed.data.displayOrder,
      isActive: parsed.data.isActive,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'CREATE_CHECKOUT_FIELD',
    entityType: 'ProductCustomField',
    entityId: field.id,
    details: { productId: req.params.productId, label: field.label },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'customField', productId: req.params.productId });
  return res.status(201).json({
    field: {
      ...field,
      validationRules: field.validationRules ? JSON.parse(field.validationRules) : null,
    },
  });
});

router.put('/products/:productId/fields/reorder', async (req, res) => {
  const orderedIds = Array.isArray(req.body?.orderedIds)
    ? (req.body.orderedIds as string[])
    : [];
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.productCustomField.updateMany({
        where: { id, productId: req.params.productId },
        data: { displayOrder: index },
      }),
    ),
  );
  eventBus.broadcast('catalog.updated', { entity: 'customField', productId: req.params.productId });
  return res.json({ ok: true });
});

router.put('/products/:productId/fields/:fieldId', async (req, res) => {
  const parsed = customFieldInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid field' });
  }

  const field = await prisma.productCustomField.update({
    where: { id: req.params.fieldId },
    data: {
      variationId: parsed.data.variationId || null,
      fieldKey: parsed.data.fieldKey,
      label: parsed.data.label,
      fieldType: parsed.data.fieldType,
      placeholder: parsed.data.placeholder ?? null,
      instructions: parsed.data.instructions ?? null,
      isRequired: parsed.data.isRequired,
      validationRules: parsed.data.validationRules
        ? JSON.stringify(parsed.data.validationRules)
        : null,
      displayOrder: parsed.data.displayOrder,
      isActive: parsed.data.isActive,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPDATE_CHECKOUT_FIELD',
    entityType: 'ProductCustomField',
    entityId: field.id,
    details: { productId: req.params.productId, label: field.label },
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'customField', productId: req.params.productId });
  return res.json({
    field: {
      ...field,
      validationRules: field.validationRules ? JSON.parse(field.validationRules) : null,
    },
  });
});

router.delete('/products/:productId/fields/:fieldId', async (req, res) => {
  await prisma.productCustomField.delete({ where: { id: req.params.fieldId } });
  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'DELETE_CHECKOUT_FIELD',
    entityType: 'ProductCustomField',
    entityId: req.params.fieldId,
    ipAddress: req.ip,
  });
  eventBus.broadcast('catalog.updated', { entity: 'customField', productId: req.params.productId });
  return res.json({ ok: true });
});

// ==================== ORDERS & FULFILLMENT ====================
router.get('/orders', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const paymentMethod =
    typeof req.query.paymentMethod === 'string' ? req.query.paymentMethod : '';
  const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate : '';
  const toDate = typeof req.query.toDate === 'string' ? req.query.toDate : '';

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (paymentMethod) where.paymentMethod = paymentMethod;
  if (q) {
    where.OR = [
      { orderRef: { contains: q } },
      { customerName: { contains: q } },
      { customerEmail: { contains: q } },
    ];
  }
  if (fromDate || toDate) {
    const createdAt: Record<string, Date> = {};
    if (fromDate) createdAt.gte = new Date(`${fromDate}T00:00:00.000+08:00`);
    if (toDate) createdAt.lte = new Date(`${toDate}T23:59:59.999+08:00`);
    where.createdAt = createdAt;
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      fieldValues: true,
      payments: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });
  return res.json({ orders });
});

router.get('/orders/:id', async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      items: true,
      fieldValues: true,
      payments: { orderBy: { createdAt: 'desc' } },
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: { admin: { select: { name: true, email: true } } },
      },
      reviews: true,
    },
  });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  return res.json({ order });
});

router.patch('/orders/:id/status', async (req, res) => {
  const parsed = updateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status payload' });
  }

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: true },
  });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const currentStatus = order.status as OrderStatus;
  const targetStatus = parsed.data.status;

  // Unpaid order guard
  const enteringFulfillment = targetStatus === 'PROCESSING' || targetStatus === 'COMPLETED';
  if (enteringFulfillment && order.paymentStatus !== 'PAID' && !parsed.data.overrideUnpaidGuard) {
    return res.status(400).json({
      error:
        'Unpaid orders cannot enter fulfillment or completion flow without an authorized override.',
      requiresUnpaidOverride: true,
    });
  }

  if (
    targetStatus !== currentStatus &&
    !ALLOWED_ORDER_TRANSITIONS[currentStatus]?.includes(targetStatus) &&
    !parsed.data.overrideUnpaidGuard
  ) {
    return res.status(400).json({
      error: `Transition from ${currentStatus} to ${targetStatus} is not permitted.`,
    });
  }

  if (
    isSensitiveOrderTransition(currentStatus, targetStatus) &&
    !parsed.data.confirmSensitiveAction
  ) {
    return res.status(400).json({
      error: 'Confirmation is required for cancellation, refund, or modifying a completed order.',
      requiresConfirmation: true,
    });
  }

  const completedAt = targetStatus === 'COMPLETED' ? new Date() : order.completedAt;
  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.order.update({
      where: { id: order.id },
      data: {
        status: targetStatus,
        paymentStatus: targetStatus === 'REFUNDED' ? 'REFUNDED' : order.paymentStatus,
        internalNotes:
          parsed.data.internalNotes !== undefined ? parsed.data.internalNotes : order.internalNotes,
        customerNote:
          parsed.data.customerMessage !== undefined
            ? parsed.data.customerMessage
            : order.customerNote,
        completedAt,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: currentStatus,
        toStatus: targetStatus,
        changedByAdminId: req.admin!.id,
        customerMessage: parsed.data.customerMessage ?? null,
        internalNote: parsed.data.internalNotes ?? null,
      },
    });

    if (targetStatus === 'COMPLETED' && currentStatus !== 'COMPLETED') {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { salesCount: { increment: item.quantity } },
        });
      }
    }

    return u;
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPDATE_ORDER_STATUS',
    entityType: 'Order',
    entityId: order.id,
    details: {
      orderRef: order.orderRef,
      fromStatus: currentStatus,
      toStatus: targetStatus,
      overrideUnpaidGuard: Boolean(parsed.data.overrideUnpaidGuard),
    },
    ipAddress: req.ip,
  });

  eventBus.broadcast('order.updated', {
    orderId: order.id,
    orderRef: order.orderRef,
    status: targetStatus,
  });

  if (['PROCESSING', 'COMPLETED', 'CANCELLED', 'REFUNDED'].includes(targetStatus)) {
    await sendCustomerEmail({
      to: order.customerEmail,
      subject: `Order ${targetStatus} - ${order.orderRef}`,
      text: `Hi ${order.customerName}, your order ${order.orderRef} is now ${targetStatus}.${
        parsed.data.customerMessage ? ` Note: ${parsed.data.customerMessage}` : ''
      }`,
    });
  }

  return res.json({ order: updated });
});

router.post('/orders/:id/verify-manual-payment', async (req, res) => {
  const approve = req.body?.approve === true;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });
  if (!order || !order.payments[0]) {
    return res.status(404).json({ error: 'Order or payment record not found' });
  }

  const payment = order.payments[0];
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: approve ? 'PAID' : 'FAILED',
        paidAt: approve ? new Date() : null,
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: approve ? 'PAID' : order.status,
        paymentStatus: approve ? 'PAID' : 'FAILED',
      },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: approve ? 'PAID' : order.status,
        changedByAdminId: req.admin!.id,
        customerMessage: approve
          ? 'Manual payment verified by administrator.'
          : `Manual payment verification failed${note ? `: ${note}` : '.'}`,
        internalNote: note || null,
      },
    });
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: approve ? 'APPROVE_MANUAL_PAYMENT' : 'REJECT_MANUAL_PAYMENT',
    entityType: 'Order',
    entityId: order.id,
    details: { orderRef: order.orderRef, manualRef: payment.manualRef, note },
    ipAddress: req.ip,
  });

  eventBus.broadcast('order.updated', { orderId: order.id, orderRef: order.orderRef });

  await sendCustomerEmail({
    to: order.customerEmail,
    subject: approve
      ? `Payment Verified - ${order.orderRef}`
      : `Payment Verification Issue - ${order.orderRef}`,
    text: approve
      ? `Hi ${order.customerName}, your manual payment for ${order.orderRef} has been verified!`
      : `Hi ${order.customerName}, we could not verify your manual payment for ${order.orderRef}. ${note}`,
  });

  return res.json({ ok: true });
});

// ==================== REVIEWS ====================
router.get('/reviews', async (_req, res) => {
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      product: { select: { name: true, slug: true } },
      order: { select: { orderRef: true } },
    },
  });
  return res.json({ reviews });
});

router.patch('/reviews/:id', async (req, res) => {
  const parsed = moderateReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid review status' });
  }
  const review = await prisma.review.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status },
  });
  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'MODERATE_REVIEW',
    entityType: 'Review',
    entityId: review.id,
    details: { status: parsed.data.status },
    ipAddress: req.ip,
  });
  eventBus.broadcast('review.updated', { reviewId: review.id, status: review.status });
  return res.json({ review });
});

// ==================== SETTINGS & AUDIT LOGS ====================
router.get('/settings', async (_req, res) => {
  let settings = await prisma.storeSettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.storeSettings.create({ data: { id: 'default' } });
  }
  return res.json({
    settings: {
      ...settings,
      socialLinks: JSON.parse(settings.socialLinksJson || '{}'),
      banners: JSON.parse(settings.bannersJson || '[]'),
      enabledPaymentMethods: JSON.parse(
        settings.enabledPaymentMethods || '["GCASH","QRPH","MANUAL"]',
      ),
    },
  });
});

router.put('/settings', async (req, res) => {
  const body = req.body || {};
  const settings = await prisma.storeSettings.upsert({
    where: { id: 'default' },
    create: { id: 'default' },
    update: {
      storeName: typeof body.storeName === 'string' ? body.storeName : undefined,
      tagline: typeof body.tagline === 'string' ? body.tagline : undefined,
      logoUrl: typeof body.logoUrl === 'string' ? body.logoUrl : undefined,
      description: typeof body.description === 'string' ? body.description : undefined,
      contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail : undefined,
      contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone : undefined,
      socialLinksJson: body.socialLinks ? JSON.stringify(body.socialLinks) : undefined,
      announcementText:
        body.announcementText !== undefined ? body.announcementText : undefined,
      bannersJson: body.banners ? JSON.stringify(body.banners) : undefined,
      enabledPaymentMethods: Array.isArray(body.enabledPaymentMethods)
        ? JSON.stringify(body.enabledPaymentMethods)
        : undefined,
      manualPaymentInstructions:
        typeof body.manualPaymentInstructions === 'string'
          ? body.manualPaymentInstructions
          : undefined,
      gcashAccountName:
        body.gcashAccountName !== undefined ? body.gcashAccountName : undefined,
      gcashAccountNumber:
        body.gcashAccountNumber !== undefined ? body.gcashAccountNumber : undefined,
      gcashQrUrl: body.gcashQrUrl !== undefined ? body.gcashQrUrl : undefined,
      maribankAccountName:
        body.maribankAccountName !== undefined ? body.maribankAccountName : undefined,
      maribankAccountNumber:
        body.maribankAccountNumber !== undefined ? body.maribankAccountNumber : undefined,
      maribankQrUrl: body.maribankQrUrl !== undefined ? body.maribankQrUrl : undefined,
      maintenanceMode:
        typeof body.maintenanceMode === 'boolean' ? body.maintenanceMode : undefined,
      maintenanceMessage:
        body.maintenanceMessage !== undefined ? body.maintenanceMessage : undefined,
    },
  });

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'UPDATE_STORE_SETTINGS',
    entityType: 'StoreSettings',
    entityId: 'default',
    ipAddress: req.ip,
  });
  eventBus.broadcast('settings.updated', { storeName: settings.storeName });
  return res.json({
    settings: {
      ...settings,
      socialLinks: JSON.parse(settings.socialLinksJson || '{}'),
      banners: JSON.parse(settings.bannersJson || '[]'),
      enabledPaymentMethods: JSON.parse(
        settings.enabledPaymentMethods || '["GCASH","QRPH","MANUAL"]',
      ),
    },
  });
});

router.get('/audit-logs', async (_req, res) => {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { admin: { select: { name: true, email: true } } },
  });
  return res.json({ logs });
});

export default router;
