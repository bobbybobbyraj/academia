const jwt = require("jsonwebtoken");
const Institute = require("../models/Institute");

function getBearerToken(req) {
  const h = req.headers.authorization;
  if (!h || typeof h !== "string") return null;
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

async function requireInstituteAuth(req, res, next) {
  const token = getBearerToken(req);
  if (!token) {
    return res.status(401).json({
      error:
        "You must be signed in as an institute to register files. Open Institute sign in, log in, then try uploading again.",
    });
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      error: "Server is misconfigured (missing JWT_SECRET). Contact the person who runs this application.",
    });
  }
  try {
    const payload = jwt.verify(token, secret);
    const id = payload.sub;
    if (!id) {
      return res.status(401).json({
        error: "Your session is not valid. Use Institute sign in to get a new session.",
      });
    }
    const institute = await Institute.findById(id)
      .select("institutionName abbreviation email")
      .lean();
    if (!institute) {
      return res.status(401).json({
        error: "This account no longer exists in the database. Create a new institute account or use another login.",
      });
    }
    req.institute = institute;
    req.instituteId = institute._id;
    next();
  } catch {
    return res.status(401).json({
      error:
        "Your sign-in session has expired or the token is invalid. Use Institute sign in again; sessions typically last several days.",
    });
  }
}

module.exports = { requireInstituteAuth, getBearerToken };
