/* Course structure, English File 4th edition style:
   File 1 (lessons 1A, 1B[, 1C]) → Practical English 1 → File 2 → Revise & Check 1&2 → File 3 → …
   and a Level checkup at the end of each level.
   Every lesson has its own grammar, translation, Text A, Text B, bonus, vocabulary, reading, listening, speaking and writing. */
import practical from '../data/practical.js';
import { COURSE, parseQ, parseV, shuffle } from './course.js';

/* ---------- rounds ---------- */
// kind: mark = press a button when finished, score = auto-marked (best % saved), text = written answer,
// points = marked out of max (translate /12 and Text B /8 make the lesson score /20; bonus /4)
export const ROUND_META = {
  grammar: { label: 'Grammar', icon: '📘', kind: 'mark', coins: 5 },
  translate: { label: 'Translate', icon: '🌐', kind: 'points', max: 12 },
  texta: { label: 'Text A', icon: '🅰️', kind: 'score' },
  textb: { label: 'Text B', icon: '🔎', kind: 'points', max: 8 },
  bonus: { label: 'Bonus', icon: '⭐', kind: 'points', max: 4 },
  exercise: { label: 'Exercise', icon: '✏️', kind: 'score' },
  vocab: { label: 'Vocabulary', icon: '🔤', kind: 'mark', coins: 10 },
  reading: { label: 'Reading', icon: '📖', kind: 'score' },
  listening: { label: 'Listening', icon: '🎧', kind: 'score' },
  speaking: { label: 'Speaking', icon: '🎤', kind: 'mark', coins: 10 },
  writing: { label: 'Writing', icon: '📝', kind: 'text', coins: 15 },
  dialogue: { label: 'Dialogue', icon: '💬', kind: 'mark', coins: 5 },
  phrases: { label: 'Useful phrases', icon: '🗣️', kind: 'mark', coins: 10 },
  practicequiz: { label: 'Practice', icon: '✅', kind: 'score' },
  roleplay: { label: 'Role-play', icon: '🎭', kind: 'mark', coins: 10 },
  revgrammar: { label: 'Grammar check', icon: '📘', kind: 'score' },
  revvocab: { label: 'Vocabulary check', icon: '🔤', kind: 'score' },
  dictation: { label: 'Dictation', icon: '✍️', kind: 'score' },
  revspeaking: { label: 'Can you…?', icon: '🎤', kind: 'mark', coins: 10 },
  checkup: { label: 'Level test', icon: '🏁', kind: 'score' },
};

/* A lesson, teacher style: explanation → translate → Text A → Text B → bonus, then the skills */
export const LESSON_ROUNDS = ['grammar', 'translate', 'texta', 'textb', 'bonus', 'vocab', 'reading', 'listening', 'speaking', 'writing'];

export const UNIT_TYPES = {
  file: { label: 'File', icon: '📚' },
  practice: { label: 'Practical English', icon: '💬' },
  revision: { label: 'Revise & Check', icon: '🔁' },
  checkup: { label: 'Level checkup', icon: '🏁' },
};

/* ---------- building the units of a level ---------- */
const cache = new Map();
const LETTERS = ['A', 'B', 'C', 'D'];

/** The lessons of a File, with grammar always as a list */
const fileLessons = (f) => f.l.map((l) => ({ ...l, g: Array.isArray(l.g) ? l.g : [l.g] }));

export function getUnits(lv) {
  if (cache.has(lv.id)) return cache.get(lv.id);
  const units = [];
  const prac = practical[lv.id] || [];
  const last = lv.files.length;
  lv.files.forEach((f, i) => {
    const n = i + 1;
    const lessons = fileLessons(f).map((d, k) => ({
      id: LETTERS[k], code: `${n}${LETTERS[k]}`, title: d.t,
      sub: d.g.map((g) => g.h).join(' · '), data: d, rounds: LESSON_ROUNDS,
    }));
    units.push({
      uid: `f${n}`, type: 'file', n, title: f.t, files: [i],
      subtitle: lessons.map((l) => `${l.code} ${l.sub}`).join(' · '), lessons,
    });
    // Practical English after every odd File, Revise & Check after every even File (and after an odd last File)
    if (n % 2 === 1) {
      const k = (n + 1) / 2;
      const p = prac[k - 1];
      if (p) {
        units.push({
          uid: `p${k}`, type: 'practice', n: k, title: p.t, subtitle: p.sit, files: [i], practice: p,
          lessons: [{ id: 'main', code: `PE${k}`, title: p.t, sub: p.sit, rounds: ['dialogue', 'phrases', 'practicequiz', 'roleplay'] }],
        });
      }
    }
    if (n % 2 === 0 || n === last) {
      const k = Math.ceil(n / 2);
      const pair = n % 2 === 0 ? [i - 1, i] : [i];
      const label = pair.map((x) => x + 1).join('&');
      units.push({
        uid: `r${k}`, type: 'revision', n: k, title: `Revise & Check ${label}`, files: pair,
        subtitle: pair.map((x) => lv.files[x].t).join(' · '),
        lessons: [{ id: 'main', code: `R${label}`, title: `Revise & Check ${label}`, sub: 'grammar, vocabulary, dictation and speaking', rounds: ['revgrammar', 'revvocab', 'dictation', 'revspeaking'] }],
      });
    }
  });
  units.push({
    uid: 'checkup', type: 'checkup', n: 0, title: `${lv.name} checkup`, subtitle: 'Final test for the whole level',
    files: lv.files.map((_, i) => i),
    lessons: [{ id: 'main', code: 'TEST', title: `${lv.name} checkup`, sub: '20 questions from every File', rounds: ['checkup'] }],
  });
  cache.set(lv.id, units);
  return units;
}

