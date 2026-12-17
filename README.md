# Quiz Arena — Python Basics

Final Exam Part 2 web application built by **Kamila Badakeyeva**.

## Live Links
- **Live App:** https://kamikaze-b.github.io/final-exam-Badakeeva/
- **Self-Tests:** https://kamikaze-b.github.io/final-exam-Badakeeva/tests.html

## Project Card
| Field | Value |
| --- | --- |
| **Student** | Kamila Badakeyeva |
| **Project** | 1. Quiz Arena |
| **Theme** | Cyber Neon (dark, green accent) |
| **Data topic** | 1. Python basics |
| **Special rule** | 1. Hint removes 2 wrong options, costs 3 points (once per question) |

## Concept Map (Idea -> Where in Code)
| Idea / Requirement | File | Symbol / Section |
| --- | --- | --- |
| Scoring (`+10` right, `+5` every 3 in a row, reset streak on wrong/timeout) | `logic.js` | `calculateAnswerResult()`, `getStreakProgress()`, `QuizSession.submitAnswer()` |
| Keyboard shortcuts (`A`–`D` / `1`–`4`, `H` hint, `Enter` next) | `logic.js` & `app.js` | `parseAnswerKey()`, `keydown` listener |
| Special rule: Hint removes 2 wrong options, costs `-3` pts, once per question | `logic.js` & `app.js` | `applyHint()`, `QuizSession.useHint()`, `onUseHint()` |
| 8 questions selected from DB, 4 options normalized | `logic.js` & `app.js` | `normalizeQuestion()`, `selectQuestions()`, `fetchQuestionsFromDb()` |
| 20-second countdown timer per question | `app.js` & `logic.js` | `startQuestionTimer()`, `onQuestionTimeout()`, `QuizSession.handleTimeout()` |
| Top 10 leaderboard sorting and nickname validation | `logic.js` & `app.js` | `formatTopScores()`, `validateNickname()`, `loadLeaderboard()` |
| Database tables (`questions`, `scores`) & RLS `anon` policies | `supabase.sql` | `create table`, `enable row level security`, `create policy` |
| Supabase connection (public `anon` key only, no `service_role`) | `app.js` | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `supabaseClient` |
| Loading, Empty, Error, and Success UI states | `index.html` & `app.js` | `#start-loading`, `#start-empty`, `#start-error`, `#lb-*`, `#save-status` |
| Cyber Neon responsive theme (375px mobile & laptop) | `style.css` | `:root` palette, `.main-layout`, `@media (max-width: 920px / 560px)` |
| 8 Automated self-tests for pure game rules | `tests.html` | `tests` array & `runAllTests()` |

## Setup & Deployment

### 1. Connect Supabase
1. Sign in to [supabase.com](https://supabase.com) with GitHub and create a **New Project**.
2. Open **SQL Editor -> New Query**, paste the contents of `supabase.sql`, and click **Run**.
   - This creates `questions` and `scores`, turns on RLS, adds `anon` policies (`SELECT` on `questions`, `SELECT` + `INSERT` on `scores`), and seeds 12 Python basics questions.
3. Open **Project Settings -> API** and copy:
   - **Project URL**
   - **`anon` public key** *(never copy `service_role`!)*
4. Open `app.js` and paste them into `SUPABASE_URL` and `SUPABASE_ANON_KEY` at lines 15–16.

### 2. Deploy on GitHub Pages
1. Push your repository `final-exam-badakeyeva` (Public) to GitHub with at least 8 commits.
2. In GitHub, open **Settings -> Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose branch `main` and folder `/ (root)`, and click **Save**.
4. Wait 1–2 minutes, open the live link in a private/incognito window, and verify gameplay + leaderboard + `tests.html`.

## AI Log
### 3 Prompts Used
1. *"Build Quiz Arena (Python basics) with Cyber Neon dark/green theme, 8 questions, 20s timer, +10 points (+5 every 3 in a row), and special rule: Hint removes 2 wrong options and costs 3 points once per question."*
2. *"Separate all pure game rules into `logic.js` with no DOM code and write at least 5 automated self-tests in `tests.html` covering streak bonuses, timeouts, hint elimination, and Top 10 sorting."*
3. *"Generate a Supabase SQL script with `questions` and `scores` tables, Row Level Security enabled, `anon` SELECT/INSERT policies, and 12 Python basics questions."*

### 1 Mistake of the AI (and How It Was Fixed)
- **Mistake:** Initially considered blocking the Hint button whenever the player's score was below 3 points (e.g., on Question 1 at 0 points) or clamping the score to 0.
- **Why it was a problem:** Blocking Hint on Question 1 prevents using the special rule on the first question, while clamping to 0 would make the hint free instead of costing 3 points.
- **Fix:** Updated `applyHint()` in `logic.js` to always allow one hint per question and subtract `HINT_COST` (3 points) accurately (`0 -> -3`, then `+10 = 7` if answered right), and added Test 5 in `tests.html` to verify this exact behavior.
