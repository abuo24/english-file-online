import { Link } from 'react-router-dom';
import { useStore, levelProgress } from '../lib/store.jsx';
import { getLevel, levelGradient, sceneColors } from '../lib/course.js';
import { getUnit, stars as starCount } from '../lib/units.js';
import { asDate, today } from '../lib/dates.js';
import { speak } from '../lib/speech.js';

export function SpeakButton({ text, label = 'Listen', big = false }) {
  const { toast } = useStore();
  return (
    <button
      type="button"
      className={big ? 'speak big' : 'speak'}
      title={label}
      aria-label={`${label}: ${text}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!speak(text)) toast('Speech is not supported in this browser');
      }}
    >
      🔊
    </button>
  );
}

export function ProgressBar({ value, style }) {
  return (
    <div className="progress" style={style}>
      <i style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  );
}

/** ★★☆ from a percentage (null = not scored yet) */
export function Stars({ pct, light = false }) {
  const n = starCount(pct);
  return (
    <span className={`stars ${light ? 'light' : ''}`} aria-label={pct == null ? 'No score yet' : `${n} of 3 stars, ${pct}%`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'on' : ''}>★</span>
      ))}
    </span>
  );
}

export function MobileTop() {
  const { state } = useStore();
  return (
    <div className="mobile-top">
      <b>One2One English</b>
      <div className="row">
        <span className="coin-pill">🪙 {state.coins}</span>
        <Link className="coin-pill" to="/profile" aria-label="Profile">👤</Link>
      </div>
    </div>
  );
}

export function LevelCard({ lv }) {
  const { state } = useStore();
  const pct = Math.round(levelProgress(state, lv) * 100);
  return (
    <Link className={`level-card ${lv.id === state.levelId ? 'current' : ''}`} to={`/level/${lv.id}`} style={{ background: levelGradient(lv) }}>
      <span className="cefr">{lv.cefr}</span>
      <h2>{lv.name}</h2>
      <span className="small">{lv.files.length} Files · {pct}%</span>
      <ProgressBar value={pct / 100} />
    </Link>
  );
}

/** Landscape background for a File card */
export function SceneArt({ i }) {
  const c = sceneColors(i);
  const h = 30 + ((i * 17) % 40);
  return (
    <>
      <span className="sun" />
      <svg className="hills" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 ${60 - h / 3} Q100 ${h - 10} 200 ${55 - h / 4} T400 ${50 - h / 5} V100 H0Z`} fill={c[3]} opacity=".85" />
        <path d={`M0 80 Q120 ${55 + h / 4} 240 78 T400 70 V100 H0Z`} fill={c[2]} />
      </svg>
    </>
  );
}

/** Card background for each unit type */
export function unitBackground(unit) {
  if (unit.type === 'file') {
    const c = sceneColors(unit.n - 1);
    return `linear-gradient(180deg, ${c[0]}, ${c[1]})`;
  }
  if (unit.type === 'practice') return 'linear-gradient(135deg, #0f766e, #14b8a6)';
  if (unit.type === 'revision') return 'linear-gradient(135deg, #6d28d9, #a855f7)';
  return 'linear-gradient(110deg, #1f2430, #4a5163)';
}

export function SessionRow({ s, onDelete }) {
  const d = asDate(s.date);
  const lv = s.lid && getLevel(s.lid);
  const unit = lv && s.uid && getUnit(lv, s.uid);
  return (
    <div className={`session ${s.date < today() ? 'past' : ''}`}>
      <div className="date-box">
        <b>{d.getDate()}</b>
        <span>{d.toLocaleString('en-GB', { month: 'short' })}</span>
      </div>
      <div style={{ flex: 1 }} className="stack">
        <div>
          <b>{s.topic || 'English lesson'}</b>
          <div className="muted small">
            {d.toLocaleDateString('en-GB', { weekday: 'long' })} · {s.time}
            {s.teacher ? ` · with ${s.teacher}` : ''}
          </div>
        </div>
        {unit && (
          <Link className="chip" to={`/unit/${lv.id}/${unit.uid}`}>
            📘 {lv.name} · {unitLabel(unit)}: {unit.title}
          </Link>
        )}
        {s.notes && <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{s.notes}</div>}
        <div className="row">
          {/^https?:\/\//i.test(s.link || '') && (
            <a className="btn sm" href={s.link} target="_blank" rel="noopener noreferrer">🎧 Join call</a>
          )}
          {onDelete && (
            <button type="button" className="btn sm plain" onClick={() => onDelete(s.id)}>Delete</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** "File 3", "Practical English 2", "Revise & Check 3&4", "Checkup" */
export function unitLabel(unit) {
  if (unit.type === 'file') return `File ${unit.n}`;
  if (unit.type === 'practice') return `Practical English ${unit.n}`;
  if (unit.type === 'revision') return 'Revise & Check';
  return 'Checkup';
}

export function Empty({ icon, children }) {
  return (
    <div className="empty">
      <div className="big">{icon}</div>
      {children}
    </div>
  );
}

export function Flashcard({ front, back, example, hint = 'tap to flip' }) {
  return (
    <button type="button" className="flashcard" onClick={(e) => e.currentTarget.classList.toggle('flip')}>
      <div className="inner">
        <div className="face front">
          {front}
          <div className="hint">{hint}</div>
        </div>
        <div className="face back">
          <b>{back}</b>
          {example && <p className="muted">“{example}”</p>}
        </div>
      </div>
    </button>
  );
}
