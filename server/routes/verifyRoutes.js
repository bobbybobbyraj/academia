const express = require("express");
const { upload } = require("../middleware/upload");
const {
  getVerification,
  compareUpload,
  verifyByFile,
} = require("../controllers/verifyController");

const router = express.Router();

function handleUploadOptional(req, res, next) {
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

router.post("/by-file", handleUploadOptional, verifyByFile);
router.get("/:id", getVerification);
router.post("/:id/compare", handleUploadOptional, compareUpload);

module.exports = router;
