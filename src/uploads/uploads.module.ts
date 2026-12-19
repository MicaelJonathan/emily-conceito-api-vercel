import { Module } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service.js';
import { ImageUploadInterceptor } from './interceptors/image-upload.interceptor.js';
import { UploadsController } from './uploads.controller.js';

@Module({
  controllers: [UploadsController],
  providers: [CloudinaryService, ImageUploadInterceptor],
  exports: [CloudinaryService],
})
export class UploadsModule {}
