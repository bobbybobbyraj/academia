require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const uploadRoutes = require("./routes/uploadRoutes");
const verifyRoutes = require("./routes/verifyRoutes");
const authRoutes = require("./routes/authRoutes");

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("Missing MONGO_URI in environment.");
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("Set JWT_SECRET in .env to a long random string (at least 16 characters).");
  process.exit(1);
}

const app = express();

const corsOrigin =
  process.env.CORS_ORIGIN === "strict"
    ? process.env.CLIENT_URL || "http://localhost:5173"
    : true;

app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);
app.use(express.json({ limit: "32kb" }));

app.use("/auth", authRoutes);

app.get("/health", (_req, res) => {
  res.json({ ok: true, instituteAuth: true });
});

app.use("/upload", uploadRoutes);
app.use("/verify", verifyRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found." });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  })
  .catch(() => {
    console.error("Could not connect to the database.");
    process.exit(1);
  });
