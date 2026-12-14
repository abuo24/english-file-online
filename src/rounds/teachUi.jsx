import { useState } from 'react';
import defaultMistakes from '../data/my-mistakes.js';
import { useTeach, lintEnglish } from '../lib/teach.js';
import { lkey, progressOf, touchStreak, useStore } from '../lib/store.jsx';
import { ROUND_META } from '../lib/units.js';

/** The teacher content of this lesson: undefined while loading, null if not written yet */
export function useLessonTeach(lv, lesson) {
  const all = useTeach(lv.id);
  if (all === undefined) return undefined;
  return all[lesson.code] || null;
}

/** Shows a message while the content loads or if it is missing, otherwise the round */
export function TeachGate({ t, children }) {
  if (t === undefined) return <p className="muted">Loading…</p>;
  if (t === null) return <p className="muted">This part of the lesson isn’t written yet.</p>;
  return children;
}

/** Saved answers and points of a points round */
export function usePoints(lv, unit, lesson, roundId) {
  const { state, update, addCoins } = useStore();
  const p = state.progress[lkey(lv.id, unit.uid, lesson.id)] || {};
  const save = (points, extra = {}) => {
    const first = typeof p[roundId] !== 'number';
    update((d) => {
      const q = progressOf(d, lv.id, unit.uid, lesson.id);
      Object.assign(q, extra);
      if (points != null) q[roundId] = points;
      touchStreak(d);
    });
    if (points != null && first) addCoins(points * 2, ROUND_META[roundId].label);
  };
  const keep = (extra) => update((d) => { Object.assign(progressOf(d, lv.id, unit.uid, lesson.id), extra); });
  return { p, save, keep };
}

/** Warnings for your usual mistakes in a piece of English */
export function Lint({ text }) {
  const list = lintEnglish(text);
  if (!list.length) return null;
  return (
    <ul className="lint">
      {list.map((m) => <li key={m}>⚠️ {m}</li>)}
    </ul>
  );
}

/** Your recurring mistakes (Profile can change them) */
export function MyMistakes({ extra = [] }) {
  const { state } = useStore();
  const list = state.myMistakes || defaultMistakes;
  return (
    <details className="rule-box checklist" open>
      <summary><b>✅ Check before you send</b></summary>
      <ul>
        {[...extra, ...list].map((m) => <li key={m}>{m}</li>)}
      </ul>
    </details>
  );
}

/** Copies text to send to your teacher */
export function CopyButton({ text, label = '📋 Copy for my teacher' }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      window.prompt('Copy this:', text);
    }
  };
  return <button type="button" className="btn sm ghost" onClick={copy}>{done ? '✓ Copied' : label}</button>;
}

export const GRAMMAR_READ = 'Do one “grammar-only read” before you check: articles, be, it, prepositions, tense.';
