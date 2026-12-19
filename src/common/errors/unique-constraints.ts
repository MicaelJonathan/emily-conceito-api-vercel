import type { ErrorCode } from './error-catalog.js';

export interface UniqueConstraintMapping {
  code: ErrorCode;
  field: string;
}

export const UNIQUE_CONSTRAINTS = {
  UQ_users_email: { code: 'EMAIL_ALREADY_EXISTS', field: 'email' },
  UQ_users_cpf: { code: 'CPF_ALREADY_EXISTS', field: 'cpf' },
  UQ_categories_slug: { code: 'CATEGORY_SLUG_ALREADY_EXISTS', field: 'slug' },
  UQ_products_slug: { code: 'PRODUCT_SLUG_ALREADY_EXISTS', field: 'slug' },
  UQ_product_variants_sku: { code: 'SKU_ALREADY_EXISTS', field: 'variants' },
} as const satisfies Record<string, UniqueConstraintMapping>;
