'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { UPLOADS_DIR, ensureImageDirectories } = require('../utils/files');

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

ensureImageDirectories();

const ALLOWED_TYPES = new Map([
  ['image/jpeg', { extension: '.jpg', extensions: ['.jpg', '.jpeg'], label: 'JPEG' }],
  ['image/png', { extension: '.png', extensions: ['.png'], label: 'PNG' }],
  ['image/webp', { extension: '.webp', extensions: ['.webp'], label: 'WebP' }],
]);

// Each validator checks the file signature ("magic bytes") at the start of the file.
const SIGNATURE_CHECKS = {
  'image/jpeg': (buffer) => buffer.length >= 3
    && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  'image/png': (buffer) => buffer.length >= 8
    && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (buffer) => buffer.length >= 12
    && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
    && buffer.subarray(8, 12).toString('ascii') === 'WEBP',
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, UPLOADS_DIR);
  },
  filename: (_req, file, callback) => {
    // Never trust the client filename: generate a random name and derive the
    // extension from the validated MIME type.
    const spec = ALLOWED_TYPES.get(file.mimetype);
    const extension = spec ? spec.extension : '.bin';
    const randomPart = crypto.randomBytes(12).toString('hex');
    callback(null, `img-${Date.now()}-${randomPart}${extension}`);
  },
});

function fileFilter(_req, file, callback) {
  const spec = ALLOWED_TYPES.get(file.mimetype);
  if (!spec) {
    return callback(new AppError('Only JPEG, PNG and WebP images are allowed.', 400));
  }
  const originalExtension = path.extname(file.originalname || '').toLowerCase();
  if (!spec.extensions.includes(originalExtension)) {
    return callback(new AppError('Unsupported image file extension. Use .jpg, .jpeg, .png or .webp.', 400));
  }
  return callback(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 5,
  },
});

/**
 * Confirms that the saved file really is the image type it claims to be.
 * Removes the temporary file when validation fails so nothing invalid stays
 * inside images/uploads.
 */
async function verifyUploadedImage(file) {
  const checker = SIGNATURE_CHECKS[file.mimetype];
  const absolute = path.resolve(file.path || '');
  const uploadsRoot = UPLOADS_DIR.endsWith(path.sep) ? UPLOADS_DIR : UPLOADS_DIR + path.sep;
  const insideUploads = absolute.startsWith(uploadsRoot);

  const removeTempFile = async () => {
    if (insideUploads) await fs.promises.unlink(absolute).catch(() => {});
  };

  if (!checker || !insideUploads) {
    await removeTempFile();
    throw new AppError('Only JPEG, PNG and WebP images are allowed.', 400);
  }

  let handle;
  try {
    handle = await fs.promises.open(absolute, 'r');
    const header = Buffer.alloc(16);
    const { bytesRead } = await handle.read(header, 0, 16, 0);
    if (bytesRead < 3 || !checker(header)) {
      throw new AppError('The uploaded file is not a valid image. Its contents do not match a JPEG, PNG or WebP file.', 400);
    }
  } catch (error) {
    await removeTempFile();
    if (error instanceof AppError) throw error;
    throw new AppError('The uploaded image could not be validated. Please try again.', 400);
  } finally {
    if (handle) await handle.close().catch(() => {});
  }
}

module.exports = { upload, verifyUploadedImage, ALLOWED_TYPES };
