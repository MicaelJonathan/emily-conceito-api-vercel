import type { ErrorCode } from './error-catalog.js';

export interface ErrorDetail {
  field: string | null;
  code: ErrorCode;
}

export interface ErrorResponseItem extends ErrorDetail {
  message: string;
}

export interface ErrorResponse {
  statusCode: number;
  errors: ErrorResponseItem[];
}
