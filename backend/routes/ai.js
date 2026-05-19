// backend/routes/ai.js
const express = require("express");
const router  = express.Router();
const axios   = require("axios");
const verify  = require("../middleware/auth.js");

// ── POST /api/ai/questions ───────────────────────────────
// Body: { topic: "JavaScript" }
router.post("/questions", verify, async (req, res) => {
  const { topic } = req.body;
  const subject = topic ? topic.trim() : "general software engineering";

  try {
    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [
          {
            role: "user",
            content: `Generate 5 interview questions for a placement/campus recruitment interview on the topic: "${subject}".

Return ONLY a JSON array (no markdown, no preamble) in this format:
[
  {
    "question": "question text here",
    "hint": "brief hint or key points to cover"
  }
]`,
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
      }
    );

    const raw = response.data.content[0].text;
    // Strip any accidental markdown fences
    const clean = raw.replace(/```json|```/g, "").trim();
    const questions = JSON.parse(clean);

    res.json({ questions });
  } catch (err) {
    console.error("AI error:", err?.response?.data || err.message);

    // Fallback questions if API key not set or fails
    const fallback = [
      { question: "Tell me about yourself and your technical background.", hint: "Mention education, projects, and key skills." },
      { question: `Explain the core concepts of ${subject}.`, hint: "Cover fundamentals and give examples." },
      { question: "Describe a challenging project you built and how you solved it.", hint: "Use STAR method: Situation, Task, Action, Result." },
      { question: "What is the difference between a stack and a queue?", hint: "LIFO vs FIFO, use cases for each." },
      { question: "Where do you see yourself in 5 years?", hint: "Show ambition aligned with the company's growth." },
    ];
    res.json({ questions: fallback, note: "Using fallback questions (check ANTHROPIC_API_KEY in .env)" });
  }
});

module.exports = router;