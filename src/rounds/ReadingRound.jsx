import { useEffect, useState } from 'react';
import { speakLines, stopSpeaking } from '../lib/speech.js';
import QuizRound from './QuizRound.jsx';

/** Read a short text (you can also listen to it), then answer the questions */
export default function ReadingRound(props) {
  const { rd } = props.data;
  const [reading, setReading] = useState(false);
  useEffect(() => stopSpeaking, []);
  const paras = rd.x.split('\n').filter(Boolean);

  const toggle = () => {
    if (reading) { stopSpeaking(); return setReading(false); }
    setReading(true);
    speakLines(paras, { onLine: (i) => i < 0 && setReading(false) });
  };

  return (
    <div className="stack">
      <div className="row spread">
        <h2>📖 {rd.t}</h2>
        <button type="button" className="btn sm ghost" onClick={toggle}>{reading ? '■ Stop' : '🔊 Listen to the text'}</button>
      </div>
      <article className="reading-text">
        {paras.map((p, k) => <p key={k}>{p}</p>)}
      </article>
      <hr className="divider" />
      <h3 style={{ margin: 0 }}>Questions</h3>
      <QuizRound {...props} />
    </div>
  );
}
