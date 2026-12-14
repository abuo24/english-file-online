import { useEffect, useRef, useState } from 'react';
import { useFinishRound } from './useFinishRound.js';

/** Practical English dialogue: listen line by line with two voices, optionally hide one part to practise */
export default function DialogueRound({ lv, unit, lesson, roundId }) {
  const [done, finish] = useFinishRound(lv, unit, lesson, roundId);
  const p = unit.practice;
  const lines = p.d.map((l) => {
    const m = l.match(/^([A-Z]):\s*(.*)$/);
    return m ? { who: m[1], text: m[2] } : { who: '', text: l };
  });
  const [playing, setPlaying] = useState(-1);
  const [hide, setHide] = useState(''); // '' | 'A' | 'B'
  const stopRef = useRef(false);

  useEffect(() => () => { stopRef.current = true; window.speechSynthesis?.cancel(); }, []);

  const sayLine = (line) =>
    new Promise((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth) return resolve();
      const u = new SpeechSynthesisUtterance(line.text);
      const en = synth.getVoices().filter((v) => /^en/i.test(v.lang));
      const v = en.length ? en[line.who === 'B' ? Math.min(1, en.length - 1) : 0] : null;
      if (v) u.voice = v;
      u.lang = v ? v.lang : 'en-GB';
      u.rate = 0.92;
      u.pitch = line.who === 'B' ? 1.25 : 0.9;
      u.onend = resolve;
      u.onerror = resolve;
      synth.speak(u);
    });

  const playAll = async () => {
    window.speechSynthesis?.cancel();
    stopRef.current = false;
    for (let i = 0; i < lines.length; i++) {
      if (stopRef.current) break;
      setPlaying(i);
      await sayLine(lines[i]);
    }
    setPlaying(-1);
  };
  const stop = () => { stopRef.current = true; window.speechSynthesis?.cancel(); setPlaying(-1); };

  return (
    <div className="stack">
      <div className="rule-box"><b>Situation:</b> {p.sit}</div>
      <div className="row spread">
        <div className="row">
          {playing < 0 ? (
            <button type="button" className="btn" onClick={playAll}>▶ Play dialogue</button>
          ) : (
            <button type="button" className="btn bad" onClick={stop}>■ Stop</button>
          )}
        </div>
        <div className="seg" role="group" aria-label="Practise a part">
          <button type="button" className={hide === '' ? 'on' : ''} onClick={() => setHide('')}>Show all</button>
          <button type="button" className={hide === 'A' ? 'on' : ''} onClick={() => setHide('A')}>I'm A</button>
          <button type="button" className={hide === 'B' ? 'on' : ''} onClick={() => setHide('B')}>I'm B</button>
        </div>
      </div>
      <div className="dialogue">
        {lines.map((l, i) => (
          <div key={i} className={`bubble who-${l.who} ${playing === i ? 'speaking' : ''}`}>
            <span className="who">{l.who}</span>
            <button type="button" className="bubble-text" onClick={() => { stop(); sayLine(l); }} title="Listen to this line">
              {hide === l.who ? <i className="muted">Your line… (say it out loud)</i> : l.text}
            </button>
          </div>
        ))}
      </div>
      <div className="row">
        {done ? (
          <span className="chip ok">✓ Dialogue practised</span>
        ) : (
          <button type="button" className="btn" onClick={finish}>I've practised the dialogue ✓</button>
        )}
      </div>
    </div>
  );
}
