import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { COURSE, parseV } from './course.js';
import { ROUND_META, getUnits } from './units.js';
import { addDays, today } from './dates.js';

export const KEY = 'o2o-english-v1'; // same key as earlier versions; old progress is migrated on load

export const blankState = () => ({
  version: 2,
  name: '',
  levelId: COURSE[1].id,
  coins: 0,
  streak: { count: 0, last: '' },
  progress: {}, // "levelId:unitId:lessonId" → { roundId: true | best % | text, feedback }
  notes: {}, // "levelId:unitId" → text (1-to-1 notes per unit)
  words: {}, // word → { m, ex, lid, f, box, due }
  sessions: [], // { id, date, time, topic, teacher, link, notes, lid, uid }
  dark: false,
  unitsView: 'map', // 'map' | 'cards'
  myMistakes: null, // your recurring mistakes (null = the default list in src/data/my-mistakes.js)
  daily: {}, // "YYYY-MM-DD" → { c: coins earned, r: rounds finished, w: words reviewed }
  bestStreak: 0,
});

/** v1 stored one progress entry per File ("lid:index"); v2 stores one per lesson */
function migrate(s) {
  if (s.version >= 2) return s;
  const progress = {};
  const notes = {};
  Object.entries(s.progress || {}).forEach(([k, p]) => {
    const m = k.match(/^([^:]+):(\d+)$/);
    if (!m) return;
    const base = `${m[1]}:f${+m[2] + 1}`;
    const put = (lesson, round, v) => {
      if (v === undefined || v === false) return;
      (progress[`${base}:${lesson}`] ||= {})[round] = v;
    };
    put('A', 'grammar', p.grammar);
    put('A', 'exercise', p.exercise);
    put('B', 'vocab', p.vocab);
    put('C', 'speaking', p.speaking);
    put('C', 'writing', p.writing);
    put('C', 'feedback', p.feedback);
  });
  Object.entries(s.notes || {}).forEach(([k, t]) => {
    const m = k.match(/^([^:]+):(\d+)$/);
    if (m) notes[`${m[1]}:f${+m[2] + 1}`] = t;
  });
  const sessions = (s.sessions || []).map((x) => ({ ...x, uid: x.uid || (x.f != null && x.f !== '' ? `f${+x.f + 1}` : '') }));
  return { ...s, version: 2, progress, notes, sessions };
}

/** Any saved progress (old or new format) → the current format */
export const fromSaved = (saved) => migrate({ ...blankState(), version: 0, ...(saved || { version: 2 }) });

