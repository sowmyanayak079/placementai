/* ──────────────────────────────────────────
   PlacementAI — Aptitude Quiz logic
   This is a FRONTEND file. It runs in the browser.
   It must never contain require(...) or module.exports —
   that belongs only in backend/routes/quiz.js on the server.
   ────────────────────────────────────────── */

// ── Adjust these two if your backend runs on a different port ──
const API_BASE_URL = "";          // e.g. "http://localhost:5000" if frontend & backend run on different ports
const TOKEN_KEY     = "token";    // localStorage key your login page saves the JWT under
const NAME_KEY       = "userName"; // localStorage key your login page saves the user's name under

// ── Question bank: 4 Quant + 4 Logical + 2 Verbal = 10 ──
const QUESTION_BANK = [
  {
    category: "quant",
    text: "A 120 m long train passes a pole in 12 seconds. What is its speed?",
    options: ["36 km/h", "30 km/h", "40 km/h", "45 km/h"],
    correct: 0
  },
  {
    category: "quant",
    text: "If the cost price of 12 articles equals the selling price of 10 articles, what is the profit percentage?",
    options: ["16.67%", "20%", "25%", "10%"],
    correct: 1
  },
  {
    category: "quant",
    text: "Find the next number in the series: 2, 6, 12, 20, 30, ?",
    options: ["38", "40", "42", "44"],
    correct: 2
  },
  {
    category: "quant",
    text: "What is the compound interest on ₹10,000 at 10% per annum for 2 years, compounded annually?",
    options: ["₹2,000", "₹1,900", "₹2,200", "₹2,100"],
    correct: 3
  },
  {
    category: "logic",
    text: "Find the odd one out: Dog, Cat, Lion, Snake, Tiger",
    options: ["Dog", "Snake", "Lion", "Tiger"],
    correct: 1
  },
  {
    category: "logic",
    text: "Statements: All pens are pencils. All pencils are erasers. Conclusion: All pens are erasers. Is the conclusion valid?",
    options: ["True", "False", "Cannot be determined", "None of these"],
    correct: 0
  },
  {
    category: "logic",
    text: "If MONDAY is coded as NPOEBZ (each letter shifted by +1), what is the code for FRIDAY?",
    options: ["GSJEBY", "FSJEBZ", "GSJEBZ", "GTJEBZ"],
    correct: 2
  },
  {
    category: "logic",
    text: "A is the brother of B. B is the sister of C. C is the father of D. How is A related to D?",
    options: ["Father", "Uncle", "Brother", "Grandfather"],
    correct: 1
  },
  {
    category: "verbal",
    text: "Choose the word most similar in meaning to 'Eloquent':",
    options: ["Confused", "Silent", "Articulate", "Rude"],
    correct: 2
  },
  {
    category: "verbal",
    text: "Fill in the blank: She has been working here ___ 2019.",
    options: ["for", "from", "since", "at"],
    correct: 2
  }
];

const CATEGORY_META = {
  quant:  { label: "Quantitative",       badgeClass: "cat-quant",  color: "var(--accent)" },
  logic:  { label: "Logical Reasoning",  badgeClass: "cat-logic",  color: "#a78bfa" },
  verbal: { label: "Verbal Ability",     badgeClass: "cat-verbal", color: "var(--green)" }
};

const TIME_PER_QUESTION = 30;

let state = {
  questions: [],
  currentIndex: 0,
  correct: 0,
  wrong: 0,
  skipped: 0,
  timeLeft: TIME_PER_QUESTION,
  timerId: null,
  answers: [] // { status: 'correct'|'wrong'|'skipped', selectedIndex: number|null }
};

/* ────────────────────────────────────────────────────────
   USER INFO — runs independently of the quiz.
   Wrapped so it can NEVER throw an uncaught error and
   can NEVER block the rest of the page from working.
   ──────────────────────────────────────────────────────── */
function loadUserInfo() {
  const nameEl   = document.getElementById("sidebarName");
  const avatarEl = document.getElementById("avatarInitial");

  try {
    const name = localStorage.getItem(NAME_KEY) || "Guest";
    if (nameEl)   nameEl.textContent = name;
    if (avatarEl) avatarEl.textContent = name.charAt(0).toUpperCase();
  } catch (err) {
    // localStorage can throw in some contexts (e.g. file:// in some browsers, private mode)
    console.warn("Could not load user info:", err);
    if (nameEl)   nameEl.textContent = "Guest";
    if (avatarEl) avatarEl.textContent = "G";
  }
}

