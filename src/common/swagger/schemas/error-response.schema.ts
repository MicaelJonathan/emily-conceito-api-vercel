export const errorResponseSchema = {
  type: 'object',
  required: ['statusCode', 'errors'],
  properties: {
    statusCode: { type: 'integer' },
    errors: {
      type: 'array',
      items: {
        type: 'object',
        required: ['field', 'code', 'message'],
        properties: {
          field: {
            type: 'string',
            nullable: true,
          },
          code: { type: 'string' },
          message: { type: 'string' },
        },
      },
    },
  },
};
