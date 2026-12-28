'use strict';

const fs = require('fs');
const path = require('path');
const { SAFE_IMAGE_PATH } = require('./constants');

const BACKEND_ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(BACKEND_ROOT, 'images');
const UPLOADS_DIR = path.join(IMAGES_DIR, 'uploads');
const COVERS_DIR = path.join(IMAGES_DIR, 'covers');
const AVATARS_DIR = path.join(IMAGES_DIR, 'avatars');
const FRONTEND_DIST = path.resolve(BACKEND_ROOT, '..', 'frontend', 'dist');

function ensureImageDirectories() {
  for (const dir of [IMAGES_DIR, UPLOADS_DIR, COVERS_DIR, AVATARS_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Validates that a stored web path looks like one of our own /images/... paths.
 * Optionally rejects SVG (used for user uploads, which are raster-only).
 */
function isSafeImagePath(webPath, { allowSvg = true } = {}) {
  if (typeof webPath !== 'string') return false;
  const match = SAFE_IMAGE_PATH.exec(webPath);
  if (!match) return false;
  if (!allowSvg && match[2].toLowerCase() === 'svg') return false;
  return true;
}

/**
 * Converts a web path such as /images/uploads/img-123-abcd.png into an absolute
 * path inside backend/images, returning null for anything suspicious.
 */
function webPathToAbsolute(webPath) {
  if (!isSafeImagePath(webPath)) return null;
  const relative = webPath.replace(/^\/images\//, '');
  const absolute = path.resolve(IMAGES_DIR, relative);
  const rootWithSeparator = IMAGES_DIR.endsWith(path.sep) ? IMAGES_DIR : IMAGES_DIR + path.sep;
  if (!absolute.startsWith(rootWithSeparator)) return null;
  return absolute;
}

function imageExists(webPath) {
  const absolute = webPathToAbsolute(webPath);
  if (!absolute) return false;
  try {
    return fs.statSync(absolute).isFile();
  } catch {
    return false;
  }
}

/**
 * Deletes a previously uploaded file (only inside /images/uploads/).
 * Seed covers and avatars are tracked project assets and are never deleted,
 * and any cleanup failure is swallowed so a delete request never crashes
 * because a file was already removed from disk.
 */
async function removeUploadedImage(webPath) {
  if (typeof webPath !== 'string' || !webPath.startsWith('/images/uploads/')) return false;
  const absolute = webPathToAbsolute(webPath);
  if (!absolute) return false;
  const uploadsRoot = UPLOADS_DIR.endsWith(path.sep) ? UPLOADS_DIR : UPLOADS_DIR + path.sep;
  if (!absolute.startsWith(uploadsRoot)) return false;
  try {
    await fs.promises.unlink(absolute);
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`[files] Could not remove upload ${path.basename(absolute)}: ${error.message}`);
    }
    return false;
  }
}

module.exports = {
  BACKEND_ROOT,
  IMAGES_DIR,
  UPLOADS_DIR,
  COVERS_DIR,
  AVATARS_DIR,
  FRONTEND_DIST,
  ensureImageDirectories,
  isSafeImagePath,
  webPathToAbsolute,
  imageExists,
  removeUploadedImage,
};
