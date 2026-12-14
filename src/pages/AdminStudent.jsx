import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { COURSE } from '../lib/course.js';
import { useAuth } from '../lib/auth.jsx';
import { ago, deleteStudent, loadStudent, saveMark, setBlocked } from '../lib/admin.js';
import { lessonProgress, lessonScore, lkey, roundPct, useStore } from '../lib/store.jsx';
import { checkTB, parseTB, useTeach } from '../lib/teach.js';
import { ROUND_META, getUnits } from '../lib/units.js';
import { MobileTop, unitLabel } from '../components/ui.jsx';
import { ActivityChart } from './Stats.jsx';

/** Admin: one student's lessons, answers and marks */
export default function AdminStudent() {
  const { userId } = useParams();
  const { user } = useAuth();
  const { toast } = useStore();
  const nav = useNavigate();
  const [s, setS] = useState(undefined);
  const [error, setError] = useState('');
  const [levelId, setLevelId] = useState(null);
  const [onlyWork, setOnlyWork] = useState(true);

  const load = useCallback(() => {
    loadStudent(userId).then((x) => { setS(x); setError(''); }).catch((e) => setError(e.message));
  }, [userId]);
  useEffect(load, [load]);

  if (error) return <div className="card" style={{ color: 'var(--bad)' }}>Could not load this student: {error}</div>;
  if (s === undefined) return <p className="muted">Loading…</p>;
  if (s === null) return <div className="card">This student does not exist any more. <Link to="/admin">← Back</Link></div>;

  const p = s.profile;
  const me = p.id === user?.id;
  const worked = (lid) => Object.keys(s.state.progress).some((k) => k.startsWith(`${lid}:`)) || Object.keys(s.tmarks).some((k) => k.startsWith(`${lid}:`));
  const lv = COURSE.find((l) => l.id === (levelId || s.state.levelId)) || COURSE[0];

  const block = async () => {
    const next = !p.blocked;
    if (next && !window.confirm(`Block ${p.email}?`)) return;
    try { await setBlocked(p.id, next); toast(next ? 'Blocked' : 'Unblocked'); load(); } catch (e) { toast(e.message); }
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${p.email}?\n\nTheir account, progress, answers and marks will be deleted for ever. This cannot be undone.`)) return;
    try { await deleteStudent(p.id); toast('Deleted'); nav('/admin'); } catch (e) { toast(e.message); }
  };
  const markSaved = (key, m) => setS((x) => {
    const tmarks = { ...x.tmarks };
    if (m) tmarks[key] = m; else delete tmarks[key];
    return { ...x, tmarks };
  });

  return (
    <>
      <MobileTop />
      <Link className="back" to="/admin">← All students</Link>
      <div className="card row spread">
        <span className="row" style={{ gap: 12 }}>
          {p.avatar_url ? <img className="avatar" src={p.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="avatar">👤</span>}
          <span>
            <b>{p.full_name || s.state.name || 'No name'}</b>
            {p.role === 'admin' && <> <span className="chip">Admin</span></>}
            {p.blocked && <> <span className="chip" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }}>Blocked</span></>}
            <br />
            <span className="small muted">
              {p.email} · joined {new Date(p.created_at).toLocaleDateString()} · active {ago(s.lastActive)}
            </span>
            <br />
            <span className="small">
              {s.level?.name} · 🪙 {s.state.coins} · 🔥 {s.state.streak.count} · {Object.keys(s.state.words).length} words · avg {s.avg ?? '–'}/20
            </span>
          </span>
        </span>
        {!me && (
          <span className="row" style={{ gap: 6 }}>
            <button type="button" className="btn sm ghost" onClick={block}>{p.blocked ? 'Unblock' : 'Block'}</button>
            <button type="button" className="btn sm bad" onClick={remove}>Delete</button>
          </span>
        )}
      </div>

      <ActivityChart daily={s.state.daily} title="Activity, last 30 days" />

      <div className="row" style={{ margin: '18px 0 10px' }}>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center' }}>
          Level
          <select value={lv.id} onChange={(e) => setLevelId(e.target.value)}>
            {COURSE.map((l) => <option key={l.id} value={l.id}>{l.name}{worked(l.id) ? ' •' : ''}</option>)}
          </select>
        </label>
        <label className="check-line">
          <input type="checkbox" checked={onlyWork} onChange={(e) => setOnlyWork(e.target.checked)} /> Only lessons with work or a mark
        </label>
      </div>

      <LevelReview key={lv.id} lv={lv} s={s} onlyWork={onlyWork} onMark={markSaved} />
    </>
  );
}

function LevelReview({ lv, s, onlyWork, onMark }) {
  const t = useTeach(lv.id);
  const units = getUnits(lv)
    .map((u) => ({
      u,
      lessons: u.lessons.filter((l) => {
        const k = lkey(lv.id, u.uid, l.id);
        return !onlyWork || s.state.progress[k] || s.tmarks[k];
      }),
    }))
    .filter((x) => x.lessons.length);

  if (t === undefined) return <p className="muted">Loading…</p>;
  if (!units.length) return <div className="card muted">No work in {lv.name} yet.</div>;
  return units.map(({ u, lessons }) => (
    <div className="card" key={u.uid} style={{ marginTop: 14 }}>
      <h3 style={{ marginTop: 0 }}>{unitLabel(u)}: {u.title}</h3>
      {lessons.map((l) => (
        <LessonReview key={l.id} lv={lv} unit={u} lesson={l} s={s} t={l.data ? t[l.code] : null} onMark={onMark} />
      ))}
    </div>
  ));
}

function LessonReview({ lv, unit, lesson, s, t, onMark }) {
  const key = lkey(lv.id, unit.uid, lesson.id);
  const p = s.state.progress[key] || {};
  const score = lessonScore(s.state, lv.id, unit.uid, lesson.id, s.tmarks);
  const own = lessonScore(s.state, lv.id, unit.uid, lesson.id, {});
  const pct = Math.round(lessonProgress(s.state, lv.id, unit, lesson) * 100);
  const results = lesson.rounds
    .map((r) => ({ r, v: roundPct(s.state, lv.id, unit.uid, lesson.id, r) }))
    .filter((x) => x.v !== undefined && !['translate', 'textb', 'bonus'].includes(x.r));

  return (
    <details className="admin-lesson">
      <summary>
        <b>{lesson.code}</b> {lesson.title}
        <span className="chip grey">{pct}% done</span>
        {own.main !== null && <span className="chip grey">self {own.main}/20{own.bonus !== null ? ` · ${own.bonus}/4` : ''}</span>}
        {score.teacher && <span className="chip ok">🧑‍🏫 {score.main !== '' ? `${score.main}/20` : ''}{score.bonus !== '' ? ` · ${score.bonus}/4` : ''}</span>}
      </summary>

      {results.length > 0 && (
        <p className="small" style={{ margin: '10px 0 0' }}>
          {results.map(({ r, v }) => <span key={r} className="chip grey" style={{ marginRight: 6 }}>{ROUND_META[r].label}: {v}%</span>)}
        </p>
      )}

      {t && p.translate_a && (
        <>
          <h4>🌐 Translate {typeof p.translate === 'number' && `· ${p.translate}/12`}</h4>
          <ol className="answer-list">
            {t.tr.map((item, i) => {
              const [uz, en] = item.split('|');
              const ok = p.translate_ok?.[i];
              return (
                <li key={i}>
                  <div className="uz">{uz}</div>
                  <div>{ok === true ? '✅' : ok === false ? '❌' : '❔'} {p.translate_a[i]?.trim() || <i className="muted">no answer</i>}</div>
                  <div className="small muted">Model: {en}</div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {t && p.textb_a && <TextBReview tb={t.tb} text={p.textb_a} points={p.textb} />}

      {t && (p.bonus_a || typeof p.bonus === 'number') && (
        <>
          <h4>⭐ Bonus {typeof p.bonus === 'number' && `· self ${p.bonus}/4`}</h4>
          <p className="small muted" style={{ margin: 0 }}>{t.bonus.task}</p>
          <p className="small" style={{ margin: '4px 0 0' }}>
            Must use: {t.bonus.req.map((r, i) => `${p.bonus_t?.[i] ? '☑' : '☐'} ${r}`).join(' · ')}
          </p>
          <div className="answer-text">{p.bonus_a || <i className="muted">no text</i>}</div>
        </>
      )}

      {typeof p.writing === 'string' && p.writing.trim() && (
        <>
          <h4>📝 Writing</h4>
          <div className="answer-text">{p.writing}</div>
        </>
      )}

      {lesson.data && <MarkForm userId={s.profile.id} lessonKey={key} mark={s.tmarks[key]} onSaved={(m) => onMark(key, m)} />}
    </details>
  );
}

function TextBReview({ tb, text, points }) {
  const { wrongText } = parseTB(tb);
  const r = checkTB(tb, text);
  return (
    <>
      <h4>🔎 Text B · {typeof points === 'number' ? points : r.score}/8</h4>
      <div className="answer-text">{text}</div>
      <ul className="answer-list small">
        {r.results.map((x, i) => (
          <li key={i}>{x.ok ? '✅' : '❌'} {x.wrong || '—'} → <b>{x.right || '(remove)'}</b></li>
        ))}
      </ul>
      {(r.changed.length > 0 || r.added.length > 0) && (
        <p className="small muted">Also changed: {[...r.changed.map((w) => `−${w}`), ...r.added.map((w) => `+${w}`)].join(' ')}</p>
      )}
      <details className="small"><summary className="muted">Text with the mistakes</summary><p>{wrongText}</p></details>
    </>
  );
}

function MarkForm({ userId, lessonKey, mark, onSaved }) {
  const { toast, refreshMarks } = useStore();
  const { user } = useAuth();
  const [m, setM] = useState({ main: mark?.main ?? '', bonus: mark?.bonus ?? '', comment: mark?.comment ?? '' });
  const [busy, setBusy] = useState(false);
  const save = async (next) => {
    setBusy(true);
    try {
      const saved = await saveMark(userId, lessonKey, next);
      setM(saved || { main: '', bonus: '', comment: '' });
      onSaved(saved);
      if (userId === user?.id) refreshMarks?.(); // marking yourself: show it in your lessons now
      toast(saved ? 'Mark saved' : 'Mark removed');
    } catch (e) {
      toast(e.message);
    }
    setBusy(false);
  };
  return (
    <div className="mark-form">
      <label className="field">Mark /20<input type="number" min="0" max="20" value={m.main} onChange={(e) => setM({ ...m, main: e.target.value })} /></label>
      <label className="field">Bonus /4<input type="number" min="0" max="4" value={m.bonus} onChange={(e) => setM({ ...m, bonus: e.target.value })} /></label>
      <label className="field grow">Comment for the student<input value={m.comment} onChange={(e) => setM({ ...m, comment: e.target.value })} placeholder="e.g. Good! Watch the articles." /></label>
      <button type="button" className="btn sm" disabled={busy} onClick={() => save(m)}>Save mark</button>
      {mark && <button type="button" className="btn sm ghost" disabled={busy} onClick={() => save({ main: '', bonus: '', comment: '' })}>Remove</button>}
    </div>
  );
}
