const multer = require("multer");
const path = require("path");
const fs = require("fs");

const MAX_BYTES = Number(process.env.MAX_FILE_MB || 10) * 1024 * 1024;
const MAX_BULK_FILES = Math.min(
  200,
  Math.max(1, Number(process.env.BULK_MAX_FILES || 50))
);

const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const ALLOWED_EXT = new Set([
  ".pdf",
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".mp4",
  ".webm",
  ".mov",
]);

function ensureUploadDir() {
  const dir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, ensureUploadDir());
  },
  filename(_req, file, cb) {
    const safe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, "_");
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    cb(null, `${unique}-${safe}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (ALLOWED_EXT.has(ext) && ALLOWED_MIME.has(file.mimetype)) {
    return cb(null, true);
  }
  cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "file"));
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter,
});

const uploadBulk = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: MAX_BULK_FILES },
  fileFilter,
});

module.exports = {
  upload,
  uploadBulk,
  MAX_BYTES,
  MAX_BULK_FILES,
  ALLOWED_MIME,
  ALLOWED_EXT,
};
