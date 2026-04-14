const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeInstitutionName(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (s.length < 2 || s.length > 200) return null;
  return s;
}

function sanitizeAbbreviation(raw) {
  if (raw == null || raw === "") return "";
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (s.length > 32) return null;
  return s;
}

function sanitizeEmail(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  if (s.length < 3 || s.length > 254 || !EMAIL_RE.test(s)) return null;
  return s;
}

function validatePassword(raw) {
  if (typeof raw !== "string" || raw.length < 8 || raw.length > 128) return null;
  return raw;
}

module.exports = {
  sanitizeInstitutionName,
  sanitizeAbbreviation,
  sanitizeEmail,
  validatePassword,
};
