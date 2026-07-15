const express = require("express");
const requireAuth = require("../middleware/auth");
const Snippet = require("../models/Snippet");
const User = require("../models/User");
const { runCode, isClientSideLanguage } = require("../utils/judge0");

const router = express.Router();

function todayString() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
}

function updateStreak(user) {
  const today = todayString();
  if (user.lastStreakDate === today) {
    return; // already counted today
  }

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  if (user.lastStreakDate === yesterday) {
    user.currentStreak += 1;
  } else {
    user.currentStreak = 1; // streak broken or first ever run
  }

  user.longestStreak = Math.max(user.longestStreak, user.currentStreak);
  user.lastStreakDate = today;
}

// POST /api/code/run  { language, code, stdin }
router.post("/run", requireAuth, async (req, res) => {
  try {
    const { language, code, stdin } = req.body;
    if (!language || typeof code !== "string") {
      return res.status(400).json({ message: "language and code are required" });
    }

    if (isClientSideLanguage(language)) {
      // HTML / CSS / React are executed in the browser preview, not on the server.
      return res.json({
        output: "Rendered in the live preview panel.",
        status: "Rendered",
        success: true,
        streak: req.user.currentStreak,
      });
    }

    const result = await runCode({ language, code, stdin });

    // Save snippet history regardless of success/failure
    await Snippet.create({
      user: req.user._id,
      language,
      code,
      stdin: stdin || "",
      output: result.output,
      status: result.status,
      success: result.success,
    });

    let streakChanged = false;
    if (result.success) {
      const before = req.user.currentStreak;
      updateStreak(req.user);
      await req.user.save();
      streakChanged = before !== req.user.currentStreak;
    }

    res.json({
      output: result.output,
      status: result.status,
      success: result.success,
      streak: req.user.currentStreak,
      longestStreak: req.user.longestStreak,
      streakChanged,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Code execution failed", error: err.message });
  }
});

// GET /api/code/history - user's saved compiled snippets
router.get("/history", requireAuth, async (req, res) => {
  const snippets = await Snippet.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ snippets });
});

module.exports = router;
