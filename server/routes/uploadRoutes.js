const express = require("express");
const { upload, uploadBulk, MAX_BULK_FILES } = require("../middleware/upload");
const { uploadDocument, uploadBulkDocuments } = require("../controllers/uploadController");
const { requireInstituteAuth } = require("../middleware/auth");

const router = express.Router();

function handleUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          error: "File is too large. Please use a smaller file.",
        });
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          error: "Only PDF, image, and video files are allowed.",
        });
      }
      return res.status(400).json({ error: "Upload could not be completed." });
    }
    next();
  });
}

function handleBulkUpload(req, res, next) {
  uploadBulk.array("files", MAX_BULK_FILES)(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          error: "One or more files are too large.",
        });
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          error: "Only PDF, image, and video files are allowed.",
        });
      }
      if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_PART_COUNT") {
        return res.status(400).json({
          error: `Too many files in one batch. Maximum is ${MAX_BULK_FILES} files.`,
        });
      }
      return res.status(400).json({ error: "Bulk upload could not be completed." });
    }
    next();
  });
}

router.post("/", requireInstituteAuth, handleUpload, uploadDocument);
router.post("/bulk", requireInstituteAuth, handleBulkUpload, uploadBulkDocuments);

module.exports = router;
