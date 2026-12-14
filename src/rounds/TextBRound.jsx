import { useState } from 'react';
import { checkTB, parseTB } from '../lib/teach.js';
import { CopyButton, GRAMMAR_READ, Lint, TeachGate, useLessonTeach, usePoints } from './teachUi.jsx';

/** Text B: a paragraph with exactly 8 mistakes on the lesson grammar; correct it, then compare */
export default function TextBRound(props) {
  const t = useLessonTeach(props.lv, props.lesson);
  return <TeachGate t={t}><TextB {...props} t={t} /></TeachGate>;
}

function TextB({ lv, unit, lesson, roundId, t }) {
  const tb = parseTB(t.tb);
  const { p, save } = usePoints(lv, unit, lesson, roundId);
  const [text, setText] = useState(p.textb_a || tb.wrongText);
  const [res, setRes] = useState(p.textb_a ? checkTB(t.tb, p.textb_a) : null);

  const check = () => {
    const r = checkTB(t.tb, text);
    setRes(r);
    save(r.score, { textb_a: text });
  };
  const reset = () => { setText(tb.wrongText); setRes(null); };

  return (
    <div className="stack">
      <h2>🔎 Text B: find and correct 8 mistakes</h2>
      <p className="muted" style={{ margin: 0 }}>There are exactly <b>8 mistakes</b> with this lesson’s grammar. Correct them in the box. Don’t change anything that is already right.</p>
      <div className="reading-text tb-original"><p>{tb.wrongText}</p></div>
      <label className="field">
        Your corrected text
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="muted small" style={{ margin: 0 }}>{GRAMMAR_READ}</p>
      <div className="row spread">
        <span className="row" style={{ gap: 8 }}>
          <CopyButton text={`${lv.name} ${lesson.code} — Text B\n${text}`} />
          <button type="button" className="btn sm plain" onClick={reset}>↺ Start again</button>
        </span>
        <span className="row" style={{ gap: 10 }}>
          {res && <span className="chip ok">Score {res.score}/8</span>}
          <button type="button" className="btn" onClick={check}>Check</button>
        </span>
      </div>

      {res && (
        <div className="stack">
          <Lint text={text} />
          <h3>The 8 mistakes</h3>
          <ol className="why-list">
            {res.results.map((r, i) => (
              <li key={i} className={r.ok ? 'ok' : 'no'}>
                {r.ok ? '✓' : '✗'} <s>{r.wrong || '(nothing)'}</s> → <b>{r.right || '(delete it)'}</b>
              </li>
            ))}
          </ol>
          {(res.changed.length > 0 || res.added.length > 0) && (
            <div className="rule-box warn">
              <b>You changed parts that were already correct:</b>
              {res.changed.length > 0 && <div>Removed or changed: <i>{res.changed.join(', ')}</i></div>}
              {res.added.length > 0 && <div>Added: <i>{res.added.join(', ')}</i></div>}
            </div>
          )}
          <h3>Corrected version</h3>
          <div className="reading-text">
            <p>{tb.pieces.map((x, i) => (x.fix ? <b key={i} className="fix">{x.right || '∅'}</b> : <span key={i}>{x.text}</span>))}</p>
          </div>
        </div>
      )}
    </div>
  );
}
