const { validate: isUuid } = require("uuid");

/**
 * Validates verification ID format (UUID v4).
 * Returns trimmed string or null if invalid.
 */
function sanitizeVerificationId(raw) {
  if (raw == null || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (trimmed.length > 64) return null;
  if (!isUuid(trimmed)) return null;
  return trimmed;
}

function safeFilename(name) {
  if (typeof name !== "string") return "document";
  const base = name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
  return base || "document";
}

module.exports = { sanitizeVerificationId, safeFilename };
