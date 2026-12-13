import type { ErrorCode } from './error-catalog.js';

export interface UniqueConstraintMapping {
  code: ErrorCode;
  field: string;
}

export const UNIQUE_CONSTRAINTS = {
  UQ_users_email: { code: 'EMAIL_ALREADY_EXISTS', field: 'email' },
  UQ_users_cpf: { code: 'CPF_ALREADY_EXISTS', field: 'cpf' },
} as const satisfies Record<string, UniqueConstraintMapping>;