export const getUnit = (lv, uid) => getUnits(lv).find((u) => u.uid === uid);
export const getLesson = (unit, id) => unit.lessons.find((l) => l.id === id);
export const allUnits = () => COURSE.flatMap((lv) => getUnits(lv).map((u) => ({ lv, u })));

/** Where a lesson link goes */
export const lessonPath = (lv, unit, lesson, round) =>
  `/unit/${lv.id}/${unit.uid}/${lesson.id}${round ? `/${round}` : ''}`;

/* ---------- content for auto-built rounds ---------- */
/** All lessons (data) of the Files a unit covers */
const unitLessons = (lv, unit) => unit.files.flatMap((i) => fileLessons(lv.files[i]));

function uniqueOpts(answer, pool, n = 2) {
  const others = shuffle([...new Set(pool)].filter((x) => x !== answer));
  return shuffle([answer, ...others.slice(0, n)]);
}

/** Quiz items for a scored round: [{ q, answer, opts }] */
export function quizItems(lv, unit, roundId, lesson) {
  const d = lesson?.data;
  const lessons = unitLessons(lv, unit);
  const vocab = lessons.flatMap((l) => l.v.map(parseV));
  const fromQ = (list, n = list.length) => shuffle(list).slice(0, n).map(parseQ).map((q) => ({ ...q, opts: shuffle(q.opts) }));
  const inOrder = (list) => list.map(parseQ).map((q) => ({ ...q, opts: shuffle(q.opts) }));
  const meaning = (n) => shuffle(vocab).slice(0, n).map((v) => ({
    q: `Which word or phrase means “${v.m}”?`, answer: v.w, opts: uniqueOpts(v.w, vocab.map((x) => x.w)),
  }));

  switch (roundId) {
    case 'exercise': return fromQ(d.q);
    case 'reading': return inOrder(d.rd.q);
    case 'listening': return inOrder(d.ls.q);
    case 'practicequiz': return fromQ(unit.practice.q);
    case 'revgrammar': return fromQ(lessons.flatMap((l) => shuffle(l.q).slice(0, 3)), 12);
    case 'revvocab': return meaning(10);
    case 'checkup': return shuffle([...fromQ(lessons.flatMap((l) => l.q), 14), ...meaning(6)]);
    default: return [];
  }
}

/** Sentences for the dictation round of a revision unit */
export function dictationSentences(lv, unit, n = 5) {
  const lessons = unitLessons(lv, unit);
  const pool = [
    ...lessons.flatMap((l) => l.g.flatMap((g) => g.e)),
    ...lessons.flatMap((l) => l.v.map(parseV).map((v) => v.ex).filter(Boolean)),
  ].filter((s) => s.split(' ').length >= 3);
  return shuffle([...new Set(pool)]).slice(0, n);
}

/** Speaking prompts for a revision unit: "Can you…?" from both Files */
export const revisionPrompts = (lv, unit) => unitLessons(lv, unit).map((l) => l.s[0]);

/** Lower-case words without punctuation; apostrophes are ignored so "Im" = "I'm" */
export const normWords = (s) =>
  s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);

/** Normalise and compare a typed sentence with the original (0–1, word by word, order matters) */
export function similarity(target, typed) {
  const norm = (s) => normWords(s);
  const a = norm(target);
  const b = norm(typed);
  if (!a.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length] / Math.max(a.length, b.length);
}

/** Star rating (0–3) from a percentage */
export const stars = (pct) => (pct == null ? 0 : pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0);
