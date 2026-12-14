import { useEffect, useRef, useState } from 'react';
import { fill, grade } from '../lib/course.js';
import { quizItems } from '../lib/units.js';
import { ProgressBar } from '../components/ui.jsx';
import { useSaveScore } from './useFinishRound.js';

const INTRO = {
  exercise: 'Choose the correct answer.',
  reading: 'Choose the correct answer. Look back at the text if you need to.',
  listening: 'Choose the correct answer.',
  practicequiz: 'Complete the useful phrases.',
  revgrammar: 'Grammar from both Files. Choose the correct answer.',
  revvocab: 'Vocabulary from both Files. Match the meaning.',
  checkup: 'The final test for this level: 20 questions from every File.',
};

/** Every auto-marked round: exercise, reading and listening questions, practice, revision checks, level checkup */
export default function QuizRound({ lv, unit, lesson, roundId }) {
  const newQuiz = () => ({ items: quizItems(lv, unit, roundId, lesson), k: 0, right: 0, wrong: [], pick: null, result: null });
  const [z, setZ] = useState(newQuiz);
  const [prevBest, saveScore] = useSaveScore(lv, unit, lesson, roundId);
  const nextBtn = useRef(null);
  const q = z.items[z.k];

  useEffect(() => {
    if (z.pick) nextBtn.current?.focus();
  }, [z.pick]);

  if (!z.items.length) return <p className="muted">No questions in this round.</p>;

  const answer = (opt) => {
    if (z.pick) return;
    const ok = opt === q.answer;
    setZ({ ...z, pick: opt, right: z.right + (ok ? 1 : 0), wrong: ok ? z.wrong : [...z.wrong, { ...q, pick: opt }] });
  };

  const next = () => {
    if (z.k + 1 < z.items.length) return setZ({ ...z, k: z.k + 1, pick: null });
    const pct = Math.round((z.right / z.items.length) * 100);
    const best = saveScore(pct, z.items.length);
    setZ({ ...z, pick: null, result: { pct, best } });
  };

  if (z.result) {
    const g = grade(z.result.pct);
    return (
      <div className="result">
        <div className="grade-emoji">{g.e}</div>
        <h2 style={{ color: g.c }}>{g.t}</h2>
        <div className="score">{z.right}/{z.items.length}</div>
        <p className="muted">{z.result.pct}% · best {z.result.best}%</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn" onClick={() => setZ(newQuiz())}>↻ Try again</button>
        </div>
        {z.wrong.length > 0 && (
          <div className="review-list">
            <h3>Check these</h3>
            <ul>
              {z.wrong.map((w, n) => (
                <li key={n}>
                  {w.q.includes('___') ? fill(w.q, w.answer) : <>{w.q} <b>{w.answer}</b></>} <span className="muted">(you chose “{w.pick}”)</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  const parts = q.q.split('___');
  return (
    <div>
      <p className="muted small" style={{ marginTop: 0 }}>
        {INTRO[roundId]} {prevBest >= 0 && <>Your best: <b>{prevBest}%</b></>}
      </p>
      <div className="row spread">
        <span className="chip grey">Question {z.k + 1} of {z.items.length}</span>
        <span className="chip ok">✓ {z.right}</span>
      </div>
      <ProgressBar value={z.k / z.items.length} style={{ margin: '12px 0' }} />
      <div className={`q-sentence ${parts.length > 1 ? '' : 'q-question'}`}>
        {parts.map((part, n) => (
          <span key={n}>
            {part}
            {n < parts.length - 1 && <span className="gap">?</span>}
          </span>
        ))}
      </div>
      <div className="options">
        {q.opts.map((o) => {
          let cls = 'opt';
          if (z.pick && o === q.answer) cls += ' right';
          else if (z.pick === o) cls += ' wrong';
          return (
            <button key={o} type="button" className={cls} disabled={!!z.pick} onClick={() => answer(o)}>{o}</button>
          );
        })}
      </div>
      <div className="row spread" style={{ marginTop: 16 }}>
        <span className="muted" aria-live="polite">
          {z.pick &&
            (z.pick === q.answer ? (
              <b style={{ color: 'var(--ok)' }}>Correct! 🎉</b>
            ) : (
              <><b style={{ color: 'var(--bad)' }}>Not quite.</b> Answer: <b>{q.answer}</b></>
            ))}
        </span>
        {z.pick && (
          <button type="button" className="btn" ref={nextBtn} onClick={next}>
            {z.k + 1 < z.items.length ? 'Next →' : 'See result'}
          </button>
        )}
      </div>
    </div>
  );
}
