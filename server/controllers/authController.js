const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Institute = require("../models/Institute");
const {
  sanitizeInstitutionName,
  sanitizeAbbreviation,
  sanitizeEmail,
  validatePassword,
} = require("../utils/instituteValidate");

const SALT_ROUNDS = 12;
const JWT_EXPIRES = process.env.JWT_EXPIRES || "7d";

function signToken(instituteId) {
  return jwt.sign({ sub: String(instituteId) }, process.env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  });
}

async function register(req, res) {
  const institutionName = sanitizeInstitutionName(req.body?.institutionName);
  const abbreviation = sanitizeAbbreviation(req.body?.abbreviation ?? "");
  const email = sanitizeEmail(req.body?.email);
  const password = validatePassword(req.body?.password);

  if (!institutionName) {
    return res.status(400).json({
      error: "Institution name is required and must be at least 2 characters (for example: “State College of Engineering”).",
    });
  }
  if (abbreviation === null) {
    return res.status(400).json({
      error: "Short name or code cannot be longer than 32 characters. Leave it blank if you do not use one.",
    });
  }
  if (!email) {
    return res.status(400).json({
      error: "Enter a valid email address. This will be your institute’s sign-in username.",
    });
  }
  if (!password) {
    return res.status(400).json({
      error: "Password must be at least 8 characters long.",
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  try {
    const institute = await Institute.create({
      institutionName,
      abbreviation: abbreviation || "",
      email,
      passwordHash,
    });
    const token = signToken(institute._id);
    return res.status(201).json({
      token,
      institute: {
        id: String(institute._id),
        institutionName: institute.institutionName,
        abbreviation: institute.abbreviation || "",
        email: institute.email,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: "This email is already registered. Use Institute sign in, or use a different email for a new institute account.",
      });
    }
    return res.status(500).json({
      error: "The server could not complete registration. Try again; if it keeps failing, confirm MongoDB is running.",
    });
  }
}

async function login(req, res) {
  const email = sanitizeEmail(req.body?.email);
  const password = validatePassword(req.body?.password);

  if (!email || !password) {
    return res.status(400).json({
      error: "Enter both the email address and password you used when you created the institute account.",
    });
  }

  const institute = await Institute.findOne({ email }).select("+passwordHash").lean();
  if (!institute) {
    return res.status(401).json({
      error: "No institute account was found for this email, or the password is wrong. Check spelling, or create an account under Institute sign up.",
    });
  }

  const ok = await bcrypt.compare(password, institute.passwordHash);
  if (!ok) {
    return res.status(401).json({
      error: "No institute account was found for this email, or the password is wrong. Check spelling, or create an account under Institute sign up.",
    });
  }

  const token = signToken(institute._id);
  return res.json({
    token,
    institute: {
      id: String(institute._id),
      institutionName: institute.institutionName,
      abbreviation: institute.abbreviation || "",
      email: institute.email,
    },
  });
}

function me(req, res) {
  const i = req.institute;
  if (!i) {
    return res.status(401).json({
      error: "Your session is no longer valid. Use Institute sign in to continue.",
    });
  }
  return res.json({
    institute: {
      id: String(i._id),
      institutionName: i.institutionName,
      abbreviation: i.abbreviation || "",
      email: i.email,
    },
  });
}

module.exports = { register, login, me };
