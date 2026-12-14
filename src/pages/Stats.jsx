import { useEffect, useRef, useState } from 'react';
import { COURSE } from '../lib/course.js';
import { addDays, asDate, today } from '../lib/dates.js';
import { lessonScore, levelProgress, useStore } from '../lib/store.jsx';
import { supabase, cloudOn } from '../lib/supabase.js';
import { MobileTop, ProgressBar } from '../components/ui.jsx';

const METRICS = {
  c: { label: 'Coins', unit: 'coins' },
  r: { label: 'Rounds', unit: 'rounds finished' },
  w: { label: 'Words', unit: 'words reviewed' },
};
const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;

const PERIODS = [
  { id: 'all', label: 'All time' },
  { id: 'week', label: 'This week' },
  { id: 'today', label: 'Today' },
];

/** Your numbers by day, your progress, and everyone ranked by coins */
export default function Stats() {
  const { state, tmarks } = useStore();
  const t = today();
  const daily = state.daily || {};
  const sum = (from, f) => Object.entries(daily).filter(([k]) => k >= from).reduce((a, [, v]) => a + (v[f] || 0), 0);
  const last30 = Array.from({ length: 30 }, (_, i) => addDays(t, i - 29));
  const activeDays = last30.filter((k) => daily[k]).length;
  const streakNow = state.streak.last === t || state.streak.last === addDays(t, -1) ? state.streak.count : 0;
  const best = Math.max(state.bestStreak || 0, state.streak.count);

  const scores = Object.keys(state.progress)
    .map((k) => { const [lid, uid, l] = k.split(':'); return lessonScore(state, lid, uid, l, tmarks).main; })
    .filter((m) => m !== null && m !== '' && m !== undefined)
    .map(Number);
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '–';
  const words = Object.values(state.words);
  const due = words.filter((w) => w.due <= t).length;
  const mastered = words.filter((w) => w.box >= 4).length;

  return (
    <>
      <MobileTop />
      <h1>📊 Stats</h1>

      <div className="grid g4">
        <Tile emoji="☀️" label="Today" value={sum(t, 'c')} sub={`${n(sum(t, 'r'), 'round')} · ${n(sum(t, 'w'), 'word')}`} />
        <Tile emoji="📅" label="This week" value={sum(addDays(t, -6), 'c')} sub={`${n(sum(addDays(t, -6), 'r'), 'round')} · ${n(sum(addDays(t, -6), 'w'), 'word')}`} />
        <Tile emoji="🗓️" label="Last 30 days" value={sum(addDays(t, -29), 'c')} sub={`${n(activeDays, 'active day')}`} />
        <Tile emoji="🔥" label="Streak" value={streakNow} sub={`best ${n(best, 'day')}`} unit={streakNow === 1 ? 'day' : 'days'} />
      </div>
      <p className="muted small" style={{ margin: '6px 0 0' }}>Coins earned; total coins: 🪙 {state.coins}.</p>

      <ActivityChart daily={daily} />

      <div className="grid g2" style={{ marginTop: 16, alignItems: 'start' }}>
        <div className="card stack">
          <h2>Progress by level</h2>
          {COURSE.map((lv) => {
            const p = levelProgress(state, lv);
            return (
              <div key={lv.id}>
                <div className="row spread small"><b>{lv.name} <span className="muted">{lv.cefr}</span></b><span>{Math.round(p * 100)}%</span></div>
                <ProgressBar value={p} style={{ marginTop: 4 }} />
              </div>
            );
          })}
        </div>
        <div className="card stack">
          <h2>Results</h2>
          <div className="grid g2" style={{ gap: 10 }}>
            <Mini label="Lessons started" value={Object.keys(state.progress).length} />
            <Mini label="Average lesson mark" value={`${avg}/20`} />
            <Mini label="Lessons marked" value={scores.length} />
            <Mini label="Words in deck" value={words.length} />
            <Mini label="Words mastered" value={mastered} />
            <Mini label="Words due today" value={due} />
          </div>
        </div>
      </div>

      {cloudOn && <Leaderboard />}
    </>
  );
}

function Tile({ emoji, label, value, sub, unit = 'coins' }) {
  return (
    <div className="card stat">
      <span className="emoji" aria-hidden="true">{emoji}</span>
      <b>{value} <small className="muted" style={{ fontSize: '.8rem', fontWeight: 600 }}>{unit}</small></b>
      <span>{label}</span>
      <span className="small" style={{ fontWeight: 500 }}>{sub}</span>
    </div>
  );
}

const Mini = ({ label, value }) => (
  <div className="mini-stat"><b>{value}</b><span>{label}</span></div>
);

