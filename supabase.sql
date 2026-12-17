-- ============================================================================
-- Quiz Arena — Supabase Schema, RLS Policies & Python Basics Seed Data
-- Student: Kamila Badakeyeva
-- Run this entire script once in Supabase -> SQL Editor -> New Query.
-- ============================================================================

-- 1. Create tables
create table if not exists public.questions (
  id bigint generated always as identity primary key,
  question text not null,
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_index integer not null check (correct_index >= 0 and correct_index <= 3),
  explanation text default ''
);

create table if not exists public.scores (
  id bigint generated always as identity primary key,
  nickname text not null check (char_length(trim(nickname)) between 2 and 24),
  score integer not null,
  correct_count integer not null default 0 check (correct_count >= 0 and correct_count <= 8),
  created_at timestamptz not null default now()
);

-- Index for fast Top 10 leaderboard queries
create index if not exists scores_top_idx on public.scores (score desc, created_at asc);

-- 2. Enable Row Level Security (RLS)
alter table public.questions enable row level security;
alter table public.scores enable row level security;

-- 3. RLS Policies for public (anon) key
drop policy if exists "Allow anon read questions" on public.questions;
create policy "Allow anon read questions"
  on public.questions
  for select
  to anon
  using (true);

drop policy if exists "Allow anon read scores" on public.scores;
create policy "Allow anon read scores"
  on public.scores
  for select
  to anon
  using (true);

drop policy if exists "Allow anon insert scores" on public.scores;
create policy "Allow anon insert scores"
  on public.scores
  for insert
  to anon
  with check (char_length(trim(nickname)) between 2 and 24);

-- 4. Seed 12 Python basics questions (only if table is currently empty)
insert into public.questions (question, options, correct_index, explanation)
select v.question, v.options::jsonb, v.correct_index, v.explanation
from (
  values
    (
      'What is the output of: print(type([1, 2, 3]))?',
      '["<class ''tuple''>", "<class ''list''>", "<class ''set''>", "<class ''dict''>"]',
      1,
      'Square brackets [] create a Python list.'
    ),
    (
      'Which keyword is used to define a function in Python?',
      '["func", "function", "def", "define"]',
      2,
      'Functions in Python are declared using the def keyword.'
    ),
    (
      'What does 7 // 2 evaluate to in Python 3?',
      '["3.5", "3", "4", "1"]',
      1,
      'The // operator performs floor (integer) division, so 7 // 2 is 3.'
    ),
    (
      'Which data type in Python is immutable?',
      '["list", "dict", "set", "tuple"]',
      3,
      'Tuples cannot be modified after creation, unlike lists, dicts, and sets.'
    ),
    (
      'What is the output of: len("Python")?',
      '["5", "6", "7", "Error"]',
      1,
      '"Python" has 6 characters: P-y-t-h-o-n.'
    ),
    (
      'How do you write a single-line comment in Python?',
      '["// comment", "/* comment */", "# comment", "-- comment"]',
      2,
      'Python uses the # symbol for single-line comments.'
    ),
    (
      'What does "abc" * 2 return in Python?',
      '["\"abc2\"", "\"abcabc\"", "TypeError", "\"aabbcc\""]',
      1,
      'Multiplying a string by an integer repeats the string.'
    ),
    (
      'Which method adds an item to the end of a list?',
      '[".add()", ".push()", ".append()", ".insertEnd()"]',
      2,
      'list.append(item) adds a single element to the end of a list.'
    ),
    (
      'What is the output of: bool(0)?',
      '["True", "False", "0", "None"]',
      1,
      'Zero (0) is falsy in Python, so bool(0) evaluates to False.'
    ),
    (
      'What does list(range(3)) return in Python?',
      '["[1, 2, 3]", "[0, 1, 2]", "[0, 1, 2, 3]", "[3]"]',
      1,
      'range(3) starts at 0 and stops before 3, producing [0, 1, 2].'
    ),
    (
      'How do you access the last element of a non-empty list named nums?',
      '["nums[0]", "nums[-1]", "nums[last]", "nums.end()"]',
      1,
      'Negative index -1 accesses the last item in a Python sequence.'
    ),
    (
      'What is the result of: 2 ** 3 in Python?',
      '["6", "8", "9", "5"]',
      1,
      '** is the exponentiation operator: 2 to the power of 3 equals 8.'
    )
) as v(question, options, correct_index, explanation)
where not exists (select 1 from public.questions);

-- 5. Quick verification queries (optional)
-- select count(*) as question_count from public.questions;
-- select nickname, score, correct_count, created_at from public.scores order by score desc, created_at asc limit 10;
