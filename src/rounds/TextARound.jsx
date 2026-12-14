import { useEffect, useRef, useState } from 'react';
import { fill, grade } from '../lib/course.js';
import { parseTA } from '../lib/teach.js';
import { ProgressBar } from '../components/ui.jsx';
import { useSaveScore } from './useFinishRound.js';
import { TeachGate, useLessonTeach } from './teachUi.jsx';

/** Text A: one connected text in 10 multiple-choice gaps, with an explanation for every answer */
export default function TextARound(props) {
  const t = useLessonTeach(props.lv, props.lesson);
  return <TeachGate t={t}><TextA {...props} t={t} /></TeachGate>;
}

function TextA({ lv, unit, lesson, roundId, t }) {
  const items = t.ta.q.map(parseTA);
  const [z, setZ] = useState({ k: 0, picks: [], done: false, best: null });
  const [prevBest, saveScore] = useSaveScore(lv, unit, lesson, roundId);
  const nextBtn = useRef(null);
  const q = items[z.k];
  const pick = z.picks[z.k];
  const right = z.picks.filter((p, i) => p === items[i].answer).length;

  useEffect(() => { if (pick) nextBtn.current?.focus(); }, [pick]);

  if (z.done) {
    const pct = Math.round((right / items.length) * 100);
    const g = grade(pct);
    return (
      <div className="stack">
        <div className="result">
          <div className="grade-emoji">{g.e}</div>
          <h2 style={{ color: g.c }}>{g.t}</h2>
          <div className="score">{right}/{items.length}</div>
          <p className="muted">best {z.best}%</p>
          <button type="button" className="btn" onClick={() => setZ({ k: 0, picks: [], done: false, best: null })}>↻ Try again</button>
        </div>
        <h3>📄 {t.ta.t}: the whole text</h3>
        <div className="reading-text">
          <p>{items.map((it, i) => (
            <span key={i}>
              {it.q.split('___').map((part, n, all) => (
                <span key={n}>{part}{n < all.length - 1 && <b className={z.picks[i] === it.answer ? 'fix' : 'fix missed'}>{it.answer}</b>}</span>
              ))}{' '}
            </span>
          ))}</p>
        </div>
        <ol className="why-list">
          {items.map((it, i) => (
            <li key={i}>
              {z.picks[i] === it.answer ? '✓' : '✗'} <b>{it.answer}</b>{z.picks[i] !== it.answer && <span className="muted"> (you chose “{z.picks[i]}”)</span>} — {it.why}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const choose = (o) => { if (!pick) setZ({ ...z, picks: Object.assign([...z.picks], { [z.k]: o }) }); };
  const next = () => {
    if (z.k + 1 < items.length) return setZ({ ...z, k: z.k + 1 });
    const pct = Math.round((right / items.length) * 100);
    setZ({ ...z, done: true, best: saveScore(pct, items.length) });
  };
  const parts = q.q.split('___');

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>🅰️ {t.ta.t}</h2>
      <p className="muted small">One connected text, 10 gaps. Choose the answer, then read why. {prevBest >= 0 && <>Your best: <b>{prevBest}%</b></>}</p>
      {z.k > 0 && (
        <p className="ta-sofar small muted">{items.slice(0, z.k).map((it) => fill(it.q, it.answer)).join(' ')}</p>
      )}
      <div className="row spread">
        <span className="chip grey">Question {z.k + 1} of {items.length}</span>
        <span className="chip ok">✓ {right}</span>
      </div>
      <ProgressBar value={z.k / items.length} style={{ margin: '12px 0' }} />
      <div className="q-sentence">
        {parts.map((part, n) => (
          <span key={n}>{part}{n < parts.length - 1 && <span className="gap">?</span>}</span>
        ))}
      </div>
      <div className="options four">
        {q.opts.map((o, i) => {
          let cls = 'opt';
          if (pick && o === q.answer) cls += ' right';
          else if (pick === o) cls += ' wrong';
          return <button key={o} type="button" className={cls} disabled={!!pick} onClick={() => choose(o)}>{'ABCD'[i]}) {o}</button>;
        })}
      </div>
      {pick && (
        <div className={`rule-box why ${pick === q.answer ? 'feedback-box' : ''}`} aria-live="polite">
          <b>{pick === q.answer ? 'Correct! ' : `Not quite – the answer is “${q.answer}”. `}</b>{q.why}
        </div>
      )}
      {pick && (
        <div className="row spread" style={{ marginTop: 16 }}>
          <span />
          <button type="button" className="btn" ref={nextBtn} onClick={next}>{z.k + 1 < items.length ? 'Next →' : 'See result'}</button>
        </div>
      )}
    </div>
  );
}
