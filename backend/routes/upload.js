'use strict';

const express = require('express');
const AppError = require('../utils/AppError');
const { upload, verifyUploadedImage } = require('../middleware/upload');
const { verifyToken } = require('../middleware/verifyToken');

const router = express.Router();

/**
 * POST /api/upload — authenticated image upload (single file, field name "image").
 * Runs authentication first so anonymous callers can never write files to disk.
 * Multer stores the file with a random safe name, then the bytes are checked
 * against the JPEG/PNG/WebP signatures before the URL is returned.
 */
router.post('/', verifyToken, (req, res, next) => {
  upload.single('image')(req, res, async (uploadError) => {
    if (uploadError) {
      return next(uploadError);
    }
    try {
      if (!req.file) {
        throw new AppError('Please choose an image to upload.', 400);
      }
      await verifyUploadedImage(req.file);

      return res.status(201).json({
        message: 'Image uploaded successfully.',
        image: {
          url: `/images/uploads/${req.file.filename}`,
          filename: req.file.filename,
          size: req.file.size,
          mimetype: req.file.mimetype,
        },
      });
    } catch (error) {
      if (req.file && req.file.path) {
        // verifyUploadedImage already removes invalid files; this covers any other failure.
        try {
          const fs = require('fs');
          await fs.promises.unlink(req.file.path);
        } catch {
          // File was already removed or never written — nothing else to clean up.
        }
      }
      return next(error);
    }
  });
});

module.exports = router;
