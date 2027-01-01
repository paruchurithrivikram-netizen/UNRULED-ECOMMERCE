import { BadRequestException, Injectable } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

@Injectable()
export class StorageService {
  private s3Client: S3Client | null = null;

  private getS3(): S3Client | null {
    if (!process.env.AWS_S3_BUCKET || !process.env.AWS_ACCESS_KEY_ID) {
      return null;
    }
    if (!this.s3Client) {
      this.s3Client = new S3Client({
        region: process.env.AWS_REGION || 'ap-south-1',
      });
    }
    return this.s3Client;
  }

  buildPublicUrl(key: string): string {
    if (process.env.CLOUDFRONT_DOMAIN) {
      return `https://${process.env.CLOUDFRONT_DOMAIN.replace(/^https?:\/\//, '')}/${key}`;
    }
    if (process.env.AWS_S3_BUCKET) {
      return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${key}`;
    }
    const base = process.env.API_PUBLIC_URL || 'http://localhost:4000';
    return `${base}/uploads/${key}`;
  }

  async createPresignedUpload(filename: string, contentType: string) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(contentType)) {
      throw new BadRequestException('Unsupported image content type');
    }

    const ext = filename.split('.').pop()?.toLowerCase() || 'webp';
    const key = `products/${Date.now()}-${randomUUID()}.${ext}`;
    const s3 = this.getS3();

    if (!s3) {
      return {
        mode: 'local',
        key,
        uploadUrl: '/api/admin/storage/upload',
        publicUrl: this.buildPublicUrl(key),
      };
    }

    const cmd = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      Key: key,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    });

    const uploadUrl = await getSignedUrl(s3, cmd, { expiresIn: 300 });
    return {
      mode: 's3',
      key,
      uploadUrl,
      publicUrl: this.buildPublicUrl(key),
    };
  }

  async uploadFileBuffer(file: Express.Multer.File) {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Only JPG, PNG, WEBP, and SVG images allowed');
    }
    const ext = file.originalname.split('.').pop()?.toLowerCase() || 'png';
    const filename = `${Date.now()}-${randomUUID()}.${ext}`;
    const key = `products/${filename}`;
    const s3 = this.getS3();

    if (s3) {
      await s3.send(
        new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
      return { url: this.buildPublicUrl(key), key, storage: 's3' };
    }

    const dir = join(process.cwd(), 'uploads', 'products');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, filename), file.buffer);
    return { url: `/uploads/${key}`, key, storage: 'local' };
  }
}