function logout() {
  try {
    localStorage.removeItem(NAME_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    console.warn("Could not clear storage:", err);
  }
  window.location.href = "login.html";
}

// ── Helpers ──
function shuffle(array) {
  const arr = array.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(question) {
  const indices = shuffle([0, 1, 2, 3]);
  const options = indices.map(i => question.options[i]);
  const correct = indices.indexOf(question.correct);
  return { ...question, options, correct };
}

// ── Start / restart quiz ──
function startQuiz() {
  state = {
    questions: shuffle(QUESTION_BANK).map(shuffleQuestionOptions),
    currentIndex: 0,
    correct: 0,
    wrong: 0,
    skipped: 0,
    timeLeft: TIME_PER_QUESTION,
    timerId: null,
    answers: []
  };

  document.getElementById("startScreen").style.display = "none";
  document.getElementById("resultScreen").style.display = "none";
  document.getElementById("quizScreen").style.display = "block";

  renderProgressDots();
  renderQuestion();
}

function renderProgressDots() {
  const wrap = document.getElementById("progressDots");
  wrap.innerHTML = "";
  state.questions.forEach((_, i) => {
    const dot = document.createElement("div");
    dot.className = "progress-dot";
    dot.id = `dot-${i}`;
    dot.textContent = i + 1;
    wrap.appendChild(dot);
  });
  updateProgressDots();
}

function updateProgressDots() {
  state.questions.forEach((_, i) => {
    const dot = document.getElementById(`dot-${i}`);
    if (!dot) return;
    dot.classList.remove("current", "correct", "wrong", "skipped");
    const ans = state.answers[i];
    if (ans) {
      dot.classList.add(ans.status);
    } else if (i === state.currentIndex) {
      dot.classList.add("current");
    }
  });
}

function updateLiveScore() {
  document.getElementById("liveCorrect").textContent = state.correct;
  document.getElementById("liveWrong").textContent = state.wrong;
  document.getElementById("liveSkipped").textContent = state.skipped;
  const answered = state.correct + state.wrong + state.skipped;
  document.getElementById("liveScore").textContent = `${state.correct}/${answered}`;
}

function startTimer() {
  clearInterval(state.timerId);
  state.timeLeft = TIME_PER_QUESTION;
  updateTimerDisplay();

  state.timerId = setInterval(() => {
    state.timeLeft--;
    updateTimerDisplay();
    if (state.timeLeft <= 0) {
      clearInterval(state.timerId);
      handleTimeout();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const circle = document.getElementById("timerCircle");
  circle.textContent = state.timeLeft;
  circle.classList.remove("warn", "danger");
  if (state.timeLeft <= 5) circle.classList.add("danger");
  else if (state.timeLeft <= 10) circle.classList.add("warn");
}

function renderQuestion() {
  const q = state.questions[state.currentIndex];
  const meta = CATEGORY_META[q.category];

  const badge = document.getElementById("catBadge");
  badge.textContent = meta.label;
  badge.className = `category-badge ${meta.badgeClass}`;

  document.getElementById("questionNum").textContent =
    `Question ${state.currentIndex + 1} of ${state.questions.length}`;
  document.getElementById("questionText").textContent = q.text;

  const optionsList = document.getElementById("optionsList");
  optionsList.innerHTML = "";
  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.innerHTML = `<span class="option-letter">${String.fromCharCode(65 + idx)}</span><span>${opt}</span>`;
    btn.onclick = () => selectOption(idx);
    optionsList.appendChild(btn);
  });

  document.getElementById("nextBtnWrap").style.display = "none";
  document.getElementById("nextBtn").textContent =
    state.currentIndex === state.questions.length - 1 ? "Finish →" : "Next →";

  updateProgressDots();
  startTimer();
}

function selectOption(idx) {
  clearInterval(state.timerId);
  const q = state.questions[state.currentIndex];
  const isCorrect = idx === q.correct;

  lockOptions(idx, q.correct);

  if (isCorrect) state.correct++;
  else state.wrong++;

  state.answers[state.currentIndex] = {
    status: isCorrect ? "correct" : "wrong",
    selectedIndex: idx
  };

  updateLiveScore();
  updateProgressDots();
  document.getElementById("nextBtnWrap").style.display = "block";
}

function handleTimeout() {
  const q = state.questions[state.currentIndex];
  lockOptions(null, q.correct);

  state.skipped++;
  state.answers[state.currentIndex] = { status: "skipped", selectedIndex: null };

  updateLiveScore();
  updateProgressDots();
  document.getElementById("nextBtnWrap").style.display = "block";
}

function lockOptions(selectedIdx, correctIdx) {
  const buttons = document.querySelectorAll("#optionsList .option-btn");
  buttons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIdx) btn.classList.add("correct");
    else if (idx === selectedIdx) btn.classList.add("wrong");
  });
}

