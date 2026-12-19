import {
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Auth } from '../auth/decorators/auth.decorator.js';
import { UserRole } from '../users/user-role.enum.js';
import {
  CloudinaryService,
  type UploadedImageFile,
} from './cloudinary.service.js';
import {
  type UploadImageResponseDto,
  uploadImageResponseSchema,
} from './dto/upload-image.response.dto.js';
import { ImageUploadInterceptor } from './interceptors/image-upload.interceptor.js';
import { ApiUploadProductImageDocumentation } from './swagger/uploads-api-docs.js';

@Controller('uploads')
@ApiTags('Uploads')
export class UploadsController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('images')
  @Auth(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(ImageUploadInterceptor)
  @ApiUploadProductImageDocumentation()
  @SerializeOptions({ schema: uploadImageResponseSchema })
  uploadProductImage(
    @UploadedFile() file: UploadedImageFile | undefined,
  ): Promise<UploadImageResponseDto> {
    return this.cloudinaryService.uploadProductImage(file);
  }
}
