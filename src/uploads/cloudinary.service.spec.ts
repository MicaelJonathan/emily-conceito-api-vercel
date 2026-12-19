import { PassThrough } from 'node:stream';
import type { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  type UploadResponseCallback,
} from 'cloudinary';
import { InternalException } from '../common/errors/exceptions/internal.exception.js';
import { ValidationException } from '../common/errors/exceptions/validation.exception.js';
import type { Env } from '../config/env.schema.js';
import {
  CLOUDINARY_PRODUCTS_FOLDER,
  CloudinaryService,
  MAX_IMAGE_SIZE_BYTES,
  type UploadedImageFile,
} from './cloudinary.service.js';

const validJpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const validPngBuffer = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
]);
const validWebpBuffer = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
]);

function makeMulterFile(
  mimetype: string,
  buffer: Buffer,
  size = buffer.length,
): UploadedImageFile {
  return {
    mimetype,
    size,
    buffer,
  };
}

describe('CloudinaryService', () => {
  let service: CloudinaryService;

  beforeEach(() => {
    vi.restoreAllMocks();
    const configMock = {
      get: vi.fn(() => 'cloudinary://123456:my-secret@emily-conceito'),
    } as unknown as ConfigService<Env, true>;
    service = new CloudinaryService(configMock);
  });

  describe('isAllowedImageUrl', () => {
    it('allows HTTPS URLs for the configured cloud name', () => {
      expect(service.getCloudName()).toBe('emily-conceito');
      expect(
        service.isAllowedImageUrl(
          'https://res.cloudinary.com/emily-conceito/image/upload/v1/products/a.jpg',
        ),
      ).toBe(true);
    });

    it('rejects HTTP, other hosts, other clouds, and invalid URLs', () => {
      expect(
        service.isAllowedImageUrl(
          'http://res.cloudinary.com/emily-conceito/image/upload/a.jpg',
        ),
      ).toBe(false);
      expect(
        service.isAllowedImageUrl(
          'https://res.cloudinary.com/other-cloud/image/upload/a.jpg',
        ),
      ).toBe(false);
      expect(
        service.isAllowedImageUrl('https://example.com/emily-conceito/a.jpg'),
      ).toBe(false);
      expect(service.isAllowedImageUrl('not-a-url')).toBe(false);
    });
  });

  describe('uploadProductImage', () => {
    it.each([
      ['image/jpeg', validJpegBuffer],
      ['image/png', validPngBuffer],
      ['image/webp', validWebpBuffer],
    ])('uploads a valid %s image to Cloudinary', async (mimetype, buffer) => {
      const uploadStreamSpy = vi
        .spyOn(cloudinary.uploader, 'upload_stream')
        .mockImplementation(((_options: unknown, callback?: UploadResponseCallback) => {
          const stream = new PassThrough();
          stream.on('finish', () => {
            callback?.(undefined, {
              secure_url:
                'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/img.jpg',
              public_id: 'emily-conceito/products/img',
            } as never);
          });
          return stream;
        }) as unknown as typeof cloudinary.uploader.upload_stream);

      const result = await service.uploadProductImage(
        makeMulterFile(mimetype, buffer),
      );

      expect(uploadStreamSpy).toHaveBeenCalledWith(
        { folder: CLOUDINARY_PRODUCTS_FOLDER, resource_type: 'image' },
        expect.any(Function),
      );
      expect(result).toEqual({
        url: 'https://res.cloudinary.com/emily-conceito/image/upload/v1/emily-conceito/products/img.jpg',
        publicId: 'emily-conceito/products/img',
      });
    });

    it('throws IMAGE_FILE_REQUIRED when file is missing or empty', async () => {
      await expect(service.uploadProductImage(undefined)).rejects.toThrow(
        ValidationException,
      );

      try {
        await service.uploadProductImage(
          makeMulterFile('image/jpeg', Buffer.alloc(0)),
        );
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors).toEqual([
          { field: 'file', code: 'IMAGE_FILE_REQUIRED' },
        ]);
      }
    });

    it('throws IMAGE_TOO_LARGE when file exceeds 5 MB', async () => {
      try {
        await service.uploadProductImage(
          makeMulterFile('image/jpeg', validJpegBuffer, MAX_IMAGE_SIZE_BYTES + 1),
        );
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors).toEqual([
          { field: 'file', code: 'IMAGE_TOO_LARGE' },
        ]);
      }
    });

    it('throws IMAGE_TYPE_INVALID for unsupported MIME types or spoofed magic bytes', async () => {
      for (const file of [
        makeMulterFile('image/gif', Buffer.from('GIF89a')),
        makeMulterFile('image/jpeg', Buffer.from('not-a-jpeg-file')),
        makeMulterFile('image/png', validJpegBuffer),
        makeMulterFile('image/webp', Buffer.from('RIFF1234AVI ')),
      ]) {
        try {
          await service.uploadProductImage(file);
          expect.unreachable();
        } catch (error) {
          expect(error).toBeInstanceOf(ValidationException);
          expect((error as ValidationException).errors).toEqual([
            { field: 'file', code: 'IMAGE_TYPE_INVALID' },
          ]);
        }
      }
    });

    it('throws IMAGE_UPLOAD_FAILED when Cloudinary rejects the upload', async () => {
      vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation(
        ((_options: unknown, callback?: UploadResponseCallback) => {
          const stream = new PassThrough();
          stream.on('finish', () => {
            callback?.({ message: 'Upstream failure', http_code: 500 } as never);
          });
          return stream;
        }) as unknown as typeof cloudinary.uploader.upload_stream,
      );

      try {
        await service.uploadProductImage(
          makeMulterFile('image/jpeg', validJpegBuffer),
        );
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(InternalException);
        expect((error as InternalException).errors).toEqual([
          { field: null, code: 'IMAGE_UPLOAD_FAILED' },
        ]);
      }
    });
  });
});
