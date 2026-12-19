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
  IMAGE_FILE_REQUIRED: 'Envie uma imagem para fazer upload.',
  IMAGE_TYPE_INVALID: 'Formato de imagem inválido. Use JPEG, PNG ou WebP.',
  IMAGE_TOO_LARGE: 'A imagem deve ter no máximo 5 MB.',
  IMAGE_UPLOAD_FAILED: 'Não foi possível enviar a imagem. Tente novamente.',
  IMAGE_URL_NOT_ALLOWED:
    'A URL da imagem deve pertencer ao Cloudinary configurado.',
  CATEGORY_NOT_FOUND: 'Categoria não encontrada.',
  CATEGORY_SLUG_ALREADY_EXISTS: 'Já existe uma categoria com este slug.',
  CATEGORY_IN_USE:
    'Não é possível excluir uma categoria vinculada a produtos.',
  PRODUCT_NOT_FOUND: 'Produto não encontrado.',
  PRODUCT_SLUG_ALREADY_EXISTS: 'Já existe um produto com este slug.',
  SKU_ALREADY_EXISTS: 'Já existe uma variante com este SKU.',
  VARIANT_NOT_FOUND: 'Variante não encontrada.',
  SLUG_INVALID:
    'Slug inválido. Use apenas letras minúsculas, números e hífens.',
  URL_INVALID: 'URL inválida.',
  PRICE_INVALID:
    'O preço deve ser um número inteiro maior ou igual a zero (em centavos).',
  COMPARE_AT_PRICE_INVALID:
    'O preço original deve ser maior que o preço de venda.',
  STOCK_INVALID: 'O estoque deve ser um número inteiro maior ou igual a zero.',
  NCM_INVALID: 'O NCM deve conter exatamente 8 dígitos numéricos.',
  ORIGIN_INVALID: 'Origem da mercadoria inválida.',
  UNIT_INVALID: 'Unidade comercial inválida.',
  CFOP_INVALID: 'O CFOP deve conter exatamente 4 dígitos numéricos.',
  CEST_INVALID: 'O CEST deve conter exatamente 7 dígitos numéricos.',
  SHIPPING_DIMENSION_INVALID:
    'O valor de frete deve ser um número inteiro positivo.',
  PRODUCT_ACTIVATION_FIELD_REQUIRED:
    'Campo obrigatório para ativar o produto.',
  ARRAY_MIN_ONE: 'Informe ao menos um item.',
  UUID_INVALID: 'Identificador inválido.',
  PAGINATION_PAGE_INVALID:
    'O número da página deve ser um inteiro maior ou igual a 1.',
  PAGINATION_LIMIT_INVALID:
    'O limite por página deve ser um inteiro entre 1 e 100.',
  PRODUCT_STATUS_INVALID: 'Status de produto inválido.',
} as const satisfies Record<string, string>;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export function errorCode(code: ErrorCode): string {
  return code;
}

export function isErrorCode(value: string): value is ErrorCode {
  return Object.hasOwn(ERROR_MESSAGES, value);
}
