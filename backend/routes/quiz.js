// backend/routes/quiz.js
const express = require("express");
const router  = express.Router();
const db      = require("../db");
const verify  = require("../middleware/auth.js");

// ── POST /api/quiz/score ─────────────────────────────────
router.post("/score", verify, async (req, res) => {
  const { score, total } = req.body;

  if (score === undefined || total === undefined)
    return res.status(400).json({ message: "Score and total are required." });

  try {
    await db.query(
      "INSERT INTO quiz_scores (user_id, score, total) VALUES (?, ?, ?)",
      [req.user.id, score, total]
    );
    res.json({ message: "Score saved!", score, total });
  } catch (err) {
    console.error("Save score error:", err);
    res.status(500).json({ message: "Could not save score." });
  }
});

// ── GET /api/quiz/history ────────────────────────────────
router.get("/history", verify, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT score, total, taken_at FROM quiz_scores WHERE user_id = ? ORDER BY taken_at DESC LIMIT 10",
      [req.user.id]
    );
    res.json({ history: rows });
  } catch (err) {
    console.error("Quiz history error:", err);
    res.status(500).json({ message: "Could not fetch quiz history." });
  }
});

module.exports = router;