import fs from 'fs';
import path from 'path';
import { nanoid } from 'nanoid';

export class LocalUploadAdapter {
  constructor(uploadDir) {
    this.uploadDir = uploadDir;
    fs.mkdirSync(this.uploadDir, { recursive: true });
  }

  async putObject({ buffer, mimeType, extension }) {
    const cleanExt = String(extension || '').toLowerCase();
    if (!/^\.[a-z0-9]{2,5}$/.test(cleanExt)) {
      throw new Error('Verified file extension is required');
    }
    const filename = `upl_${Date.now().toString(36)}_${nanoid(10)}${cleanExt}`;
    const fullPath = path.join(this.uploadDir, filename);
    await fs.promises.writeFile(fullPath, buffer);
    return {
      filename,
      mimeType,
      size: buffer.length,
      url: this.getPublicUrl(filename),
    };
  }

  getPublicUrl(filename) {
    return `/api/uploads/${encodeURIComponent(filename)}`;
  }

  resolveSafePath(filename) {
    const base = path.basename(String(filename || ''));
    if (!base || base !== filename || !/^[a-zA-Z0-9._-]+$/.test(base)) {
      return null;
    }
    return path.join(this.uploadDir, base);
  }

  async deleteObject(filename) {
    const fullPath = this.resolveSafePath(filename);
    if (!fullPath) return false;
    try {
      await fs.promises.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}

export class S3UploadAdapterStub {
  constructor({ bucket, endpoint }) {
    this.bucket = bucket;
    this.endpoint = endpoint;
  }

  async putObject() {
    throw new Error(
      'S3 upload adapter is configured as an interface stub in Phase 3; use local storage adapter.'
    );
  }

  getPublicUrl(key) {
    return `${this.endpoint || 'https://s3.example.com'}/${this.bucket}/${key}`;
  }

  async deleteObject() {
    return false;
  }
}

export function createUploadAdapter() {
  if (process.env.STORAGE_PROVIDER === 's3' && process.env.S3_BUCKET) {
    return new S3UploadAdapterStub({
      bucket: process.env.S3_BUCKET,
      endpoint: process.env.S3_ENDPOINT,
    });
  }
  const dir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.join(process.cwd(), 'uploads');
  return new LocalUploadAdapter(dir);
}
