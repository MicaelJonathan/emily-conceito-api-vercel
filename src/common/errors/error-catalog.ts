export const ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Valor inválido.',
  BAD_REQUEST: 'Requisição inválida.',
  UNAUTHORIZED: 'Autenticação necessária.',
  FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
  NOT_FOUND: 'Recurso não encontrado.',
  CONFLICT: 'Conflito ao processar a requisição.',
  EMAIL_ALREADY_EXISTS: 'Este e-mail já está cadastrado.',
  CPF_ALREADY_EXISTS: 'Este CPF já está cadastrado.',
  INTERNAL_ERROR: 'Erro interno. Tente novamente mais tarde.',
} as const satisfies Record<string, string>;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function errorCode(code: ErrorCode): string {
  return code;
}

export function isErrorCode(value: string): value is ErrorCode {
  return Object.hasOwn(ERROR_MESSAGES, value);
}
