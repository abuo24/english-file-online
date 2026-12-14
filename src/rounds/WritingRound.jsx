import { useState } from 'react';
import { wordCount } from '../lib/course.js';
import { lkey, progressOf, useStore } from '../lib/store.jsx';

export default function WritingRound({ lv, unit, lesson, roundId, data }) {
  const { state, update, addCoins, toast } = useStore();
  const p = state.progress[lkey(lv.id, unit.uid, lesson.id)] || {};
  const [text, setText] = useState(p[roundId] || '');
  const [feedback, setFeedback] = useState(p.feedback || '');
  const handedIn = !!(p[roundId] && p[roundId].trim());

  const save = () => {
    update((d) => { progressOf(d, lv.id, unit.uid, lesson.id)[roundId] = text; });
    if (text.trim() && !handedIn) addCoins(15, 'writing');
    else toast('Writing saved');
  };
  const saveFeedback = () => {
    update((d) => { progressOf(d, lv.id, unit.uid, lesson.id).feedback = feedback; });
    toast('Feedback saved');
  };

  return (
    <div className="stack">
      <h2>Writing</h2>
      <div className="rule-box">{data.w}</div>
      <label className="field">
        Your answer
        <textarea rows={9} placeholder="Write here…" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="row spread">
        <span className="muted small">{wordCount(text)} words</span>
        <button type="button" className="btn" onClick={save}>{handedIn ? 'Update' : 'Hand in'} ✓</button>
      </div>
      {p.feedback && (
        <div className="rule-box feedback-box">
          <b>Teacher feedback</b>
          <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{p.feedback}</p>
        </div>
      )}
      <details>
        <summary className="muted small" style={{ cursor: 'pointer' }}>Teacher: add feedback</summary>
        <label className="field" style={{ marginTop: 10 }}>
          <textarea rows={4} placeholder="Corrections, comments, mark…" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </label>
        <button type="button" className="btn sm ghost" style={{ marginTop: 8 }} onClick={saveFeedback}>Save feedback</button>
      </details>
    </div>
  );
}
