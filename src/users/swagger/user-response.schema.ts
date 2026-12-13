export const userResponseOpenApiSchema = {
  type: 'object',
  required: ['id', 'name', 'email', 'role', 'createdAt'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', example: 'Emily Silva' },
    email: { type: 'string', format: 'email', example: 'emily@example.com' },
    role: { type: 'string', enum: ['customer', 'admin'] },
    createdAt: { type: 'string', format: 'date-time' },
  },
};
