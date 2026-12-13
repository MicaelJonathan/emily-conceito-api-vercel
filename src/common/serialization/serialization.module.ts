import {
  Global,
  Module,
  StandardSchemaSerializerInterceptor,
} from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

@Global()
@Module({
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: StandardSchemaSerializerInterceptor,
    },
  ],
})
export class SerializationModule {}
