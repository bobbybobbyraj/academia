const express = require("express");
const { register, login, me } = require("../controllers/authController");
const { requireInstituteAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireInstituteAuth, me);

module.exports = router;
