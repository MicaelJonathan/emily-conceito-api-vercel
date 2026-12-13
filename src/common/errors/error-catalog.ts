export const ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Valor inválido.',
  BAD_REQUEST: 'Requisição inválida.',
  UNAUTHORIZED: 'Autenticação necessária.',
  TOKEN_EXPIRED: 'Sessão expirada. Faça login novamente.',
  TOKEN_INVALID: 'Token de autenticação inválido.',
  FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
  NOT_FOUND: 'Recurso não encontrado.',
  CONFLICT: 'Conflito ao processar a requisição.',
  EMAIL_ALREADY_EXISTS: 'Este e-mail já está cadastrado.',
  CPF_ALREADY_EXISTS: 'Este CPF já está cadastrado.',
  INTERNAL_ERROR: 'Erro interno. Tente novamente mais tarde.',
  FIELD_REQUIRED: 'Campo obrigatório.',
  NAME_INVALID: 'O nome deve ter entre 2 e 120 caracteres.',
  EMAIL_INVALID: 'E-mail inválido.',
  CPF_INVALID: 'CPF inválido.',
  PASSWORD_TOO_SHORT: 'A senha deve ter pelo menos 8 caracteres.',
  PASSWORD_TOO_LONG: 'A senha deve ter no máximo 72 caracteres.',
  PASSWORD_REQUIRES_LETTER_AND_NUMBER:
    'A senha deve conter letras e números.',
  INVALID_CREDENTIALS: 'E-mail ou senha incorretos.',
} as const satisfies Record<string, string>;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function errorCode(code: ErrorCode): string {
  return code;
}

export function isErrorCode(value: string): value is ErrorCode {
  return Object.hasOwn(ERROR_MESSAGES, value);
}
