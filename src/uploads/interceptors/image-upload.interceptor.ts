import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  PayloadTooLargeException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Observable } from 'rxjs';
import { ValidationException } from '../../common/errors/exceptions/validation.exception.js';
import { MAX_IMAGE_SIZE_BYTES } from '../cloudinary.service.js';

@Injectable()
export class ImageUploadInterceptor implements NestInterceptor {
  private readonly inner: NestInterceptor;

  constructor() {
    const InnerInterceptor = FileInterceptor('file', {
      limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
    });
    this.inner = new InnerInterceptor();
  }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await this.inner.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new ValidationException([
          { field: 'file', code: 'IMAGE_TOO_LARGE' },
        ]);
      }
      throw error;
    }
  }
}
