const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { UPLOAD_DIR, MAX_IMAGE_SIZE_BYTES, ALLOWED_IMAGE_MIME_TYPES } = require('../config');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error('Only JPG, PNG, WebP, or GIF image files are allowed.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  }
});

function saveLocalImage(file) {
  if (!file) return null;
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${filename}`;
}

function handleUploadMiddleware(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Image size must be 5 MB or less.' });
    }
    return res.status(err.status || 400).json({ error: err.message || 'Invalid image upload.' });
  });
}

module.exports = {
  handleUploadMiddleware,
  saveLocalImage
};
