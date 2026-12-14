export const BRAND_COLORS = {
  primaryMaroon: '#800020',
  deepMaroon: '#4A0018',
  nearBlack: '#101010',
  white: '#FFFFFF',
  accentRed: '#D94A65',
} as const;

export const STORE_TIMEZONE = 'Asia/Manila';
export const STORE_CURRENCY = 'PHP';

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'PENDING',
  'AWAITING_REVIEW',
  'PAID',
  'FAILED',
  'EXPIRED',
  'REFUNDED',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = [
  'GCASH',
  'QRPH',
  'PAYMONGO_CHECKOUT',
  'MANUAL',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const FIELD_TYPES = [
  'text',
  'number',
  'email',
  'dropdown',
  'multiple_choice',
  'textarea',
] as const;

export type CustomFieldType = (typeof FIELD_TYPES)[number];

export const REVIEW_STATUSES = ['PENDING', 'APPROVED', 'HIDDEN'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface ValidationRules {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
  options?: string[];
}

export interface ProductCustomFieldDTO {
  id: string;
  productId: string;
  variationId: string | null;
  fieldKey: string;
  label: string;
  fieldType: CustomFieldType;
  placeholder: string | null;
  instructions: string | null;
  isRequired: boolean;
  validationRules: ValidationRules | null;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductVariationDTO {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  priceCentavos: number;
  isAvailable: boolean;
  displayOrder: number;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  _count?: { products: number };
}

export interface ProductDTO {
  id: string;
  categoryId: string;
  category?: CategoryDTO;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  basePriceCentavos: number;
  isAvailable: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller?: boolean;
  salesCount?: number;
  variations: ProductVariationDTO[];
  customFields: ProductCustomFieldDTO[];
  approvedReviewsCount?: number;
  averageRating?: number | null;
}

export const SENSITIVE_FIELD_KEYWORDS = [
  'password',
  'passcode',
  'otp',
  'one-time',
  'pin code',
  'cvv',
  'cvc',
  'secret',
];

export function containsSensitiveCredentialKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return SENSITIVE_FIELD_KEYWORDS.some((kw) => lower.includes(kw));
}

export function formatPhpFromCentavos(centavos: number): string {
  const pesos = centavos / 100;
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(pesos);
}

export function formatManilaDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: STORE_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED', 'EXPIRED'],
  PAID: ['PROCESSING', 'COMPLETED', 'CANCELLED', 'REFUNDED'],
  PROCESSING: ['COMPLETED', 'CANCELLED', 'REFUNDED'],
  COMPLETED: ['REFUNDED'],
  CANCELLED: [],
  EXPIRED: ['PENDING_PAYMENT'],
  REFUNDED: [],
};

export function isSensitiveOrderTransition(
  from: OrderStatus,
  to: OrderStatus,
): boolean {
  return (
    to === 'CANCELLED' ||
    to === 'REFUNDED' ||
    from === 'COMPLETED'
  );
}