function nextQuestion() {
  if (state.currentIndex < state.questions.length - 1) {
    state.currentIndex++;
    renderQuestion();
  } else {
    showResults();
  }
}

// ── Results ──
function showResults() {
  clearInterval(state.timerId);
  document.getElementById("quizScreen").style.display = "none";
  document.getElementById("resultScreen").style.display = "block";

  const total = state.questions.length;
  document.getElementById("finalScore").textContent = state.correct;
  document.getElementById("finalDen").textContent = `/ ${total}`;

  const pct = (state.correct / total) * 100;
  let message, sub;
  if (pct >= 80) {
    message = "Excellent work! 🎉";
    sub = "You're well prepared for placement aptitude rounds.";
  } else if (pct >= 50) {
    message = "Good job!";
    sub = "Solid effort — a bit more practice and you'll be acing these.";
  } else {
    message = "Keep practicing!";
    sub = "Review the answers below and try again to improve your score.";
  }
  document.getElementById("resultMessage").textContent = message;
  document.getElementById("resultSub").textContent = sub;

  renderCategoryBreakdown();
  renderAnswerReview();
  saveScoreToServer(state.correct, total); // fire-and-forget, never blocks the UI
}

function renderCategoryBreakdown() {
  const grid = document.getElementById("resultGrid");
  grid.innerHTML = "";

  const tally = {};
  Object.keys(CATEGORY_META).forEach(cat => (tally[cat] = { correct: 0, total: 0 }));

  state.questions.forEach((q, i) => {
    tally[q.category].total++;
    if (state.answers[i] && state.answers[i].status === "correct") {
      tally[q.category].correct++;
    }
  });

  Object.keys(CATEGORY_META).forEach(cat => {
    const meta = CATEGORY_META[cat];
    const { correct, total } = tally[cat];
    const pct = total ? (correct / total) * 100 : 0;

    const box = document.createElement("div");
    box.className = "result-cat-box";
    box.innerHTML = `
      <div class="cat-score" style="color:${meta.color}">${correct}/${total}</div>
      <div class="cat-name">${meta.label}</div>
      <div class="cat-bar-wrap">
        <div class="cat-bar-fill" style="width:${pct}%;background:${meta.color}"></div>
      </div>
    `;
    grid.appendChild(box);
  });
}

function renderAnswerReview() {
  const wrap = document.getElementById("answerReviewList");
  wrap.innerHTML = "";

  state.questions.forEach((q, i) => {
    const ans = state.answers[i] || { status: "skipped", selectedIndex: null };
    const item = document.createElement("div");
    item.className = `review-item ${ans.status}-r`;

    const yourAnswer = ans.selectedIndex !== null ? q.options[ans.selectedIndex] : "No answer (skipped)";
    const correctAnswer = q.options[q.correct];

    let answerLine = `<span>Correct answer:</span> ${correctAnswer}`;
    if (ans.status !== "correct") {
      answerLine = `<span>Your answer:</span> ${yourAnswer} &nbsp;·&nbsp; <span>Correct answer:</span> ${correctAnswer}`;
    }

    item.innerHTML = `
      <div class="review-q">${i + 1}. ${q.text}</div>
      <div class="review-a">${answerLine}</div>
    `;
    wrap.appendChild(item);
  });
}

/* ────────────────────────────────────────────────────────
   Save score to your backend (backend/routes/quiz.js → POST /api/quiz/score)
   Wrapped so a failed/slow request never breaks the result screen.
   ──────────────────────────────────────────────────────── */
async function saveScoreToServer(score, total) {
  let token = null;
  try {
    token = localStorage.getItem(TOKEN_KEY);
  } catch (err) {
    console.warn("Could not read token:", err);
  }
  if (!token) return; // not logged in / no token — skip silently

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(`${API_BASE_URL}/api/quiz/score`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ score, total }),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!res.ok) {
      console.warn("Score save failed with status:", res.status);
    }
  } catch (err) {
    console.warn("Could not save score to server:", err);
  }
}

function retryQuiz() {
  startQuiz();
}

// ── Init: runs as soon as the DOM is ready, never blocks on network ──
document.addEventListener("DOMContentLoaded", loadUserInfo);