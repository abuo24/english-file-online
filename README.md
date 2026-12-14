# One2One English (React)

A personal 1-to-1 English course website, built like a student lesson app: a lesson map, lessons split into rounds, coins, marks, word review and a 1-to-1 lesson planner.
The course follows the grammar syllabus of **English File 4th edition** (Beginner → Advanced).

Built with **React + Vite + React Router**.

## Run it

Needs [Node.js](https://nodejs.org) (LTS).

```powershell
npm install
```

```powershell
npm run dev
```

Then open http://localhost:5173.

Build a static version for hosting (Netlify, Vercel, GitHub Pages…):

```powershell
npm run build
```

The site is written to `dist/`. Check it with `npm run preview`.

## Project layout

```
src/
  main.jsx, App.jsx        entry + routes (HashRouter)
  styles.css               all styles (light and dark)
  lib/
    course.js              levels, rounds, quiz/vocab parsing, grades
    store.jsx              app state (React context) saved to localStorage
    dates.js, speech.js    date helpers, text-to-speech
  components/              Layout (sidebar/bottom nav), shared UI
    units.js               File/Practical/Revision/Checkup units, lessons A–C, round types, quiz builders
  pages/                   Home, Levels, LevelMap, Unit, Lesson, Words, Marks, Sessions, Profile
  rounds/                  Grammar, Vocab (+ phrases), Quiz, Listening, Speaking (+ role-play), Writing, Dialogue
  data/                    one file per level (beginner.js … advanced.js) + practical.js
```

## Course structure

Each level is a path of units in the English File book order:

```
File 1 → Practical English 1 → File 2 → Revise & Check 1&2 → File 3 → Practical English 2 → File 4 → Revise & Check 3&4 … → Level checkup
```

Each File has its lessons (1A, 1B, 1C…), and **every lesson has its own grammar point**, following the English File 4th edition syllabus:

| Level | Files | Lessons per File | Lessons |
|---|---|---|---|
| Beginner | 12 | A, B | 24 |
| Elementary | 12 | A, B, C | 36 |
| Pre-intermediate | 12 | A, B, C | 36 |
| Intermediate | 10 | A, B | 20 |
| Upper-intermediate | 10 | A, B | 20 |
| Advanced | 10 | A, B | 20 |

| Unit | Rounds |
|---|---|
| **File lesson** (1A, 1B…) | Grammar, Translate, Text A, Text B, Bonus, Vocabulary, Reading (text + questions), Listening (two-voice dialogue + questions, script), Speaking, Writing |
| **Practical English** | Dialogue (two voices, practise one part), Useful phrases, Practice quiz, Role-play |
| **Revise & Check** | Grammar check and Vocabulary check from both Files, Dictation, “Can you…?” speaking |
| **Level checkup** | 20-question final test from every File |

Scored rounds keep your best %; each unit shows ★ (40%+), ★★ (70%+), ★★★ (90%+). The lesson map can be shown as a **Map** or as **Cards**.
The structure is built in `src/lib/units.js`. Lesson content is in `src/data/<level>.js` (format described at the top of `elementary.js`), Practical English in `src/data/practical.js`.
Only the syllabus grammar topics follow the book; all titles, texts, dialogues and exercises are original.

After editing lesson data, check it:

```
node scripts/check-data.mjs
```

It reports any lesson that is missing a part, has too few questions, or has a quiz with duplicate options.

## Teacher rounds (every lesson, every level)

Each lesson also follows a strict "grammar teacher" plan for an Uzbek speaker preparing for IELTS:

| Round | What you do | Marked |
|---|---|---|
| Grammar | Form and rules in tables, comparison with Uzbek, an “Uzbek → English traps” table, 5 common mistakes (✗ → ✓) | — |
| Translate | 12 Uzbek sentences to translate (1–3 easy, 4–8 medium, 9–12 hard); the model answer appears after you check | /12 |
| Text A | One connected text with 10 gaps, 4 options each; an explanation after every answer | /10 |
| Text B | A ~100-word text with exactly 8 grammar mistakes; correct it, then see the fixes in bold | /8 |
| Bonus | A 3–4 sentence writing task with required structures | /4 |

The teacher's mark for a lesson is **Translate + Text B = /20**, plus the **Bonus /4**. What you type is also checked for your usual mistakes (capital I, articles with meals and exams, “too much + adjective”, “to home”, missing “be” or “it”…), listed in `src/data/my-mistakes.js`.

The content is in `src/data/teach/<level>/` (one file per few Files), loaded only when you open that level. The format is described at the top of `src/lib/teach.js`:

```js
"6B": {
  tbls: [{ t: "Table title", r: ["Header|Header", "cell|cell"] }],
  uz: ["comparison with Uzbek"],
  traps: ["Uzbek|✗ typical mistake|✓ correct English"],
  mx: ["wrong|right|why"],                         // exactly 5
  tr: ["Uzbek sentence|model English answer"],     // exactly 12, easy → hard
  ta: { t: "title", q: ["Stem with ___ gap|A|B|C|D|index of right answer|why"] },   // 10 items
  tb: "Text with exactly 8 {wrong|right} mistakes.",
  bonus: { task: "…", req: ["required structure"] },
}
```

`check-data.mjs` also checks the teacher content: table rows have the same number of cells as the header, Text A has 10 items with 4 different options and the right answer in different positions, Text B has exactly 8 real mistakes and 70–150 words (the corrected text scores 8/8 and the original 0/8), and no model translation breaks your own mistake rules.

## Pages

| Page | What it does |
|---|---|
| Home | Continue your next unit, coins, streak, next 1-to-1 lesson, words due |
| Lessons | 6 levels → lesson map (Map / Cards) → unit page with its lessons and 1-to-1 notes → lesson with rounds |
| Words | Spaced review of every word you saved (1, 3, 7, 16, 35 days) |
| Marks | Stars and average score per unit, with every test score |
| 1-to-1 | Plan private lessons: date, time, teacher, unit, call link, notes |
| Profile | Name, level, dark mode, export/import a backup, reset |

Progress is saved in the browser (localStorage). Use **Profile → Export** to move it to another device.

## Edit the content

Each level is one file in `src/data/`. One unit ("File") looks like this:

```js
{
  t: "Unit title", vt: "vocabulary topic",
  g: [{ h: "grammar heading", r: ["rule (HTML allowed)"], e: ["example sentence"] }],
  q: ["Sentence with ___ gap.|CORRECT|wrong|wrong"],   // first option is the right one; options are shuffled on screen
  v: ["word|meaning|example sentence"],
  s: ["speaking question"],
  w: "homework task"
}
```

The grammar order follows English File 4th edition; unit titles, explanations, exercises and tasks are original practice material written to go with the books, not copied from them. Check the order against your own Student's Book and adjust the files if your edition differs.

## Accounts: many students, Google sign-in, admin

With Supabase settings the site asks everyone to **sign in with Google**. Each student gets their own progress
(saved to the database, so it follows them to any device), and admins get an **🛡️ Admin** page:

- all students with level, lessons worked on, average mark /20, coins, streak and when they were last active
- one student's lessons: their Translate answers (with the model answers), Text B correction (checked against the 8 fixes),
  bonus and writing texts, and round results
- give a **teacher's mark** (/20, bonus /4, comment) for any lesson; the student sees it in the lesson and on **Marks**
- **block / unblock** a student, or **delete** them with all their data

Without the settings the app works as before: one person, progress in the browser.

### Setup (once)

1. **Supabase**: create a free project at supabase.com. In **SQL Editor** run `supabase/schema.sql`, then a second query that makes you admin:
   ```sql
   insert into public.admin_emails (email) values ('you@gmail.com') on conflict do nothing;
   update public.profiles set role = 'admin' where lower(email) = lower('you@gmail.com');
   ```
   (You can keep this in `supabase/admin.local.sql`; `*.local.sql` files are not committed.)
2. **Google**: in Google Cloud Console → APIs & Services → Credentials, create an **OAuth client ID** (Web application).
   Authorised redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
   Then in Supabase → **Authentication → Sign In / Providers → Google**, turn it on and paste the client ID and secret.
3. **Supabase → Authentication → URL Configuration**: Site URL = your site (e.g. `https://english-file-online.vercel.app`),
   and add `http://localhost:5173` to Redirect URLs for local work.
4. **Keys**: copy the Project URL and the publishable (or anon) key into `.env.local` (see `.env.example`) and into
   Vercel → Project → Settings → Environment Variables, then redeploy.

The first time someone signs in on a browser that already has progress from before, that progress moves into their account.

### How the data is kept safe

Row Level Security in `supabase/schema.sql`: a student can read and write only their own progress and read only their own marks;
only admins can read everyone, write marks, block or delete. Students cannot make themselves admin or unblock themselves.
The publishable key in the site is meant to be public; the admin list lives only in the database.
