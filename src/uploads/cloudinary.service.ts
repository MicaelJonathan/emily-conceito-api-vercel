import { Readable } from 'node:stream';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { InternalException } from '../common/errors/exceptions/internal.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import type { Env } from '../config/env.schema.js';
import type { UploadImageResponseDto } from './dto/upload-image.response.dto.js';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const CLOUDINARY_PRODUCTS_FOLDER = 'emily-conceito/products';

export interface UploadedImageFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function matchesImageMagicBytes(mimeType: string, buffer: Buffer): boolean {
  if (mimeType === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly cloudName: string;
  private readonly secretValues: readonly string[];

  constructor(config: ConfigService<Env, true>) {
    const rawUrl = config.get('CLOUDINARY_URL', { infer: true });
    const parsed = new URL(rawUrl);
    const apiKey = decodeURIComponent(parsed.username);
    const apiSecret = decodeURIComponent(parsed.password);
    this.cloudName = parsed.hostname;
    this.secretValues = [rawUrl, apiSecret, apiKey].filter(
      (value) => value.length > 0,
    );

    cloudinary.config({
      cloud_name: this.cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }

  getCloudName(): string {
    return this.cloudName;
  }

  isAllowedImageUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'res.cloudinary.com' &&
        parsed.pathname.startsWith(`/${this.cloudName}/`)
      );
    } catch {
      return false;
    }
  }

  async uploadProductImage(
    file: UploadedImageFile | undefined,
  ): Promise<UploadImageResponseDto> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new ValidationException([
        { field: 'file', code: 'IMAGE_FILE_REQUIRED' },
      ]);
    }

    if (
      file.size > MAX_IMAGE_SIZE_BYTES ||
      file.buffer.length > MAX_IMAGE_SIZE_BYTES
    ) {
      throw new ValidationException([
        { field: 'file', code: 'IMAGE_TOO_LARGE' },
      ]);
    }

    if (
      !ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype) ||
      !matchesImageMagicBytes(file.mimetype, file.buffer)
    ) {
      throw new ValidationException([
        { field: 'file', code: 'IMAGE_TYPE_INVALID' },
      ]);
    }

    try {
      const uploaded = await new Promise<{
        secure_url: string;
        public_id: string;
      }>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: CLOUDINARY_PRODUCTS_FOLDER,
            resource_type: 'image',
          },
          (error, result) => {
            if (error || !result?.secure_url || !result?.public_id) {
              reject(error ?? new Error('Cloudinary returned an empty result'));
              return;
            }
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          },
        );

        Readable.from(file.buffer).pipe(uploadStream);
      });

      return {
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
      };
    } catch (error) {
      this.logger.error(this.formatSafeUploadError(error));
      throw new InternalException('IMAGE_UPLOAD_FAILED');
    }
  }

  private formatSafeUploadError(error: unknown): string {
    if (typeof error !== 'object' || error === null) {
      return 'Failed to upload product image to Cloudinary';
    }

    const details = error as {
      http_code?: unknown;
      code?: unknown;
      message?: unknown;
    };
    const parts: string[] = [];

    if (typeof details.http_code === 'number') {
      parts.push(`http_code=${details.http_code}`);
    }
    if (typeof details.code === 'string') {
      parts.push(`code=${details.code}`);
    }
    if (typeof details.message === 'string' && details.message.length > 0) {
      let safeMessage = details.message;
      for (const secret of this.secretValues) {
        safeMessage = safeMessage.split(secret).join('[REDACTED]');
      }
      parts.push(`message=${safeMessage}`);
    }

    return parts.length > 0
      ? `Failed to upload product image to Cloudinary (${parts.join(', ')})`
      : 'Failed to upload product image to Cloudinary';
  }
}
