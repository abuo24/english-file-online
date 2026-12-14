/* Teacher-style lesson content (explanation tables, Uzbek traps, mistakes, translations,
   Text A, Text B, bonus). One file per level in src/data/teach/, loaded only when needed.

   Format of one lesson, keyed by its code ("6B"):
   {
     tbls:  [{ t: "Form", r: ["Header|Header", "cell|cell", …] }],   first row = header
     uz:    ["How Uzbek does it…"],                                  compare with Uzbek
     traps: ["Uzbek|✗ typical English|✓ correct English"],
     mx:    ["wrong|right|why"] × 5,                                common mistakes
     tr:    ["Uzbek sentence|model English answer"] × 12,           1–3 easy, 4–8 medium, 9–12 hard
     ta:    { t: "Title", q: ["Sentence with ___|A|B|C|D|index of the right one|why"] × 10 },
     tb:    "Paragraph with exactly 8 {wrong|right} mistakes",       either side may be empty
     bonus: { task: "…", req: ["required structure", …] },
   } */
import { useEffect, useState } from 'react';
import { normWords } from './units.js';

const LOADERS = {
  beginner: () => import('../data/teach/beginner.js'),
  elementary: () => import('../data/teach/elementary.js'),
  'pre-intermediate': () => import('../data/teach/pre-intermediate.js'),
  intermediate: () => import('../data/teach/intermediate.js'),
  'upper-intermediate': () => import('../data/teach/upper-intermediate.js'),
  advanced: () => import('../data/teach/advanced.js'),
};
const loaded = {};

/** All teaching content of a level ({} if none); undefined while it is loading */
export function useTeach(levelId) {
  const [t, setT] = useState(loaded[levelId]);
  useEffect(() => {
    if (loaded[levelId]) return setT(loaded[levelId]);
    let alive = true;
    LOADERS[levelId]().then((m) => {
      loaded[levelId] = m.default || {};
      if (alive) setT(loaded[levelId]);
    });
    return () => { alive = false; };
  }, [levelId]);
  return t;
}

export const TR_LEVEL = (i) => (i < 3 ? 'easy' : i < 8 ? 'medium' : 'hard');

/** "Sentence|A|B|C|D|2|why" → { q, opts, answer, why } (options keep their order) */
export function parseTA(s) {
  const p = s.split('|');
  const opts = p.slice(1, 5);
  return { q: p[0], opts, answer: opts[+p[5]], why: p[6] || '' };
}

/* ---------- Text B ---------- */
const FIX = /\{([^|}]*)\|([^}]*)\}/g;
const tidy = (s) => s.replace(/ {2,}/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim();

/** The paragraph with its mistakes, the corrected version, and the list of fixes */
export function parseTB(tb) {
  const fixes = [...tb.matchAll(FIX)].map((m) => ({ wrong: m[1].trim(), right: m[2].trim() }));
  return {
    wrongText: tidy(tb.replace(FIX, (_, w) => w)),
    rightText: tidy(tb.replace(FIX, (_, __, r) => r)),
    fixes,
    // pieces for showing the corrected text with the fixes in bold
    pieces: tb.split(/(\{[^|}]*\|[^}]*\})/).map((x) => {
      const m = x.match(/^\{([^|}]*)\|([^}]*)\}$/);
      return m ? { fix: true, wrong: m[1].trim(), right: m[2].trim() } : { fix: false, text: x };
    }),
  };
}