/** Columns per day for the last 30 days: coins, rounds or words (one series, so no legend) */
export function ActivityChart({ daily = {}, title = 'Last 30 days' }) {
  const [metric, setMetric] = useState('c');
  const [hover, setHover] = useState(null);
  // draw at the real width so text keeps its size on phones
  const wrap = useRef(null);
  const [W, setW] = useState(600);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const t = today();
  const days = Array.from({ length: 30 }, (_, i) => addDays(t, i - 29));
  const vals = days.map((k) => (daily[k] ? daily[k][metric] || 0 : 0));
  const max = Math.max(...vals);
  const top = niceMax(max);
  const H = 180;
  const pad = { l: 32, r: 6, t: 10, b: 22 };
  const slot = (W - pad.l - pad.r) / days.length;
  const bw = Math.max(3, Math.min(14, slot - 2));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const ticks = [0, top / 2, top];
  const fmt = (k) => asDate(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="row spread">
        <h2 style={{ margin: 0 }}>{title}</h2>
        <div className="seg" role="tablist" aria-label="What to show">
          {Object.entries(METRICS).map(([k, m]) => (
            <button key={k} type="button" role="tab" aria-selected={metric === k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>{m.label}</button>
          ))}
        </div>
      </div>
      <div className="chart-wrap" ref={wrap}>
        <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`${METRICS[metric].label} per day, last 30 days`} onMouseLeave={() => setHover(null)}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="grid-line" />
              <text x={pad.l - 6} y={y(v) + 4} className="axis-text" textAnchor="end">{Math.round(v)}</text>
            </g>
          ))}
          {days.map((k, i) => {
            const v = vals[i];
            const x = pad.l + i * slot + (slot - bw) / 2;
            const h = y(0) - y(v);
            return (
              <g key={k} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${fmt(k)}: ${v} ${METRICS[metric].unit}`}>
                <rect x={pad.l + i * slot} y={pad.t} width={slot} height={H - pad.t - pad.b} fill="transparent" />
                {v > 0 && <path d={barPath(x, y(0), bw, h)} className={`bar ${hover === i ? 'hot' : ''}`} />}
              </g>
            );
          })}
          {[0, 14, 29].map((i) => (
            <text key={i} x={pad.l + i * slot + slot / 2} y={H - 6} className="axis-text" textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}>
              {i === 29 ? 'Today' : fmt(days[i])}
            </text>
          ))}
        </svg>
        {hover !== null && (
          <div className="chart-tip" style={{ left: `${((pad.l + hover * slot + slot / 2) / W) * 100}%` }}>
            <b>{vals[hover]}</b> {METRICS[metric].unit}
            <br />
            <span className="muted">{hover === 29 ? 'Today' : fmt(days[hover])}</span>
          </div>
        )}
      </div>
      {max === 0 && <p className="muted small" style={{ margin: 0 }}>Nothing yet. Finish a round to see your first column.</p>}
      <details className="small" style={{ marginTop: 8 }}>
        <summary className="muted">Show as table</summary>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>Day</th><th className="num">Coins</th><th className="num">Rounds</th><th className="num">Words</th></tr></thead>
            <tbody>
              {[...days].reverse().filter((k) => daily[k]).map((k) => (
                <tr key={k}><td>{fmt(k)}</td><td className="num">{daily[k].c || 0}</td><td className="num">{daily[k].r || 0}</td><td className="num">{daily[k].w || 0}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** A column with a 4px rounded top and a square base */
function barPath(x, base, w, h) {
  const r = Math.min(4, h, w / 2);
  const top = base - h;
  return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + w - r} Q${x + w},${top} ${x + w},${top + r} V${base} Z`;
}

/** A round top for the axis that halves cleanly (4, 6, 8, 10, 20, 40…) */
function niceMax(v) {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v));
  let m = Math.ceil(v / step) * step;
  if ((m / step) % 2) m += step;
  return m;
}

function Leaderboard() {
  const [period, setPeriod] = useState('all');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const t = today();
    const since = period === 'all' ? null : period === 'week' ? addDays(t, -6) : t;
    setRows(null);
    supabase.rpc('leaderboard', { since }).then(({ data, error: e }) => {
      if (!alive) return;
      if (e) setError(e.message);
      else { setRows(data); setError(''); }
    });
    return () => { alive = false; };
  }, [period]);

  const yesterday = addDays(today(), -1);
  const me = rows?.findIndex((r) => r.is_me);

  return (
    <div className="card stack" style={{ marginTop: 16 }}>
      <div className="row spread">
        <h2 style={{ margin: 0 }}>🏆 Leaderboard</h2>
        <div className="seg" role="tablist" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={period === p.id} className={period === p.id ? 'on' : ''} onClick={() => setPeriod(p.id)}>{p.label}</button>
          ))}
        </div>
      </div>
      {rows && me >= 0 && <p className="small" style={{ margin: 0 }}>You are <b>#{me + 1}</b> of {rows.length} by coins {period === 'all' ? 'in total' : period === 'week' ? 'this week' : 'today'}.</p>}
      {error && <p className="small" style={{ color: 'var(--bad)' }}>Could not load the ranking: {error}</p>}
      {!rows && !error && <p className="muted">Loading…</p>}
      {rows && (
        <ol className="rank-list">
          {rows.map((r, i) => {
            const streak = r.streak_last >= yesterday ? r.streak : 0;
            return (
              <li key={r.user_id} className={r.is_me ? 'me' : ''}>
                <span className="rank">{i < 3 && r.coins > 0 ? ['🥇', '🥈', '🥉'][i] : `#${i + 1}`}</span>
                {r.avatar_url ? <img className="avatar sm" src={r.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="avatar sm">👤</span>}
                <span className="who">{r.name}{r.is_me && <span className="chip" style={{ marginLeft: 6 }}>You</span>}</span>
                {streak > 0 && <span className="small muted" title="Day streak">🔥 {streak}</span>}
                <b className="coins">🪙 {r.coins}</b>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
