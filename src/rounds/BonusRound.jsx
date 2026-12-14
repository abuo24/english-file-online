import { useState } from 'react';
import { wordCount } from '../lib/course.js';
import { CopyButton, GRAMMAR_READ, Lint, TeachGate, useLessonTeach, usePoints } from './teachUi.jsx';

/** Bonus: 3–4 sentences with required structures, marked out of 4 */
export default function BonusRound(props) {
  const t = useLessonTeach(props.lv, props.lesson);
  return <TeachGate t={t}><Bonus {...props} t={t} /></TeachGate>;
}

function Bonus({ lv, unit, lesson, roundId, t }) {
  const { p, save, keep } = usePoints(lv, unit, lesson, roundId);
  const [text, setText] = useState(p.bonus_a || '');
  const [ticks, setTicks] = useState(p.bonus_t || t.bonus.req.map(() => false));
  const points = typeof p.bonus === 'number' ? p.bonus : null;

  const tick = (i) => {
    const next = ticks.map((v, k) => (k === i ? !v : v));
    setTicks(next);
    keep({ bonus_t: next });
  };

  return (
    <div className="stack">
      <h2>⭐ Bonus writing</h2>
      <div className="rule-box">{t.bonus.task}</div>
      <div className="stack" style={{ gap: 6 }}>
        <b className="small">You must use:</b>
        {t.bonus.req.map((r, i) => (
          <label key={r} className="check-line">
            <input type="checkbox" checked={!!ticks[i]} onChange={() => tick(i)} /> {r}
          </label>
        ))}
      </div>
      <label className="field">
        Your 3–4 sentences
        <textarea rows={6} value={text} placeholder="Write here…" onChange={(e) => setText(e.target.value)} onBlur={() => keep({ bonus_a: text })} />
      </label>
      <Lint text={text} />
      <p className="muted small" style={{ margin: 0 }}>{GRAMMAR_READ} {wordCount(text)} words.</p>
      <div className="row spread">
        <CopyButton text={`${lv.name} ${lesson.code} — Bonus\nTask: ${t.bonus.task}\n\n${text}`} />
        <span className="row" style={{ gap: 6 }}>
          <span className="small muted">Mark /4:</span>
          {[0, 1, 2, 3, 4].map((n) => (
            <button key={n} type="button" className={`btn sm ${points === n ? '' : 'ghost'}`} onClick={() => save(n, { bonus_a: text })}>{n}</button>
          ))}
        </span>
      </div>
      <p className="muted small" style={{ margin: 0 }}>1 point for each sentence that is correct and uses a required structure. Ask your teacher, or mark it yourself after checking.</p>
    </div>
  );
}
