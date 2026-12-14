import { z } from 'zod';
import {
  FIELD_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  ProductCustomFieldDTO,
  REVIEW_STATUSES,
  containsSensitiveCredentialKeyword,
} from './types';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const validationRulesSchema = z
  .object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().min(1).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    pattern: z.string().optional(),
    patternMessage: z.string().optional(),
    options: z.array(z.string().trim().min(1)).optional(),
  })
  .nullable()
  .optional();

export const customFieldInputSchema = z
  .object({
    variationId: z.string().nullable().optional(),
    fieldKey: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .regex(/^[a-z0-9_]+$/i, 'Field key must be alphanumeric or underscore'),
    label: z.string().trim().min(1, 'Label is required').max(120),
    fieldType: z.enum(FIELD_TYPES),
    placeholder: z.string().trim().max(200).nullable().optional(),
    instructions: z.string().trim().max(500).nullable().optional(),
    isRequired: z.boolean().default(true),
    validationRules: validationRulesSchema,
    displayOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) =>
      !containsSensitiveCredentialKeyword(data.label) &&
      !containsSensitiveCredentialKeyword(data.fieldKey),
    {
      message:
        'Never request passwords, OTPs, PINs, or sensitive account credentials.',
      path: ['label'],
    },
  );

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens')
    .optional(),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
});

export const variationInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().max(64).nullable().optional(),
  priceCentavos: z.number().int().min(100, 'Minimum price is PHP 1.00 (100 centavos)'),
  isAvailable: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
});

export const productInputSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  name: z.string().trim().min(1).max(160),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().trim().min(1).max(5000),
  imageUrl: z.string().trim().nullable().optional(),
  basePriceCentavos: z.number().int().min(0).default(0),
  isAvailable: z.boolean().default(true),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  variations: z.array(variationInputSchema).min(1, 'At least one variation is required'),
});

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  variationId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  fieldValues: z.record(z.string(), z.string()),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email is required').max(160),
  customerPhone: z
    .string()
    .trim()
    .min(7, 'Valid contact number is required')
    .max(30)
    .optional()
    .or(z.literal('')),
  paymentMethod: z.enum(PAYMENT_METHODS),
  items: z.array(checkoutItemSchema).min(1, 'Cart cannot be empty'),
});

export const trackOrderSchema = z.object({
  orderRef: z.string().trim().min(4, 'Order reference is required'),
  email: z.string().trim().email('Checkout email is required'),
});

export const submitReviewSchema = z.object({
  orderRef: z.string().trim().min(4),
  email: z.string().trim().email(),
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  customerMessage: z.string().trim().max(500).nullable().optional(),
  internalNotes: z.string().trim().max(1000).nullable().optional(),
  overrideUnpaidGuard: z.boolean().optional(),
  confirmSensitiveAction: z.boolean().optional(),
});

export const moderateReviewSchema = z.object({
  status: z.enum(REVIEW_STATUSES),
});

export function validateDynamicFieldValues(
  fields: ProductCustomFieldDTO[],
  values: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (!field.isActive) continue;
    const raw = (values[field.fieldKey] ?? '').trim();

    if (field.isRequired && !raw) {
      errors[field.fieldKey] = `${field.label} is required`;
      continue;
    }

    if (!raw) continue;

    if (field.fieldType === 'email') {
      const emailOk = z.string().email().safeParse(raw).success;
      if (!emailOk) {
        errors[field.fieldKey] = `${field.label} must be a valid email address`;
        continue;
      }
    }

    if (field.fieldType === 'number') {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors[field.fieldKey] = `${field.label} must be a valid number`;
        continue;
      }
      if (field.validationRules?.min !== undefined && num < field.validationRules.min) {
        errors[field.fieldKey] = `${field.label} must be at least ${field.validationRules.min}`;
        continue;
      }
      if (field.validationRules?.max !== undefined && num > field.validationRules.max) {
        errors[field.fieldKey] = `${field.label} must be at most ${field.validationRules.max}`;
        continue;
      }
    }

    if (field.validationRules?.minLength && raw.length < field.validationRules.minLength) {
      errors[field.fieldKey] = `${field.label} must be at least ${field.validationRules.minLength} characters`;
      continue;
    }
    if (field.validationRules?.maxLength && raw.length > field.validationRules.maxLength) {
      errors[field.fieldKey] = `${field.label} must be at most ${field.validationRules.maxLength} characters`;
      continue;
    }

    if (
      (field.fieldType === 'dropdown' || field.fieldType === 'multiple_choice') &&
      field.validationRules?.options?.length &&
      !field.validationRules.options.includes(raw)
    ) {
      errors[field.fieldKey] = `${field.label} has an invalid selection`;
      continue;
    }

    if (field.validationRules?.pattern) {
      try {
        const re = new RegExp(field.validationRules.pattern);
        if (!re.test(raw)) {
          errors[field.fieldKey] =
            field.validationRules.patternMessage || `${field.label} format is invalid`;
        }
      } catch {
        // Ignore malformed admin regex rather than crashing checkout
      }
    }
  }

  return errors;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
