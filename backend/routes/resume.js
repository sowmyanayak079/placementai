// backend/routes/resume.js
const express  = require("express");
const router   = express.Router();
const multer   = require("multer");
const path     = require("path");
const db       = require("../db");
const verify   = require("../middleware/auth.js");

// ── Multer config ────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, "../uploads")),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Only PDF, DOC, DOCX files are allowed."));
  },
});

// ── POST /api/resume/upload ──────────────────────────────
router.post("/upload", verify, upload.single("resume"), async (req, res) => {
  if (!req.file)
    return res.status(400).json({ message: "No file uploaded." });

  try {
    await db.query(
      "INSERT INTO resumes (user_id, filename, original) VALUES (?, ?, ?)",
      [req.user.id, req.file.filename, req.file.originalname]
    );
    res.json({ message: "Resume uploaded successfully!", filename: req.file.originalname });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: "Upload failed. Please try again." });
  }
});

// ── GET /api/resume/my ───────────────────────────────────
router.get("/my", verify, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, original, uploaded_at FROM resumes WHERE user_id = ? ORDER BY uploaded_at DESC LIMIT 5",
      [req.user.id]
    );
    res.json({ resumes: rows });
  } catch (err) {
    console.error("Fetch resumes error:", err);
    res.status(500).json({ message: "Could not fetch resumes." });
  }
});

module.exports = router;