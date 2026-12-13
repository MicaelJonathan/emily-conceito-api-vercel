import type { INestApplication } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { SWAGGER_JSON_PATH, SWAGGER_PATH } from './swagger.constants.js';
import { swaggerConfig } from './swagger.config.js';

export function setupSwagger(app: INestApplication): void {
  const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(SWAGGER_PATH, app, documentFactory, {
    jsonDocumentUrl: SWAGGER_JSON_PATH,
    swaggerOptions: {
      tryItOutEnabled: true,
    },
  });
}
