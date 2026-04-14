const crypto = require("crypto");
const fs = require("fs");
const Document = require("../models/Document");
const { sanitizeVerificationId } = require("../utils/sanitize");

function registeredByFromDoc(doc) {
  if (!doc || (!doc.instituteName && !doc.instituteId)) return null;
  return {
    institutionName: doc.instituteName || "Institute",
    abbreviation: doc.instituteAbbreviation || null,
  };
}

function hashFileBuffer(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function getVerification(req, res) {
  const id = sanitizeVerificationId(req.params.id);
  if (!id) {
    return res.status(400).json({
      status: "INVALID_ID",
      message:
        "This is not a valid verification number. It must be a full UUID (for example 550e8400-e29b-41d4-a716-446655440000) with no spaces or missing characters.",
    });
  }

  const doc = await Document.findOne({ publicId: id }).lean();
  if (!doc) {
    return res.status(404).json({
      status: "NOT_FOUND",
      message:
        "No document is registered under this verification number in this system. Check the number, or ask the issuing office to confirm the document was registered here.",
    });
  }

  return res.json({
    status: "VALID",
    verificationId: doc.publicId,
    registeredAt: doc.timestamp,
    originalFilename: doc.filename,
    registeredBy: registeredByFromDoc(doc),
  });
}

async function compareUpload(req, res) {
  const id = sanitizeVerificationId(req.params.id);
  if (!id) {
    return res.status(400).json({
      status: "INVALID_ID",
      message:
        "This is not a valid verification number. It must be a complete UUID exactly as issued.",
    });
  }

  if (!req.file) {
    return res.status(400).json({ error: "Select a PDF, image, or video file to compare against this registration." });
  }

  const filePath = req.file.path;
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } finally {
    try {
      fs.unlinkSync(filePath);
    } catch {
      /* ignore */
    }
  }

  const uploadedHash = hashFileBuffer(buffer);
  const doc = await Document.findOne({ publicId: id }).lean();

  if (!doc) {
    return res.status(404).json({
      status: "NOT_FOUND",
      message:
        "No registration exists for this verification number, so the file cannot be compared.",
    });
  }

  const match = uploadedHash === doc.hash;
  return res.json({
    status: "VALID",
    match,
    contentFingerprint: uploadedHash,
    registeredBy: registeredByFromDoc(doc),
    message: match
      ? "The file you uploaded is byte-for-byte identical to the file that was registered under this verification number."
      : "The file you uploaded is not identical to the registered file. Even a small change (export, scan, or compression) produces a different fingerprint.",
  });
}

/**
 * Verify by file contents only: hash the upload and look up by fingerprint.
 * File name is not used to decide a match—only the SHA-256 of the bytes.
 */
async function verifyByFile(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: "Select a PDF, image, or video file to look up by its digital fingerprint." });
  }

  const filePath = req.file.path;
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } finally {
    try {
      fs.unlinkSync(filePath);
    } catch {
      /* ignore */
    }
  }

  const contentFingerprint = hashFileBuffer(buffer);
  const docs = await Document.find({ hash: contentFingerprint })
    .sort({ timestamp: -1 })
    .lean();

  if (!docs.length) {
    return res.status(404).json({
      status: "NOT_FOUND",
      message:
        "This exact file has not been registered in this system. Matching uses the full file contents (SHA-256 fingerprint), not the file name—renaming does not affect the result.",
      contentFingerprint,
    });
  }

  const primary = docs[0];
  return res.json({
    status: "VALID",
    message:
      "This file matches a registration: the digital fingerprint of your upload is the same as a file on record. The filename you use when uploading does not need to match the original.",
    contentFingerprint,
    verificationId: primary.publicId,
    registeredAt: primary.timestamp,
    originalFilename: primary.filename,
    registeredBy: registeredByFromDoc(primary),
    totalRegistrations: docs.length,
    allRegistrations:
      docs.length > 1
        ? docs.map((d) => ({
            verificationId: d.publicId,
            registeredAt: d.timestamp,
            registeredBy: registeredByFromDoc(d),
          }))
        : undefined,
  });
}

module.exports = { getVerification, compareUpload, verifyByFile };