function load() {
  try {
    return fromSaved(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return blankState();
  }
}
const saveLocal = (state) => localStorage.setItem(KEY, JSON.stringify(state));

export const lkey = (lid, uid, lessonId) => `${lid}:${uid}:${lessonId}`;

/* ---------- pure selectors ---------- */
export function roundDone(s, lid, uid, lessonId, roundId) {
  const p = s.progress[lkey(lid, uid, lessonId)] || {};
  const kind = ROUND_META[roundId].kind;
  if (kind === 'score' || kind === 'points') return typeof p[roundId] === 'number';
  if (kind === 'text') return !!(p[roundId] && p[roundId].trim());
  return !!p[roundId];
}
export const lessonProgress = (s, lid, unit, lesson) =>
  lesson.rounds.filter((r) => roundDone(s, lid, unit.uid, lesson.id, r)).length / lesson.rounds.length;
export const unitProgress = (s, lid, unit) =>
  unit.lessons.reduce((a, l) => a + lessonProgress(s, lid, unit, l), 0) / unit.lessons.length;
export const levelProgress = (s, lv) => {
  const units = getUnits(lv);
  return units.reduce((a, u) => a + unitProgress(s, lv.id, u), 0) / units.length;
};
/** A round's result as a percentage (score rounds store %, points rounds store points), or undefined */
export function roundPct(s, lid, uid, lessonId, r) {
  const v = (s.progress[lkey(lid, uid, lessonId)] || {})[r];
  if (typeof v !== 'number') return undefined;
  const m = ROUND_META[r];
  return m.kind === 'points' ? Math.round((v / m.max) * 100) : m.kind === 'score' ? v : undefined;
}
/** A lesson's score: main /20 (translate /12 + Text B /8) and bonus /4; a teacher's mark wins.
    With accounts, teacher marks come from the database (tmarks); without, from the lesson's own "mark". */
export function lessonScore(s, lid, uid, lessonId, tmarks = null) {
  const k = lkey(lid, uid, lessonId);
  const p = s.progress[k] || {};
  const tm = tmarks ? tmarks[k] : p.mark;
  if (tm && (tm.main !== '' || tm.bonus !== '')) return { main: tm.main, bonus: tm.bonus, teacher: true, comment: tm.comment || '' };
  const has = typeof p.translate === 'number' || typeof p.textb === 'number';
  return { main: has ? (p.translate || 0) + (p.textb || 0) : null, bonus: typeof p.bonus === 'number' ? p.bonus : null, teacher: false };
}
/** Average best score of the scored rounds done in a unit, or null */
export function unitScore(s, lid, unit) {
  const scores = unit.lessons.flatMap((l) =>
    l.rounds.map((r) => roundPct(s, lid, unit.uid, l.id, r)).filter((v) => typeof v === 'number'),
  );
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
}
export function nextLesson(s, lv) {
  for (const unit of getUnits(lv)) {
    for (const lesson of unit.lessons) {
      if (lessonProgress(s, lv.id, unit, lesson) < 1) return { unit, lesson };
    }
  }
  const first = getUnits(lv)[0];
  return { unit: first, lesson: first.lessons[0] };
}
export const dueWords = (s) => Object.entries(s.words).filter(([, w]) => w.due <= today());

/* ---------- draft mutators (used inside update) ---------- */
/** Adds to today's numbers in the daily log (kept for about a year) */
export function logDay(d, field, n = 1) {
  const t = today();
  d.daily ||= {};
  if (!d.daily[t]) {
    d.daily[t] = { c: 0, r: 0, w: 0 };
    const keys = Object.keys(d.daily).sort();
    keys.slice(0, Math.max(0, keys.length - 400)).forEach((k) => delete d.daily[k]);
  }
  if (field) d.daily[t][field] = (d.daily[t][field] || 0) + n;
}
export function touchStreak(d) {
  const t = today();
  logDay(d);
  if (d.streak.last === t) return;
  d.streak = { count: d.streak.last === addDays(t, -1) ? d.streak.count + 1 : 1, last: t };
  d.bestStreak = Math.max(d.bestStreak || 0, d.streak.count);
}
export function progressOf(d, lid, uid, lessonId) {
  const k = lkey(lid, uid, lessonId);
  if (!d.progress[k]) d.progress[k] = {};
  return d.progress[k];
}
export function addWords(d, lid, uid, list) {
  list.forEach((s) => {
    const v = parseV(s);
    if (!d.words[v.w]) d.words[v.w] = { m: v.m, ex: v.ex, lid, uid, box: 0, due: today() };
  });
}

/* ---------- context ---------- */
const StoreCtx = createContext(null);

/** initial/persist come from the signed-in account; without them progress lives in localStorage.
    tmarks = teacher marks from the database (null without accounts), sync = cloud save status. */
export function StoreProvider({ children, initial, persist = saveLocal, tmarks = null, sync = null, refreshMarks = null }) {
  const [state, setState] = useState(() => (initial ? fromSaved(initial) : load()));
  const [toastMsg, setToastMsg] = useState({ text: '', id: 0 });
  const timer = useRef();

  useEffect(() => {
    persist(state);
    document.documentElement.classList.toggle('dark', !!state.dark);
  }, [state, persist]);

  // fn receives a copy of the state it may change freely
  const update = useCallback((fn) => {
    setState((s) => {
      const d = structuredClone(s);
      fn(d);
      return d;
    });
  }, []);

  const toast = useCallback((text) => {
    clearTimeout(timer.current);
    setToastMsg({ text, id: Date.now() });
    timer.current = setTimeout(() => setToastMsg((t) => ({ ...t, text: '' })), 1800);
  }, []);

  const addCoins = useCallback(
    (n, why = '') => {
      if (n <= 0) return;
      update((d) => {
        d.coins += n;
        touchStreak(d);
        logDay(d, 'c', n);
        if (why) logDay(d, 'r'); // coins with a reason = a finished round
      });
      toast(`+${n} 🪙 ${why}`);
    },
    [update, toast],
  );

  const replace = useCallback((next) => setState(fromSaved(next)), []);

  const value = useMemo(
    () => ({ state, update, toast, toastMsg, addCoins, replace, tmarks, sync, refreshMarks }),
    [state, update, toast, toastMsg, addCoins, replace, tmarks, sync, refreshMarks],
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
