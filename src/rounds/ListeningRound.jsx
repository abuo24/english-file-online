import { useEffect, useState } from 'react';
import { parseLine, speakLines, stopSpeaking } from '../lib/speech.js';
import QuizRound from './QuizRound.jsx';

/** Listen to a conversation or talk (two voices), answer the questions, then check the script */
export default function ListeningRound(props) {
  const { ls } = props.data;
  const [playing, setPlaying] = useState(-1);
  const [plays, setPlays] = useState(0);
  const [script, setScript] = useState(false);
  useEffect(() => stopSpeaking, []);
  const lines = ls.x.map(parseLine);

  const play = (rate) => {
    setPlays((n) => n + 1);
    speakLines(ls.x, { rate, onLine: setPlaying });
  };
  const stop = () => { stopSpeaking(); setPlaying(-1); };

  return (
    <div className="stack">
      <p className="muted small" style={{ margin: 0 }}>
        Read the questions, then listen. You can listen again, slower, or read the script at the end.
      </p>
      <div className="listen-q">
        {playing < 0 ? (
          <button type="button" className="play-big" onClick={() => play(0.92)} aria-label="Play the recording">▶</button>
        ) : (
          <button type="button" className="play-big" onClick={stop} aria-label="Stop">■</button>
        )}
        <div className="stack" style={{ gap: 6 }}>
          <b>{ls.t || 'Listen'}</b>
          <div className="row">
            <button type="button" className="btn sm ghost" onClick={() => play(0.65)}>🐢 Slower</button>
            <span className="muted small">{plays ? `Played ${plays}×` : 'Not played yet'}</span>
          </div>
        </div>
      </div>
      <QuizRound {...props} />
      <details open={script} onToggle={(e) => setScript(e.currentTarget.open)}>
        <summary className="muted small" style={{ cursor: 'pointer' }}>📄 Show the script</summary>
        <div className="dialogue" style={{ marginTop: 10 }}>
          {lines.map((l, k) => (
            <div key={k} className={`bubble ${l.who ? `who-${l.who}` : ''} ${playing === k ? 'speaking' : ''}`}>
              {l.who && <span className="who">{l.who}</span>}
              <span className="bubble-text">{l.text}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
