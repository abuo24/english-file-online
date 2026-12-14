import { useState } from 'react';
import { grade } from '../lib/course.js';
import { dictationSentences, normWords, similarity } from '../lib/units.js';
import { speak } from '../lib/speech.js';
import { ProgressBar } from '../components/ui.jsx';
import { useSaveScore } from './useFinishRound.js';

/** Dictation: listen to a sentence, type it, see which words were right */
export default function DictationRound({ lv, unit, lesson, roundId }) {
  const fresh = () => ({ list: dictationSentences(lv, unit), k: 0, typed: '', checked: false, scores: [], result: null });
  const [z, setZ] = useState(fresh);
  const [prevBest, saveScore] = useSaveScore(lv, unit, lesson, roundId);
  const target = z.list[z.k];

  if (!z.list.length) return <p className="muted">No sentences for dictation in this unit.</p>;

  if (z.result) {
    const g = grade(z.result.pct);
    return (
      <div className="result">
        <div className="grade-emoji">{g.e}</div>
        <h2 style={{ color: g.c }}>{g.t}</h2>
        <div className="score">{z.result.pct}%</div>
        <p className="muted">words correct · best {z.result.best}%</p>
        <button type="button" className="btn" onClick={() => setZ(fresh())}>↻ New sentences</button>
      </div>
    );
  }

  const check = () => setZ({ ...z, checked: true, scores: [...z.scores, similarity(target, z.typed)] });
  const next = () => {
    if (z.k + 1 < z.list.length) return setZ({ ...z, k: z.k + 1, typed: '', checked: false });
    const pct = Math.round((z.scores.reduce((a, b) => a + b, 0) / z.scores.length) * 100);
    setZ({ ...z, result: { pct, best: saveScore(pct, z.list.length) } });
  };

  const typedWords = new Set(normWords(z.typed));
  return (
    <div className="stack">
      <p className="muted small" style={{ margin: 0 }}>
        Press play, listen and type the sentence. You can listen as many times as you like. {prevBest >= 0 && <>Your best: <b>{prevBest}%</b></>}
      </p>
      <div className="row spread">
        <span className="chip grey">Sentence {z.k + 1} of {z.list.length}</span>
      </div>
      <ProgressBar value={z.k / z.list.length} />
      <div className="listen-q">
        <button type="button" className="play-big" onClick={() => speak(target)} aria-label="Play the sentence">▶</button>
        <button type="button" className="btn sm ghost" onClick={() => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(target); u.lang = 'en-GB'; u.rate = 0.6; speechSynthesis.speak(u); }}>🐢 Slower</button>
      </div>
      <label className="field">
        What did you hear?
        <input
          value={z.typed}
          disabled={z.checked}
          onChange={(e) => setZ({ ...z, typed: e.target.value })}
          onKeyDown={(e) => { if (e.key === 'Enter' && z.typed.trim() && !z.checked) check(); }}
          placeholder="Type the sentence…"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      {z.checked && (
        <div className="rule-box">
          <b>{Math.round(z.scores[z.k] * 100)}% correct</b>
          <p className="dictation" style={{ margin: '6px 0 0' }}>
            {target.split(' ').map((w, n) => {
              const ok = normWords(w).every((x) => typedWords.has(x));
              return <span key={n} className={ok ? 'w-ok' : 'w-miss'}>{w} </span>;
            })}
          </p>
        </div>
      )}
      <div className="row">
        {!z.checked ? (
          <button type="button" className="btn" disabled={!z.typed.trim()} onClick={check}>Check</button>
        ) : (
          <button type="button" className="btn" onClick={next}>{z.k + 1 < z.list.length ? 'Next sentence →' : 'See result'}</button>
        )}
      </div>
    </div>
  );
}
