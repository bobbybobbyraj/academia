const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const QRCode = require("qrcode");
const Document = require("../models/Document");
const { safeFilename } = require("../utils/sanitize");

function hashFileBuffer(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function clientBaseUrl() {
  return process.env.CLIENT_URL?.replace(/\/$/, "") || "http://localhost:5173";
}

/**
 * Register one file from disk; deletes temp file. Used by single and bulk upload.
 */
async function registerFileFromDisk(filePath, originalname, institute, { includeQr }) {
  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } catch {
    try {
      fs.unlinkSync(filePath);
    } catch {
      /* ignore */
    }
    return {
      ok: false,
      error: "The server could not read this file. Try uploading again, or use a different file format (PDF, image, or video).",
    };
  }

  const hash = hashFileBuffer(buffer);
  const publicId = uuidv4();
  const filename = safeFilename(originalname);

  try {
    await Document.create({
      publicId,
      hash,
      filename,
      timestamp: new Date(),
      instituteId: institute ? institute._id : null,
      instituteName: institute ? institute.institutionName : null,
      instituteAbbreviation: institute?.abbreviation ? institute.abbreviation : null,
    });
  } catch {
    try {
      fs.unlinkSync(filePath);
    } catch {
      /* ignore */
    }
    return {
      ok: false,
      error: "Could not save this registration to the database. Try again in a moment; if the problem continues, check that MongoDB is running.",
    };
  }

  try {
    fs.unlinkSync(filePath);
  } catch {
    /* ignore */
  }

  const clientBase = clientBaseUrl();
  const verificationUrl = `${clientBase}/verify/${publicId}`;

  let qrCodeDataUrl = null;
  if (includeQr) {
    try {
      qrCodeDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: "M",
      });
    } catch {
      qrCodeDataUrl = null;
    }
  }

  return {
    ok: true,
    data: {
      verificationId: publicId,
      verificationUrl,
      originalFilename: filename,
      qrCodeDataUrl,
      registeredBy: institute
        ? {
            institutionName: institute.institutionName,
            abbreviation: institute.abbreviation || null,
          }
        : null,
    },
  };
}

async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({
      error: "No file was received. Choose one PDF, image, or video file, then click Upload again.",
    });
  }

  const inst = req.institute;
  const outcome = await registerFileFromDisk(
    req.file.path,
    req.file.originalname,
    inst,
    { includeQr: true }
  );

  if (!outcome.ok) {
    return res.status(500).json({ error: outcome.error });
  }

  res.status(201).json({
    verificationId: outcome.data.verificationId,
    verificationUrl: outcome.data.verificationUrl,
    qrCodeDataUrl: outcome.data.qrCodeDataUrl,
    message:
      "Registration complete. A unique verification number and fingerprint have been stored for your institute. Share the number, link, or QR code so others can confirm this exact file.",
    registeredBy: outcome.data.registeredBy,
  });
}

async function uploadBulkDocuments(req, res) {
  const files = req.files;
  if (!files?.length) {
    return res.status(400).json({
      error: "No files were received. Use “Choose files”, select one or more PDFs, images, or videos, then click Register all.",
    });
  }

  const inst = req.institute;
  const results = [];
  let successCount = 0;
  let failCount = 0;

  for (const f of files) {
    const outcome = await registerFileFromDisk(f.path, f.originalname, inst, {
      includeQr: false,
    });
    if (outcome.ok) {
      successCount += 1;
      results.push({
        status: "ok",
        originalFilename: outcome.data.originalFilename,
        verificationId: outcome.data.verificationId,
        verificationUrl: outcome.data.verificationUrl,
      });
    } else {
      failCount += 1;
      results.push({
        status: "error",
        originalFilename: safeFilename(f.originalname),
        error: outcome.error,
      });
    }
  }

  const instLabel = inst?.institutionName || "your institute";
  const summary =
    failCount === 0
      ? `All ${successCount} file(s) registered successfully under ${instLabel}. Download the CSV for verification numbers and links.`
      : `${successCount} file(s) registered under ${instLabel}; ${failCount} file(s) failed. Review the table for each failure reason, fix those files, and upload them again.`;

  res.status(201).json({
    message: summary,
    successCount,
    failCount,
    total: files.length,
    results,
    registeredBy: inst
      ? {
          institutionName: inst.institutionName,
          abbreviation: inst.abbreviation || null,
        }
      : null,
  });
}

module.exports = { uploadDocument, uploadBulkDocuments };
