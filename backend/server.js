// backend/server.js
require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const path    = require("path");

const authRoutes   = require("./routes/auth");
const resumeRoutes = require("./routes/resume");
const quizRoutes   = require("./routes/quiz");
const aiRoutes     = require("./routes/ai");

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ───────────────────────────────────────────
app.use(cors({
  origin: ["http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:3000"],
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── Routes ───────────────────────────────────────────────
app.use("/api/auth",   authRoutes);
app.use("/api/resume", resumeRoutes);
app.use("/api/quiz",   quizRoutes);
app.use("/api/ai",     aiRoutes);

// ── Health check ─────────────────────────────────────────
app.get("/", (req, res) => res.json({ status: "✅ Placement Platform API is running" }));

// ── Global error handler ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ message: err.message || "Something went wrong." });
});

// ── Start ────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Server Running on Port ${PORT}`);
  console.log(`   http://localhost:${PORT}\n`);
});