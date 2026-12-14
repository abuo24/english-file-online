import { useEffect, useRef, useState } from 'react';
import { SpeakButton } from '../components/ui.jsx';
import { useStore } from '../lib/store.jsx';
import { revisionPrompts } from '../lib/units.js';
import { useFinishRound } from './useFinishRound.js';

const TEXT = {
  speaking: { h: 'Speaking practice', intro: 'Answer each question out loud in 3–5 sentences. Record yourself, listen back, then try again in your 1-to-1 lesson.', done: "I've practised all questions" },
  revspeaking: { h: 'Can you…?', intro: 'Speaking questions from both Files. Can you answer them all with confidence?', done: 'Yes, I can do all of these' },
  roleplay: { h: 'Role-play', intro: 'Act out each situation with your teacher, or record both parts yourself.', done: "I've done the role-plays" },
};

/** Speaking (lessons), Can you…? (Revise & Check), Role-play (Practical English) */
export default function SpeakingRound({ lv, unit, lesson, roundId, data }) {
  const [done, finish] = useFinishRound(lv, unit, lesson, roundId);
  const prompts = roundId === 'roleplay' ? unit.practice.r : roundId === 'revspeaking' ? revisionPrompts(lv, unit) : data.s;
  const t = TEXT[roundId];
  return (
    <div className="stack">
      <h2>{t.h}</h2>
      <p className="muted">{t.intro}</p>
      {prompts.map((s, k) => (
        <div className="prompt-card stack" key={s}>
          <div className="row spread">
            <b>{k + 1}. {s}</b>
            <SpeakButton text={s} />
          </div>
          <Recorder />
        </div>
      ))}
      <div className="row">
        {done ? (
          <span className="chip ok">✓ Done</span>
        ) : (
          <button type="button" className="btn" onClick={finish}>{t.done} ✓</button>
        )}
      </div>
    </div>
  );
}

function Recorder() {
  const { toast } = useStore();
  const [status, setStatus] = useState('idle'); // idle | recording | done
  const [url, setUrl] = useState('');
  const rec = useRef(null);

  // stop the microphone when leaving the page
  useEffect(
    () => () => {
      if (rec.current) {
        rec.current.mr.onstop = null;
        try { rec.current.mr.stop(); } catch { /* already stopped */ }
        rec.current.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const toggle = async () => {
    if (status === 'recording') return rec.current?.mr.stop();
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Recording is not supported in this browser');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })));
        setStatus('done');
        rec.current = null;
      };
      rec.current = { mr, stream };
      mr.start();
      setStatus('recording');
    } catch {
      toast('Microphone access was blocked');
    }
  };

  return (
    <>
      <div className="row">
        <button type="button" className="btn sm ghost" onClick={toggle}>
          {status === 'recording' ? '■ Stop' : status === 'done' ? '🎙 Record again' : '🎙 Record'}
        </button>
        <span className="muted small">
          {status === 'recording' && <><span className="rec-dot" /> Recording…</>}
          {status === 'done' && 'Listen back and try again if you like.'}
        </span>
      </div>
      {url && <audio controls src={url} style={{ width: '100%' }} />}
    </>
  );
}
