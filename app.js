/**
 * app.js — UI controller & Supabase database integration for Quiz Arena
 * Student: Kamila Badakeyeva
 *
 * SECURITY NOTE:
 * Use ONLY the public Supabase anon key here.
 * NEVER put a service_role key or database password in client-side code.
 */
(function () {
  'use strict';

  // =========================================================================
  // 1. SUPABASE CONFIGURATION (Replace with your Project URL & anon key)
  //    Supabase Dashboard -> Project Settings -> API
  // =========================================================================
  const SUPABASE_URL = 'https://feprxmqtpnynuocdoqef.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZlcHJ4bXF0cG55bnVvY2RvcWVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0Nzg1NDksImV4cCI6MjExMzA1NDU0OX0.T97O8RvD0wDWCRdU2K80w3Ei7n2m7loQGBMZGvQrECM';

  const DEMO_SCORES_STORAGE_KEY = 'quiz_arena_demo_scores_v1';
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  const {
    QUESTION_TIME_SECONDS,
    QUESTIONS_PER_GAME,
    LEADERBOARD_LIMIT,
    HINT_COST,
    validateNickname,
    selectQuestions,
    formatTopScores,
    getStreakProgress,
    parseAnswerKey,
    QuizSession
  } = window.QuizLogic;

  // Built-in Python basics questions used ONLY when Supabase keys are not yet configured.
  const FALLBACK_PYTHON_QUESTIONS = [
    {
      id: 1,
      question: 'What is the output of: print(type([1, 2, 3]))?',
      options: ["<class 'tuple'>", "<class 'list'>", "<class 'set'>", "<class 'dict'>"],
      correct_index: 1,
      explanation: 'Square brackets [] create a Python list.'
    },
    {
      id: 2,
      question: 'Which keyword is used to define a function in Python?',
      options: ['func', 'function', 'def', 'define'],
      correct_index: 2,
      explanation: 'Functions in Python are declared using the def keyword.'
    },
    {
      id: 3,
      question: 'What does 7 // 2 evaluate to in Python 3?',
      options: ['3.5', '3', '4', '1'],
      correct_index: 1,
      explanation: 'The // operator performs floor (integer) division, so 7 // 2 is 3.'
    },
    {
      id: 4,
      question: 'Which data type in Python is immutable?',
      options: ['list', 'dict', 'set', 'tuple'],
      correct_index: 3,
      explanation: 'Tuples cannot be modified after creation, unlike lists, dicts, and sets.'
    },
    {
      id: 5,
      question: 'What is the output of: len("Python")?',
      options: ['5', '6', '7', 'Error'],
      correct_index: 1,
      explanation: '"Python" has 6 characters: P-y-t-h-o-n.'
    },
    {
      id: 6,
      question: 'How do you write a single-line comment in Python?',
      options: ['// comment', '/* comment */', '# comment', '-- comment'],
      correct_index: 2,
      explanation: 'Python uses the # symbol for single-line comments.'
    },
    {
      id: 7,
      question: 'What does "abc" * 2 return in Python?',
      options: ['"abc2"', '"abcabc"', 'TypeError', '"aabbcc"'],
      correct_index: 1,
      explanation: 'Multiplying a string by an integer repeats the string.'
    },
    {
      id: 8,
      question: 'Which method adds an item to the end of a list?',
      options: ['.add()', '.push()', '.append()', '.insertEnd()'],
      correct_index: 2,
      explanation: 'list.append(item) adds a single element to the end of a list.'
    },
    {
      id: 9,
      question: 'What is the output of: bool(0)?',
      options: ['True', 'False', '0', 'None'],
      correct_index: 1,
      explanation: 'Zero (0) is falsy in Python, so bool(0) evaluates to False.'
    },
    {
      id: 10,
      question: 'What does range(3) produce when converted to a list?',
      options: ['[1, 2, 3]', '[0, 1, 2]', '[0, 1, 2, 3]', '[3]'],
      correct_index: 1,
      explanation: 'range(3) starts at 0 and stops before 3: [0, 1, 2].'
    },
    {
      id: 11,
      question: 'How do you access the last element of a non-empty list nums?',
      options: ['nums[0]', 'nums[-1]', 'nums[last]', 'nums.end()'],
      correct_index: 1,
      explanation: 'Negative index -1 accesses the last item in a Python sequence.'
    },
    {
      id: 12,
      question: 'What is the result of: 2 ** 3 in Python?',
      options: ['6', '8', '9', '5'],
      correct_index: 1,
      explanation: '** is the exponentiation operator: 2 to the power of 3 equals 8.'
    }
  ];

  // =========================================================================
  // 2. SUPABASE CLIENT INITIALIZATION
  // =========================================================================
  const isSupabaseConfigured =
    typeof SUPABASE_URL === 'string' &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_SUPABASE_URL') &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY') &&
    Boolean(window.supabase && typeof window.supabase.createClient === 'function');

  const supabaseClient = isSupabaseConfigured
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  // =========================================================================
  // 3. DOM REFERENCES
  // =========================================================================
  const dom = {
    dbModeBadge: document.getElementById('db-mode-badge'),
    globalStatus: document.getElementById('global-status'),

    startView: document.getElementById('start-view'),
    startForm: document.getElementById('start-form'),
    nicknameInput: document.getElementById('nickname-input'),
    nicknameError: document.getElementById('nickname-error'),
    startBtn: document.getElementById('start-btn'),
    startLoading: document.getElementById('start-loading'),
    startEmpty: document.getElementById('start-empty'),
    startError: document.getElementById('start-error'),
    startErrorText: document.getElementById('start-error-text'),
    retryQuestionsBtn: document.getElementById('retry-questions-btn'),
    retryQuestionsEmptyBtn: document.getElementById('retry-questions-empty-btn'),

    quizView: document.getElementById('quiz-view'),
    hudNickname: document.getElementById('hud-nickname'),
    hudProgress: document.getElementById('hud-progress'),
    hudScore: document.getElementById('hud-score'),
    hudStreak: document.getElementById('hud-streak'),
    hudStreakNote: document.getElementById('hud-streak-note'),
    hudTimer: document.getElementById('hud-timer'),
    hudTimerBox: document.querySelector('.hud-timer'),
    timerBar: document.getElementById('timer-bar'),
    questionBadge: document.getElementById('question-badge'),
    hintBtn: document.getElementById('hint-btn'),
    questionText: document.getElementById('question-text'),
    optionsGrid: document.getElementById('options-grid'),
    answerFeedback: document.getElementById('answer-feedback'),
    nextBtn: document.getElementById('next-btn'),

    resultView: document.getElementById('result-view'),
    resultNickname: document.getElementById('result-nickname'),
    resultScore: document.getElementById('result-score'),
    resultCorrect: document.getElementById('result-correct'),
    resultAccuracy: document.getElementById('result-accuracy'),
    resultStreak: document.getElementById('result-streak'),
    resultHints: document.getElementById('result-hints'),
    saveStatus: document.getElementById('save-status'),
    retrySaveBtn: document.getElementById('retry-save-btn'),
    playAgainBtn: document.getElementById('play-again-btn'),
    changePlayerBtn: document.getElementById('change-player-btn'),

    refreshLbBtn: document.getElementById('refresh-lb-btn'),
    lbLoading: document.getElementById('lb-loading'),
    lbError: document.getElementById('lb-error'),
    lbErrorText: document.getElementById('lb-error-text'),
    lbRetryBtn: document.getElementById('lb-retry-btn'),
    lbEmpty: document.getElementById('lb-empty'),
    lbTableWrap: document.getElementById('lb-table-wrap'),
    lbBody: document.getElementById('lb-body')
  };

  // =========================================================================
  // 4. APPLICATION STATE
  // =========================================================================
  let session = null;
  let timerId = null;
  let secondsLeft = QUESTION_TIME_SECONDS;
  let lastSavedNickname = null;
  let lastCompletedSummary = null;

  // =========================================================================
  // 5. DATA ACCESS LAYER (Supabase Live vs Local Demo Fallback)
  // =========================================================================
  function readDemoScores() {
    try {
      const raw = localStorage.getItem(DEMO_SCORES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function writeDemoScores(scores) {
    try {
      localStorage.setItem(DEMO_SCORES_STORAGE_KEY, JSON.stringify(scores));
    } catch (_err) {
      // Ignore storage quota errors in demo mode
    }
  }

  async function fetchQuestionsFromDb() {
    if (!isSupabaseConfigured) {
      return FALLBACK_PYTHON_QUESTIONS.slice();
    }

    const { data, error } = await supabaseClient
      .from('questions')
      .select('id, question, options, correct_index, explanation');

    if (error) {
      throw new Error(error.message || 'Database error while loading questions.');
    }

    return Array.isArray(data) ? data : [];
  }

  async function fetchScoresFromDb() {
    if (!isSupabaseConfigured) {
      return formatTopScores(readDemoScores(), LEADERBOARD_LIMIT);
    }

    const { data, error } = await supabaseClient
      .from('scores')
      .select('id, nickname, score, correct_count, created_at')
      .order('score', { ascending: false })
      .order('created_at', { ascending: true })
      .limit(LEADERBOARD_LIMIT);

    if (error) {
      throw new Error(error.message || 'Database error while loading leaderboard.');
    }

    return formatTopScores(data || [], LEADERBOARD_LIMIT);
  }

  async function insertScoreToDb(summary) {
    const payload = {
      nickname: summary.nickname,
      score: summary.score,
      correct_count: summary.correctCount
    };

    if (!isSupabaseConfigured) {
      const existing = readDemoScores();
      existing.push({
        ...payload,
        created_at: new Date().toISOString()
      });
      writeDemoScores(existing);
      return;
    }

    const { error } = await supabaseClient.from('scores').insert([payload]);
    if (error) {
      throw new Error(error.message || 'Database error while saving score.');
    }
  }

  // =========================================================================
  // 6. UI HELPERS
  // =========================================================================
  function showView(viewName) {
    dom.startView.classList.toggle('hidden', viewName !== 'start');
    dom.quizView.classList.toggle('hidden', viewName !== 'quiz');
    dom.resultView.classList.toggle('hidden', viewName !== 'result');
  }

  function setStartState(state, errorMessage) {
    dom.startLoading.classList.toggle('hidden', state !== 'loading');
    dom.startEmpty.classList.toggle('hidden', state !== 'empty');
    dom.startError.classList.toggle('hidden', state !== 'error');
    dom.startBtn.disabled = state === 'loading';

    if (state === 'error' && errorMessage) {
      dom.startErrorText.textContent = errorMessage;
    }
  }

  function setLeaderboardState(state, errorMessage) {
    dom.lbLoading.classList.toggle('hidden', state !== 'loading');
    dom.lbError.classList.toggle('hidden', state !== 'error');
    dom.lbEmpty.classList.toggle('hidden', state !== 'empty');
    dom.lbTableWrap.classList.toggle('hidden', state !== 'data');

    if (state === 'error' && errorMessage) {
      dom.lbErrorText.textContent = errorMessage;
    }
  }

  function showStatusBanner(element, variant, text) {
    element.className = 'status-banner status-' + variant;
    element.textContent = text;
    element.classList.remove('hidden');
  }

  function hideStatusBanner(element) {
    element.classList.add('hidden');
    element.textContent = '';
  }

  function renderConnectionMode() {
    if (isSupabaseConfigured) {
      dom.dbModeBadge.className = 'pill pill-accent';
      dom.dbModeBadge.textContent = 'Supabase Live';
      hideStatusBanner(dom.globalStatus);
    } else {
      dom.dbModeBadge.className = 'pill pill-warn';
      dom.dbModeBadge.textContent = 'Local Demo Mode';
      showStatusBanner(
        dom.globalStatus,
        'info',
        'Demo Mode active: paste your Supabase URL and anon key at the top of app.js (and run supabase.sql) to connect live database tables.'
      );
    }
  }

  // =========================================================================
  // 7. LEADERBOARD RENDERING
  // =========================================================================
  async function loadLeaderboard() {
    setLeaderboardState('loading');
    dom.refreshLbBtn.disabled = true;

    try {
      const topScores = await fetchScoresFromDb();
      if (topScores.length === 0) {
        setLeaderboardState('empty');
        return;
      }

      dom.lbBody.innerHTML = '';
      topScores.forEach(function (entry) {
        const tr = document.createElement('tr');
        if (entry.rank === 1) {
          tr.classList.add('lb-row-top1');
        }
        if (lastSavedNickname && entry.nickname === lastSavedNickname) {
          tr.classList.add('lb-row-current');
        }

        const tdRank = document.createElement('td');
        tdRank.className = 'lb-rank';
        tdRank.textContent = '#' + entry.rank;

        const tdName = document.createElement('td');
        tdName.className = 'lb-player';
        tdName.textContent = entry.nickname;
        tdName.title = entry.nickname;

        const tdScore = document.createElement('td');
        tdScore.className = 'num';
        tdScore.textContent = entry.score + ' pts';

        tr.appendChild(tdRank);
        tr.appendChild(tdName);
        tr.appendChild(tdScore);
        dom.lbBody.appendChild(tr);
      });

      setLeaderboardState('data');
    } catch (err) {
      setLeaderboardState(
        'error',
        'Could not load leaderboard: ' + (err && err.message ? err.message : 'Unknown error')
      );
    } finally {
      dom.refreshLbBtn.disabled = false;
    }
  }

  // =========================================================================
  // 8. TIMER & QUIZ FLOW
  // =========================================================================
  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updateTimerDisplay() {
    dom.hudTimer.textContent = secondsLeft + 's';
    const pct = Math.max(0, (secondsLeft / QUESTION_TIME_SECONDS) * 100);
    dom.timerBar.style.width = pct + '%';

    const isLow = secondsLeft <= 5;
    dom.hudTimerBox.classList.toggle('timer-low', isLow);
    dom.timerBar.classList.toggle('timer-low', isLow);
  }

  function startQuestionTimer() {
    stopTimer();
    secondsLeft = QUESTION_TIME_SECONDS;
    updateTimerDisplay();

    timerId = setInterval(function () {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        secondsLeft = 0;
        updateTimerDisplay();
        stopTimer();
        onQuestionTimeout();
      } else {
        updateTimerDisplay();
      }
    }, 1000);
  }

  function updateHud() {
    if (!session) return;
    const progress = session.getProgress();
    dom.hudNickname.textContent = session.nickname;
    dom.hudProgress.textContent = progress.current + ' / ' + progress.total;
    dom.hudScore.textContent = String(session.score);
    dom.hudStreak.textContent = session.streak + ' 🔥';
    if (dom.hudStreakNote) {
      const sp = getStreakProgress(session.streak);
      dom.hudStreakNote.textContent = sp.justEarnedBonus
        ? '+5 bonus earned!'
        : sp.remainingForBonus + ' left for +5';
    }
    dom.questionBadge.textContent = 'Question ' + progress.current + ' of ' + progress.total;
  }

  function renderCurrentQuestion() {
    const q = session.getCurrentQuestion();
    if (!q) {
      finishQuiz();
      return;
    }

    updateHud();
    dom.questionText.textContent = q.question;
    hideStatusBanner(dom.answerFeedback);
    dom.nextBtn.classList.add('hidden');

    // Reset special-rule Hint button for this question
    dom.hintBtn.disabled = session.hintUsedForCurrent;
    dom.hintBtn.textContent = session.hintUsedForCurrent
      ? 'Hint Used (-' + HINT_COST + ' pts)'
      : 'Hint: Remove 2 Wrong (-' + HINT_COST + ' pts)';

    // Render 4 options
    dom.optionsGrid.innerHTML = '';
    q.options.forEach(function (optText, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.dataset.index = String(idx);

      const keySpan = document.createElement('span');
      keySpan.className = 'option-key';
      keySpan.textContent = OPTION_LETTERS[idx];

      const labelSpan = document.createElement('span');
      labelSpan.className = 'option-label';
      labelSpan.textContent = optText;

      btn.appendChild(keySpan);
      btn.appendChild(labelSpan);

      btn.addEventListener('click', function () {
        onOptionSelected(idx);
      });

      dom.optionsGrid.appendChild(btn);
    });

    startQuestionTimer();
  }

  function onUseHint() {
    if (!session || session.answeredCurrent) return;

    const result = session.useHint();
    if (!result.allowed) {
      showStatusBanner(dom.answerFeedback, 'warn', result.reason);
      return;
    }

    // Update score immediately and lock Hint button for this question
    updateHud();
    dom.hintBtn.disabled = true;
    dom.hintBtn.textContent = 'Hint Used (-' + HINT_COST + ' pts)';

    const optionButtons = dom.optionsGrid.querySelectorAll('.option-btn');
    result.eliminatedIndices.forEach(function (idx) {
      const btn = optionButtons[idx];
      if (btn) {
        btn.disabled = true;
        btn.classList.add('option-eliminated');
        const tag = document.createElement('span');
        tag.className = 'option-tag';
        tag.textContent = 'REMOVED';
        btn.appendChild(tag);
      }
    });

    showStatusBanner(
      dom.answerFeedback,
      'info',
      'Hint applied (-' + HINT_COST + ' pts): 2 wrong options removed. Choose from the remaining 2!'
    );
  }

  function lockOptionsAndHighlight(outcome) {
    const optionButtons = dom.optionsGrid.querySelectorAll('.option-btn');
    optionButtons.forEach(function (btn, idx) {
      btn.disabled = true;
      if (idx === outcome.correctIndex) {
        btn.classList.add('option-correct');
      } else if (outcome.selectedIndex === idx && !outcome.isCorrect) {
        btn.classList.add('option-wrong');
      }
    });
    dom.hintBtn.disabled = true;

    const isLast = session.currentIndex + 1 >= session.questions.length;
    dom.nextBtn.textContent = isLast ? 'Finish & Save Score →' : 'Next Question →';
    dom.nextBtn.classList.remove('hidden');
  }

  function onOptionSelected(selectedIndex) {
    if (!session || session.answeredCurrent) return;
    stopTimer();

    const outcome = session.submitAnswer(selectedIndex);
    if (!outcome || outcome.blocked) {
      return;
    }

    updateHud();
    lockOptionsAndHighlight(outcome);

    const extra = outcome.explanation ? ' ' + outcome.explanation : '';
    if (outcome.isCorrect) {
      const bonusMsg =
        outcome.bonusEarned > 0
          ? ' (+10 + ' + outcome.bonusEarned + ' streak bonus!)'
          : '';
      showStatusBanner(
        dom.answerFeedback,
        'success',
        'Correct! +' + outcome.pointsEarned + ' pts' + bonusMsg + '.' + extra
      );
    } else {
      showStatusBanner(
        dom.answerFeedback,
        'error',
        'Wrong answer. Streak reset to 0.' + extra
      );
    }
  }

  function onQuestionTimeout() {
    if (!session || session.answeredCurrent) return;

    const outcome = session.handleTimeout();
    updateHud();
    lockOptionsAndHighlight(outcome);

    const extra = outcome.explanation ? ' ' + outcome.explanation : '';
    showStatusBanner(
      dom.answerFeedback,
      'error',
      'Time is up (20s expired)! 0 pts awarded and streak reset to 0.' + extra
    );
  }

  function onNextQuestion() {
    if (!session) return;
    const isFinished = session.advance();
    if (isFinished) {
      finishQuiz();
    } else {
      renderCurrentQuestion();
    }
  }

  async function finishQuiz() {
    stopTimer();
    const summary = session.getSummary();
    lastCompletedSummary = summary;
    lastSavedNickname = summary.nickname;

    dom.resultNickname.textContent = summary.nickname;
    dom.resultScore.textContent = String(summary.score);
    dom.resultCorrect.textContent = summary.correctCount + ' / ' + summary.totalQuestions;
    dom.resultAccuracy.textContent = summary.accuracyPercent + '%';
    dom.resultStreak.textContent = String(summary.maxStreak);
    dom.resultHints.textContent = String(summary.hintsUsedCount);

    showView('result');
    await saveFinalScore(summary);
  }

  async function saveFinalScore(summary) {
    dom.retrySaveBtn.classList.add('hidden');
    showStatusBanner(dom.saveStatus, 'info', 'Saving your score to the leaderboard...');

    try {
      await insertScoreToDb(summary);
      showStatusBanner(
        dom.saveStatus,
        'success',
        isSupabaseConfigured
          ? 'Success! Your score was saved to the Supabase Top 10 leaderboard.'
          : 'Success! Your score was saved to the local demo leaderboard.'
      );
      await loadLeaderboard();
    } catch (err) {
      showStatusBanner(
        dom.saveStatus,
        'error',
        'Could not save score: ' + (err && err.message ? err.message : 'Unknown error')
      );
      dom.retrySaveBtn.classList.remove('hidden');
    }
  }

  // =========================================================================
  // 9. START GAME HANDLER
  // =========================================================================
  async function startGameWithNickname(rawNickname) {
    const check = validateNickname(rawNickname);
    if (!check.valid) {
      dom.nicknameError.textContent = check.error;
      dom.nicknameError.classList.remove('hidden');
      dom.nicknameInput.focus();
      return;
    }

    dom.nicknameError.classList.add('hidden');
    setStartState('loading');

    try {
      const allQuestions = await fetchQuestionsFromDb();
      const picked = selectQuestions(allQuestions, QUESTIONS_PER_GAME);

      if (picked.length === 0) {
        setStartState('empty');
        return;
      }

      setStartState('idle');
      session = new QuizSession(check.nickname, picked);
      showView('quiz');
      renderCurrentQuestion();
    } catch (err) {
      setStartState(
        'error',
        'Could not load questions: ' + (err && err.message ? err.message : 'Unknown error')
      );
    }
  }

  // =========================================================================
  // 10. EVENT LISTENERS & BOOTSTRAP
  // =========================================================================
  dom.startForm.addEventListener('submit', function (event) {
    event.preventDefault();
    startGameWithNickname(dom.nicknameInput.value);
  });

  dom.nicknameInput.addEventListener('input', function () {
    if (!dom.nicknameError.classList.contains('hidden')) {
      dom.nicknameError.classList.add('hidden');
    }
  });

  dom.retryQuestionsBtn.addEventListener('click', function () {
    startGameWithNickname(dom.nicknameInput.value);
  });

  dom.retryQuestionsEmptyBtn.addEventListener('click', function () {
    startGameWithNickname(dom.nicknameInput.value);
  });

  dom.hintBtn.addEventListener('click', onUseHint);
  dom.nextBtn.addEventListener('click', onNextQuestion);

  dom.retrySaveBtn.addEventListener('click', function () {
    if (lastCompletedSummary) {
      saveFinalScore(lastCompletedSummary);
    }
  });

  dom.playAgainBtn.addEventListener('click', function () {
    const currentName = lastCompletedSummary ? lastCompletedSummary.nickname : dom.nicknameInput.value;
    dom.nicknameInput.value = currentName;
    showView('start');
    startGameWithNickname(currentName);
  });

  dom.changePlayerBtn.addEventListener('click', function () {
    stopTimer();
    showView('start');
    dom.nicknameInput.focus();
  });

  dom.refreshLbBtn.addEventListener('click', loadLeaderboard);
  dom.lbRetryBtn.addEventListener('click', loadLeaderboard);

  // Keyboard shortcuts during active quiz (A-D / 1-4 answer, H hint, Enter next)
  document.addEventListener('keydown', function (event) {
    if (!session || dom.quizView.classList.contains('hidden')) {
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const key = event.key;
    if (!session.answeredCurrent) {
      if (key === 'h' || key === 'H') {
        if (!dom.hintBtn.disabled) {
          event.preventDefault();
          onUseHint();
        }
        return;
      }
      const optionIdx = parseAnswerKey(key);
      if (optionIdx !== null && !session.eliminatedIndices.includes(optionIdx)) {
        event.preventDefault();
        onOptionSelected(optionIdx);
      }
    } else if (key === 'Enter' && !dom.nextBtn.classList.contains('hidden')) {
      event.preventDefault();
      onNextQuestion();
    }
  });

  // Boot app
  renderConnectionMode();
  showView('start');
  loadLeaderboard();
})();
