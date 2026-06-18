// backend/routes/ai.js
// backend/routes/ai.js
const express = require("express");
const router  = express.Router();
const axios   = require("axios");
const db      = require("../db");
const verify  = require("../middleware/auth.js");

const CLAUDE_HEADERS = {
  "Content-Type": "application/json",
  "x-api-key": process.env.ANTHROPIC_API_KEY,
  "anthropic-version": "2023-06-01",
};

// POST /api/ai/questions
router.post("/questions", verify, async (req, res) => {
  const { topic, difficulty = "medium", count = 5, role = "Software Engineer" } = req.body;
  const subject = topic ? topic.trim() : "general software engineering";

  try {
    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        messages: [{
          role: "user",
          content: `You are an expert campus recruiter at a top tech company.
Generate exactly ${count} ${difficulty}-difficulty interview questions for the role of "${role}" on the topic: "${subject}".

Return ONLY a JSON array (no markdown, no preamble):
[
  {
    "question": "question text",
    "hint": "key points to cover",
    "type": "technical|behavioral|situational",
    "difficulty": "easy|medium|hard",
    "expected_duration_minutes": 2
  }
]`
        }],
      },
      { headers: CLAUDE_HEADERS }
    );

    const raw   = response.data.content[0].text;
    const clean = raw.replace(/```json|```/g, "").trim();
    const questions = JSON.parse(clean);
    res.json({ questions });
  } catch (err) {
    console.error("AI questions error:", err?.response?.data || err.message);
    res.json({
      questions: getFallback(subject),
      note: "Using fallback questions (check ANTHROPIC_API_KEY in .env)"
    });
  }
});

// POST /api/ai/evaluate
router.post("/evaluate", verify, async (req, res) => {
  const { question, answer, topic = "General" } = req.body;
  if (!question || !answer)
    return res.status(400).json({ message: "question and answer are required." });

  try {
    const response = await axios.post(
      "https://api.anthropic.com/v1/messages",
      {
        model: "claude-sonnet-4-6",
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: `You are a strict but fair campus interview evaluator.

QUESTION: ${question}
CANDIDATE ANSWER: ${answer}
TOPIC: ${topic}

Evaluate and return ONLY a JSON object (no markdown):
{
  "score": <integer 0-10>,
  "grade": "A+|A|B+|B|C|D|F",
  "verdict": "Excellent|Good|Average|Needs Improvement|Poor",
  "strengths": ["point1", "point2"],
  "improvements": ["point1", "point2"],
  "model_answer": "A concise ideal answer in 3-5 sentences.",
  "keywords_missed": ["keyword1", "keyword2"],
  "confidence_tip": "One sentence tip to sound more confident."
}`
        }],
      },
      { headers: CLAUDE_HEADERS }
    );

    const raw   = response.data.content[0].text;
    const clean = raw.replace(/```json|```/g, "").trim();
    const evaluation = JSON.parse(clean);

    try {
      await db.query(
        "INSERT INTO interview_answers (user_id, topic, question, answer, score, feedback) VALUES (?,?,?,?,?,?)",
        [req.user.id, topic, question, answer, evaluation.score, JSON.stringify(evaluation)]
      );
    } catch (dbErr) {
      console.warn("Could not save answer to DB:", dbErr.message);
    }

    res.json({ evaluation });
  } catch (err) {
    console.error("AI evaluate error:", err?.response?.data || err.message);
    res.status(500).json({ message: "Could not evaluate answer. Check your API key." });
  }
});

// POST /api/ai/mock-session
router.post("/mock-session", verify, async (req, res) => {
  const { topic = "general", role = "Software Engineer", difficulty = "medium" } = req.body;
  try {
    const [result] = await db.query(
      "INSERT INTO interview_sessions (user_id, topic, role, difficulty, status) VALUES (?,?,?,?,'active')",
      [req.user.id, topic, role, difficulty]
    );
    res.json({ session_id: result.insertId, topic, role, difficulty });
  } catch (err) {
    console.error("Session create error:", err.message);
    res.status(500).json({ message: "Could not create session." });
  }
});

// GET /api/ai/history
router.get("/history", verify, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT topic, score, question, taken_at
       FROM interview_answers WHERE user_id = ?
       ORDER BY taken_at DESC LIMIT 20`,
      [req.user.id]
    );
    res.json({ history: rows });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch history." });
  }
});

// GET /api/ai/stats
router.get("/stats", verify, async (req, res) => {
  try {
    const [[stats]] = await db.query(
      `SELECT COUNT(*) as total, ROUND(AVG(score),1) as avg_score, MAX(score) as best_score
       FROM interview_answers WHERE user_id = ?`,
      [req.user.id]
    );
    res.json({ stats });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch stats." });
  }
});

function getFallback(subject) {
  return [
    { question: "Tell me about yourself and your technical background.", hint: "Mention education, projects, key skills.", type: "behavioral", difficulty: "easy", expected_duration_minutes: 2 },
    { question: `Explain the core concepts of ${subject}.`, hint: "Cover fundamentals and give examples.", type: "technical", difficulty: "medium", expected_duration_minutes: 3 },
    { question: "Describe a challenging project and how you solved it.", hint: "Use STAR method.", type: "behavioral", difficulty: "medium", expected_duration_minutes: 3 },
    { question: "What is the difference between a stack and a queue?", hint: "LIFO vs FIFO, use cases.", type: "technical", difficulty: "easy", expected_duration_minutes: 2 },
    { question: "Where do you see yourself in 5 years?", hint: "Show ambition aligned with company goals.", type: "behavioral", difficulty: "easy", expected_duration_minutes: 2 },
  ];
}

module.exports = router;