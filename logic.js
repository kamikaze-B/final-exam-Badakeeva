/**
 * logic.js — Pure game rules for Quiz Arena (Python Basics)
 * Student: Kamila Badakeyeva
 *
 * Rules implemented here (no DOM or browser page code):
 * - 8 questions per game, 4 options per question, 20 seconds per question
 * - +10 points per correct answer
 * - +5 bonus points after every 3 correct answers in a row
 * - Special rule: Hint removes 2 wrong options, costs 3 points (once per question)
 * - Top 10 leaderboard ranking
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.QuizLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const POINTS_PER_CORRECT = 10;
  const STREAK_BONUS_INTERVAL = 3;
  const STREAK_BONUS_POINTS = 5;
  const HINT_COST = 3;
  const QUESTION_TIME_SECONDS = 20;
  const QUESTIONS_PER_GAME = 8;
  const LEADERBOARD_LIMIT = 10;

  /**
   * Validate player nickname.
   * Must be 2 to 24 characters after trimming.
   */
  function validateNickname(rawNickname) {
    const nickname = typeof rawNickname === 'string' ? rawNickname.trim() : '';
    if (!nickname) {
      return {
        valid: false,
        nickname: '',
        error: 'Please enter a nickname to start the quiz.'
      };
    }
    if (nickname.length < 2) {
      return {
        valid: false,
        nickname,
        error: 'Nickname must be at least 2 characters long.'
      };
    }
    if (nickname.length > 24) {
      return {
        valid: false,
        nickname,
        error: 'Nickname must be 24 characters or fewer.'
      };
    }
    return { valid: true, nickname, error: null };
  }

  /**
   * Return a new shuffled copy of an array (Fisher-Yates).
   */
  function shuffleArray(items, rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    const copy = Array.isArray(items) ? items.slice() : [];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(randomFn() * (i + 1));
      const temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  /**
   * Normalize a question object from Supabase or local fallback data.
   * Supports either `options: [a, b, c, d]` or `option_a`..`option_d`.
   */
  function normalizeQuestion(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }

    let options = Array.isArray(raw.options) ? raw.options.slice() : null;
    if (!options && raw.option_a !== undefined) {
      options = [raw.option_a, raw.option_b, raw.option_c, raw.option_d];
    }

    if (!options || options.length !== 4) {
      return null;
    }

    const correctIndex = Number(raw.correct_index);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      return null;
    }

    const promptText = typeof raw.question === 'string' ? raw.question.trim() : '';
    if (!promptText) {
      return null;
    }

    return {
      id: raw.id ?? null,
      question: promptText,
      options: options.map((opt) => String(opt)),
      correct_index: correctIndex,
      explanation: typeof raw.explanation === 'string' ? raw.explanation : ''
    };
  }

  /**
   * Select up to `count` valid 4-option questions (default 8).
   */
  function selectQuestions(allQuestions, count, rng) {
    const limit = typeof count === 'number' && count > 0 ? count : QUESTIONS_PER_GAME;
    const valid = (Array.isArray(allQuestions) ? allQuestions : [])
      .map(normalizeQuestion)
      .filter(Boolean);
    return shuffleArray(valid, rng).slice(0, limit);
  }

  /**
   * Compute next score and streak state after answering or timing out.
   * - Correct: +10 points, +5 bonus on every 3rd right answer in a row.
   * - Wrong / Timeout: 0 points, streak resets to 0.
   */
  function calculateAnswerResult(state, isCorrect) {
    const currentScore = Number(state.score) || 0;
    const currentStreak = Number(state.streak) || 0;
    const currentMaxStreak = Number(state.maxStreak) || 0;
    const currentCorrectCount = Number(state.correctCount) || 0;

    if (!isCorrect) {
      return {
        isCorrect: false,
        pointsEarned: 0,
        bonusEarned: 0,
        score: currentScore,
        streak: 0,
        maxStreak: currentMaxStreak,
        correctCount: currentCorrectCount
      };
    }

    const nextStreak = currentStreak + 1;
    const bonusEarned =
      nextStreak % STREAK_BONUS_INTERVAL === 0 ? STREAK_BONUS_POINTS : 0;
    const pointsEarned = POINTS_PER_CORRECT + bonusEarned;

    return {
      isCorrect: true,
      pointsEarned,
      bonusEarned,
      score: currentScore + pointsEarned,
      streak: nextStreak,
      maxStreak: Math.max(currentMaxStreak, nextStreak),
      correctCount: currentCorrectCount + 1
    };
  }

  /**
   * Special Rule (Kamila Badakeyeva):
   * Hint removes 2 wrong options and costs 3 points (usable once per question).
   */
  function applyHint(question, currentScore, hintAlreadyUsed, rng) {
    if (hintAlreadyUsed) {
      return {
        allowed: false,
        reason: 'Hint can only be used once per question.',
        cost: 0,
        newScore: currentScore,
        eliminatedIndices: []
      };
    }

    const normalized = normalizeQuestion(question);
    if (!normalized) {
      return {
        allowed: false,
        reason: 'Invalid question for hint.',
        cost: 0,
        newScore: currentScore,
        eliminatedIndices: []
      };
    }

    const wrongIndices = [0, 1, 2, 3].filter((idx) => idx !== normalized.correct_index);
    const eliminatedIndices = shuffleArray(wrongIndices, rng)
      .slice(0, 2)
      .sort((a, b) => a - b);

    return {
      allowed: true,
      reason: null,
      cost: HINT_COST,
      newScore: (Number(currentScore) || 0) - HINT_COST,
      eliminatedIndices
    };
  }

  /**
   * Sort leaderboard scores descending and keep top 10.
   * Tie-breaker: higher correct_count first, then earlier created_at timestamp.
   */
  function formatTopScores(scores, limit) {
    const maxItems = typeof limit === 'number' && limit > 0 ? limit : LEADERBOARD_LIMIT;
    const list = Array.isArray(scores) ? scores.slice() : [];

    return list
      .filter((entry) => entry && typeof entry.nickname === 'string' && Number.isFinite(Number(entry.score)))
      .sort((a, b) => {
        const scoreDiff = Number(b.score) - Number(a.score);
        if (scoreDiff !== 0) {
          return scoreDiff;
        }
        const correctDiff = (Number(b.correct_count) || 0) - (Number(a.correct_count) || 0);
        if (correctDiff !== 0) {
          return correctDiff;
        }
        const timeA = a.created_at ? Date.parse(a.created_at) : 0;
        const timeB = b.created_at ? Date.parse(b.created_at) : 0;
        return (Number.isFinite(timeA) ? timeA : 0) - (Number.isFinite(timeB) ? timeB : 0);
      })
      .slice(0, maxItems)
      .map((entry, idx) => ({
        rank: idx + 1,
        nickname: entry.nickname.trim(),
        score: Number(entry.score),
        correct_count: Number.isFinite(Number(entry.correct_count)) ? Number(entry.correct_count) : null,
        created_at: entry.created_at || null
      }));
  }

  /**
   * Describe how close the player is to the next +5 streak bonus.
   */
  function getStreakProgress(streak) {
    const current = Math.max(0, Number(streak) || 0);
    const remainder = current % STREAK_BONUS_INTERVAL;
    const remaining = STREAK_BONUS_INTERVAL - remainder;
    return {
      streak: current,
      remainingForBonus: remaining,
      justEarnedBonus: current > 0 && remainder === 0
    };
  }

  /**
   * Map keyboard input ('a'-'d' or '1'-'4') to option index 0..3, or null.
   */
  function parseAnswerKey(key) {
    if (typeof key !== 'string') {
      return null;
    }
    const normalized = key.trim().toLowerCase();
    const map = {
      '1': 0, a: 0,
      '2': 1, b: 1,
      '3': 2, c: 2,
      '4': 3, d: 3
    };
    return Object.prototype.hasOwnProperty.call(map, normalized) ? map[normalized] : null;
  }

  /**
   * Stateful QuizSession controller (still 100% pure, no DOM code).
   */
  class QuizSession {
    constructor(nickname, questions, rng) {
      const check = validateNickname(nickname);
      if (!check.valid) {
        throw new Error(check.error);
      }
      const normalized = (Array.isArray(questions) ? questions : [])
        .map(normalizeQuestion)
        .filter(Boolean);
      if (normalized.length === 0) {
        throw new Error('At least one valid question is required to start a quiz.');
      }

      this.nickname = check.nickname;
      this.questions = normalized.slice(0, QUESTIONS_PER_GAME);
      this.rng = typeof rng === 'function' ? rng : Math.random;
      this.currentIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.correctCount = 0;
      this.hintsUsedCount = 0;
      this.hintUsedForCurrent = false;
      this.eliminatedIndices = [];
      this.answeredCurrent = false;
      this.lastOutcome = null;
      this.finished = false;
    }

    getCurrentQuestion() {
      if (this.finished || this.currentIndex >= this.questions.length) {
        return null;
      }
      return this.questions[this.currentIndex];
    }

    getProgress() {
      const total = this.questions.length;
      const current = Math.min(this.currentIndex + 1, total);
      const answeredCount = this.finished
        ? total
        : this.currentIndex + (this.answeredCurrent ? 1 : 0);
      return {
        current,
        total,
        percent: total > 0 ? Math.round((answeredCount / total) * 100) : 0
      };
    }

    useHint() {
      if (this.finished || this.answeredCurrent) {
        return {
          allowed: false,
          reason: 'Hint is unavailable after answering.',
          cost: 0,
          newScore: this.score,
          eliminatedIndices: this.eliminatedIndices.slice()
        };
      }

      const question = this.getCurrentQuestion();
      const result = applyHint(question, this.score, this.hintUsedForCurrent, this.rng);
      if (result.allowed) {
        this.score = result.newScore;
        this.hintUsedForCurrent = true;
        this.eliminatedIndices = result.eliminatedIndices.slice();
        this.hintsUsedCount += 1;
      }
      return result;
    }

    submitAnswer(selectedIndex) {
      if (this.finished || this.answeredCurrent) {
        return this.lastOutcome;
      }

      const question = this.getCurrentQuestion();
      if (this.eliminatedIndices.includes(selectedIndex)) {
        return {
          blocked: true,
          reason: 'Cannot select an option removed by a hint.'
        };
      }

      const isCorrect = selectedIndex === question.correct_index;
      const next = calculateAnswerResult(this, isCorrect);

      this.score = next.score;
      this.streak = next.streak;
      this.maxStreak = next.maxStreak;
      this.correctCount = next.correctCount;
      this.answeredCurrent = true;
      this.lastOutcome = {
        ...next,
        timedOut: false,
        selectedIndex,
        correctIndex: question.correct_index,
        explanation: question.explanation
      };

      return this.lastOutcome;
    }

    handleTimeout() {
      if (this.finished || this.answeredCurrent) {
        return this.lastOutcome;
      }

      const question = this.getCurrentQuestion();
      const next = calculateAnswerResult(this, false);

      this.score = next.score;
      this.streak = next.streak;
      this.maxStreak = next.maxStreak;
      this.correctCount = next.correctCount;
      this.answeredCurrent = true;
      this.lastOutcome = {
        ...next,
        timedOut: true,
        selectedIndex: null,
        correctIndex: question.correct_index,
        explanation: question.explanation
      };

      return this.lastOutcome;
    }

    advance() {
      if (this.finished) {
        return true;
      }

      if (this.currentIndex + 1 >= this.questions.length) {
        this.finished = true;
        return true;
      }

      this.currentIndex += 1;
      this.hintUsedForCurrent = false;
      this.eliminatedIndices = [];
      this.answeredCurrent = false;
      this.lastOutcome = null;
      return false;
    }

    getSummary() {
      const total = this.questions.length;
      return {
        nickname: this.nickname,
        score: this.score,
        correctCount: this.correctCount,
        totalQuestions: total,
        maxStreak: this.maxStreak,
        hintsUsedCount: this.hintsUsedCount,
        accuracyPercent: total > 0 ? Math.round((this.correctCount / total) * 100) : 0
      };
    }
  }

  return {
    POINTS_PER_CORRECT,
    STREAK_BONUS_INTERVAL,
    STREAK_BONUS_POINTS,
    HINT_COST,
    QUESTION_TIME_SECONDS,
    QUESTIONS_PER_GAME,
    LEADERBOARD_LIMIT,
    validateNickname,
    shuffleArray,
    normalizeQuestion,
    selectQuestions,
    calculateAnswerResult,
    applyHint,
    formatTopScores,
    getStreakProgress,
    parseAnswerKey,
    QuizSession
  };
});
