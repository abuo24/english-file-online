import { useRef, useState } from 'react';
import { TR_LEVEL } from '../lib/teach.js';
import { similarity } from '../lib/units.js';
import { CopyButton, GRAMMAR_READ, Lint, MyMistakes, TeachGate, useLessonTeach, usePoints } from './teachUi.jsx';

/** 12 Uzbek sentences to translate; check with the model answer and mark each one strictly */
export default function TranslateRound(props) {
  const t = useLessonTeach(props.lv, props.lesson);
  return <TeachGate t={t}><Translate {...props} t={t} /></TeachGate>;
}

function Translate({ lv, unit, lesson, roundId, t }) {
  const items = t.tr.map((s) => { const [uz, en] = s.split('|'); return { uz, en }; });
  const { p, save, keep } = usePoints(lv, unit, lesson, roundId);
  const [ans, setAns] = useState(p.translate_a || items.map(() => ''));
  const [ok, setOkState] = useState(p.translate_ok || items.map(() => null));
  const okRef = useRef(ok); // the latest marks, even before React re-renders
  const setOk = (v) => { okRef.current = v; setOkState(v); };
  const [checked, setChecked] = useState(!!p.translate_a);
  const traps = (t.traps || []).slice(0, 3).map((x) => { const [, , right] = x.split('|'); return `This lesson: ${right}`; });

  const check = () => {
    // a perfect match is marked ✓ for you; everything else you mark yourself
    const marks = okRef.current.map((m, i) => (m !== null ? m : similarity(items[i].en, ans[i]) === 1 ? true : null));
    setOk(marks);
    setChecked(true);
    keep({ translate_a: ans, translate_ok: marks });
    if (marks.every((m) => m !== null)) save(marks.filter(Boolean).length);
  };
  const mark = (i, v) => {
    const marks = okRef.current.map((m, k) => (k === i ? v : m));
    setOk(marks);
    if (marks.every((m) => m !== null)) save(marks.filter(Boolean).length, { translate_a: ans, translate_ok: marks });
    else keep({ translate_ok: marks });
  };
  const marked = ok.filter((m) => m !== null).length;
  const right = ok.filter(Boolean).length;
  const copy = `${lv.name} ${lesson.code} — translations\n` + ans.map((a, i) => `${i + 1}. ${a.trim() || '—'}`).join('\n');

  return (
    <div className="stack">
      <h2>Translate into English</h2>
      <p className="muted" style={{ margin: 0 }}>Use this lesson’s grammar. 1–3 easy · 4–8 medium · 9–12 hard. The model answers appear only after you check.</p>
      <MyMistakes extra={traps} />
      {items.map((it, i) => (
        <div className={`tr-item ${checked && ok[i] === true ? 'good' : ''} ${checked && ok[i] === false ? 'bad' : ''}`} key={i}>
          <div className="row spread">
            <b>{i + 1}. {it.uz}</b>
            <span className="chip grey">{TR_LEVEL(i)}</span>
          </div>
          <textarea rows={2} value={ans[i]} placeholder="Your English…" onChange={(e) => setAns(ans.map((a, k) => (k === i ? e.target.value : a)))} />
          {checked && (
            <div className="stack" style={{ gap: 6 }}>
              <Lint text={ans[i]} />
              <div className="model">Model answer: <b>{it.en}</b></div>
              <div className="row" style={{ gap: 6 }}>
                <span className="small muted">Strict mark:</span>
                <button type="button" className={`btn sm ${ok[i] === true ? 'ok' : 'ghost'}`} onClick={() => mark(i, true)}>✓ correct</button>
                <button type="button" className={`btn sm ${ok[i] === false ? 'bad' : 'ghost'}`} onClick={() => mark(i, false)}>✗ mistake</button>
              </div>
            </div>
          )}
        </div>
      ))}
      <p className="muted small" style={{ margin: 0 }}>{GRAMMAR_READ} An article, preposition or tense mistake = ✗. A capital letter or small spelling slip alone = ✓.</p>
      <div className="row spread">
        <CopyButton text={copy} />
        <span className="row" style={{ gap: 10 }}>
          {checked && <span className="chip ok">{marked < items.length ? `${marked}/${items.length} marked` : `Score ${right}/${items.length}`}</span>}
          <button type="button" className="btn" onClick={check}>{checked ? 'Check again' : 'Check my answers'}</button>
        </span>
      </div>
    </div>
  );
}
