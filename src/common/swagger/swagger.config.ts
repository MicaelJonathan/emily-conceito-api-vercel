import { DocumentBuilder } from '@nestjs/swagger';

export const swaggerConfig = new DocumentBuilder()
  .setTitle('Emily Conceito API')
  .setDescription('OpenAPI documentation for the Emily Conceito API.')
  .setVersion('1.0')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'Paste only the access token, without the "Bearer " prefix.',
    },
    'access-token',
  )
  .build();
