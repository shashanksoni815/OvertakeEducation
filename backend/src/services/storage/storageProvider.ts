import { v2 as cloudinary } from 'cloudinary';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';

export interface UploadOptions {
  folder?: string;
  publicId?: string;
  originalName?: string;
  alt?: string;
}

export interface UploadResult {
  publicId: string;
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface IStorageProvider {
  upload(buffer: Buffer, mimeType: string, options: UploadOptions): Promise<UploadResult>;
  delete(publicId: string): Promise<boolean>;
}

export class CloudinaryProvider implements IStorageProvider {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  async upload(buffer: Buffer, _mimeType: string, options: UploadOptions): Promise<UploadResult> {
    const folder = options.folder || process.env.CLOUDINARY_UPLOAD_FOLDER || 'overtake-education';

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          overwrite: false,
          unique_filename: true,
          use_filename: true,
        },
        (error, result) => {
          if (error || !result) {
            return reject(error || new Error('Cloudinary upload returned empty result'));
          }
          resolve({
            publicId: result.public_id,
            secureUrl: result.secure_url,
            width: result.width || 800,
            height: result.height || 600,
            format: result.format || 'png',
            bytes: result.bytes || buffer.length,
          });
        }
      );

      const readable = new Readable();
      readable.push(buffer);
      readable.push(null);
      readable.pipe(uploadStream);
    });
  }

  async delete(publicId: string): Promise<boolean> {
    try {
      const res = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      return res.result === 'ok';
    } catch (err) {
      console.error('Cloudinary destroy error:', err);
      return false;
    }
  }
}

export class LocalDiskProvider implements IStorageProvider {
  private baseDir: string;

  constructor() {
    this.baseDir = path.resolve(process.cwd(), '../frontend/public/uploads');
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async upload(buffer: Buffer, _mimeType: string, options: UploadOptions): Promise<UploadResult> {
    const timestamp = Date.now();
    const cleanName = (options.originalName || 'file')
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();
    const filename = `${timestamp}_${cleanName}`;
    const targetPath = path.join(this.baseDir, filename);

    await fs.promises.writeFile(targetPath, buffer);

    const ext = path.extname(cleanName).replace('.', '') || 'png';
    const publicId = `local_uploads/${filename}`;
    const secureUrl = `/uploads/${filename}`;

    return {
      publicId,
      secureUrl,
      width: 800,
      height: 500,
      format: ext,
      bytes: buffer.length,
    };
  }

  async delete(publicId: string): Promise<boolean> {
    try {
      const filename = path.basename(publicId);
      const filePath = path.join(this.baseDir, filename);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        return true;
      }
      return false;
    } catch (err) {
      console.error('LocalDisk delete error:', err);
      return false;
    }
  }
}

let activeStorageProvider: IStorageProvider | null = null;

export function getStorageProvider(): IStorageProvider {
  if (activeStorageProvider) {
    return activeStorageProvider;
  }

  const hasCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME) &&
    Boolean(process.env.CLOUDINARY_API_KEY) &&
    Boolean(process.env.CLOUDINARY_API_SECRET);

  if (hasCloudinary) {
    activeStorageProvider = new CloudinaryProvider();
  } else {
    console.warn(
      '⚠️ Cloudinary credentials missing. Defaulting to LocalDiskProvider for development uploads.'
    );
    activeStorageProvider = new LocalDiskProvider();
  }

  return activeStorageProvider;
}
