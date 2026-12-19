export const uploadImageResponseOpenApiSchema = {
  type: 'object',
  required: ['url', 'publicId'],
  properties: {
    url: {
      type: 'string',
      format: 'uri',
      example:
        'https://res.cloudinary.com/emily-conceito/image/upload/v1700000000/emily-conceito/products/vestido-midi.jpg',
    },
    publicId: {
      type: 'string',
      example: 'emily-conceito/products/vestido-midi',
    },
  },
};