/** Word-level longest common subsequence: map from index in a → index in b */
function align(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Int32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const map = new Map();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { map.set(i, j); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return map;
}

/** Mark a corrected Text B: which of the 8 fixes are right, and which correct parts were changed */
export function checkTB(tb, typed) {
  const { pieces } = parseTB(tb);
  const C = [];
  const regions = [];
  pieces.forEach((p) => {
    if (!p.fix) return C.push(...normWords(p.text));
    const s = C.length;
    C.push(...normWords(p.right));
    regions.push({ s, e: C.length, wrong: p.wrong, right: p.right });
  });
  const U = normWords(typed);
  const map = align(C, U);
  const at = (i) => (i < 0 ? -1 : i >= C.length ? U.length : map.get(i));

  // words that belong to a mistake: a neighbouring mistake must not decide this one
  const inFix = new Set();
  regions.forEach((r) => { for (let i = r.s; i < r.e; i++) inFix.add(i); });
  const results = regions.map((r) => {
    const lo = inFix.has(r.s - 1) ? r.s : r.s - 1;
    const hi = inFix.has(r.e) ? r.e - 1 : r.e;
    let ok = true;
    for (let i = lo; i <= hi; i++) {
      const u = at(i);
      const prev = at(i - 1);
      if (u === undefined) { ok = false; break; }
      if (i > lo && prev !== undefined && u !== prev + 1) { ok = false; break; }
    }
    return { ...r, ok };
  });

  // correct words that were changed or removed outside the 8 mistakes
  const near = new Set();
  regions.forEach((r) => { for (let i = r.s - 1; i <= r.e; i++) near.add(i); });
  const changed = [];
  C.forEach((w, i) => { if (!near.has(i) && !map.has(i)) changed.push(w); });
  const used = new Set(map.values());
  const added = [];
  U.forEach((w, j) => {
    if (used.has(j)) return;
    // an extra word is only a problem if it is not next to one of the mistakes
    let ci = -1;
    for (const [c, u] of map) if (u < j && c > ci) ci = c;
    if (!near.has(ci) && !near.has(ci + 1)) added.push(w);
  });
  return { results, score: results.filter((r) => r.ok).length, changed, added };
}

/* ---------- your usual mistakes, checked automatically in what you type ---------- */
const LINT = [
  [/(^|[^A-Za-z’'])i(?=[ ’']|$)/m, 'Small “i” → capital “I”.'],
  [/\b(I think|I'm sure|I’m sure|I believe|I hope|I guess),? (?!I\b|I'|I’)[A-Z][a-z]+/, 'No capital letter after “I think / I’m sure” (only names and “I”).'],
  [/,\s+(?!I\b|I'|I’)(The|A|An|It|He|She|We|They|You|But|And|So|My|This|That|There)\b/, 'No capital letter after a comma.'],
  [/\benlish\b/i, 'Spelling: “English”.'],
  [/\b\w+fu(ll)\b/i, 'Spelling: -ful words have one “l” (beautiful, stressful).'],
  [/\btoo much (cold|hot|busy|difficult|expensive|tired|big|small|late|early|hard|easy|stressful|noisy|crowded)\b/i, '“too much + adjective” ✗ → “too + adjective” (too cold).'],
  [/\bI think\b[^.?!]*\b(won't|won’t|will not)\b/i, 'Use “I don’t think … will” rather than “I think … won’t”.'],
  [/\b(go|come|went|came|going|coming|get|got|arrive|arrived|back) to (home|there|here|somewhere|abroad|downstairs|upstairs)\b/i, 'No “to” before home / there / here / somewhere / abroad.'],
  [/\b(at|in|on) weekend\b|\b(in|on) the weekend\b/i, 'Preposition: “at the weekend”.'],
  [/\b(have|had|has|having|eat|ate) (a|the) (breakfast|lunch|dinner)\b/i, 'No article with meals: “have breakfast”.'],
  [/\b(take|took|taking|pass|passed|prepare for|preparing for) (the|an) IELTS\b/i, 'No article with exam names: “take IELTS”.'],
  [/\bwill (cold|hot|busy|ready|late|tired|happy|difficult|easy|expensive|good|bad|sunny|rainy|free|fine|ok|OK)\b/, 'Missing “be”: “will be cold”.'],
  [/\b(is|are|am) (worse|better|bigger|colder|hotter) (every|each)\b/i, 'Check “be”: “is getting worse”.'],
  [/\b(haven't|haven’t|didn't|didn’t|will|can't|can’t|don't|don’t) (sent|send|finished|finish|done|do|seen|see|read|checked|check|fixed|fix|tested|test) (yet|already|tomorrow|today|now|later)\b/i, 'Missing object “it”? (I haven’t sent it yet.)'],
  [/\bknock (the|at) door\b/i, 'Preposition: “knock on the door”.'],
  [/\bmove (in|at) (Tashkent|London|Samarkand|[A-Z][a-z]+)\b/, 'Preposition: “move to + place”.'],
];

/** Warnings for the user's recurring mistakes in a piece of English */
export function lintEnglish(text) {
  if (!text || !text.trim()) return [];
  return LINT.filter(([re]) => re.test(text)).map(([, msg]) => msg);
}
