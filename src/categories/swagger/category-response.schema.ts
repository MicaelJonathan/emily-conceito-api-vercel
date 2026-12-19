export const categoryResponseOpenApiSchema = {
  type: 'object',
  required: ['id', 'name', 'slug', 'createdAt', 'updatedAt'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Vestidos' },
    slug: { type: 'string', example: 'vestidos' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const categoryListResponseOpenApiSchema = {
  type: 'array',
  items: categoryResponseOpenApiSchema,
};
