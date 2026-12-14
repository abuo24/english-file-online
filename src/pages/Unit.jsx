import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLevel } from '../lib/course.js';
import { ROUND_META, UNIT_TYPES, getUnit, getUnits, lessonPath } from '../lib/units.js';
import { lessonProgress, lkey, roundDone, unitProgress, unitScore, useStore } from '../lib/store.jsx';
import { MobileTop, ProgressBar, SceneArt, Stars, unitBackground, unitLabel } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

export default function Unit() {
  const { levelId, unitId } = useParams();
  const { state } = useStore();
  const lv = getLevel(levelId);
  const unit = lv && getUnit(lv, unitId);
  if (!unit) return <NotFound />;

  const units = getUnits(lv);
  const idx = units.indexOf(unit);
  const prev = units[idx - 1];
  const next = units[idx + 1];

  return (
    <>
      <MobileTop />
      <Link className="back" to={`/level/${lv.id}`}>← {lv.name} map</Link>

      <div className={`unit-head scene unit-${unit.type}`} style={{ background: unitBackground(unit) }}>
        {unit.type === 'file' && <SceneArt i={unit.n - 1} />}
        {unit.type !== 'file' && <span className="unit-art" aria-hidden="true">{UNIT_TYPES[unit.type].icon}</span>}
        <div className="content">
          <div className="file-no">{lv.name} · {unitLabel(unit)}</div>
          <h1>{unit.title}</h1>
          <div className="meta">{unit.subtitle}</div>
        </div>
        <span className="card-foot">
          <Stars pct={unitScore(state, lv.id, unit)} light />
          <span className="done-badge part">{Math.round(unitProgress(state, lv.id, unit) * 100)}%</span>
        </span>
      </div>

      <h2 style={{ margin: '22px 0 12px' }}>{unit.lessons.length > 1 ? 'Lessons' : 'Lesson'}</h2>
      <div className="lesson-list">
        {unit.lessons.map((l) => {
          const lp = lessonProgress(state, lv.id, unit, l);
          return (
            <Link key={l.id} className="lesson-card card" to={lessonPath(lv, unit, l)}>
              <span className={`lesson-code ${lp === 1 ? 'done' : ''}`}>{lp === 1 ? '✓' : l.code}</span>
              <span className="lesson-body">
                <b>{l.title}</b>
                <span className="muted small">{l.sub}</span>
                <span className="round-icons">
                  {l.rounds.map((r) => (
                    <span key={r} className={roundDone(state, lv.id, unit.uid, l.id, r) ? 'on' : ''} title={ROUND_META[r].label}>
                      {ROUND_META[r].icon}
                    </span>
                  ))}
                </span>
                <ProgressBar value={lp} />
              </span>
              <span className="lesson-go" aria-hidden="true">›</span>
            </Link>
          );
        })}
      </div>

      <UnitNotes key={lkey(lv.id, unit.uid, 'notes')} lid={lv.id} uid={unit.uid} />

      <div className="row spread" style={{ marginTop: 16 }}>
        {prev ? <Link className="btn ghost" to={`/unit/${lv.id}/${prev.uid}`}>← {unitLabel(prev)}</Link> : <span />}
        {next && <Link className="btn" to={`/unit/${lv.id}/${next.uid}`}>{unitLabel(next)} →</Link>}
      </div>
    </>
  );
}

function UnitNotes({ lid, uid }) {
  const { state, update, toast } = useStore();
  const key = `${lid}:${uid}`;
  const [text, setText] = useState(state.notes[key] || '');
  return (
    <details className="card notes-card" open={!!text}>
      <summary><b>🗒️ 1-to-1 lesson notes</b> <span className="muted small">new words, mistakes, next steps</span></summary>
      <label className="field" style={{ marginTop: 12 }}>
        <textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 12 Dec: practised present simple questions. Mistakes: 'He don't like' → 'He doesn't like'…"
        />
      </label>
      <button
        type="button"
        className="btn sm"
        style={{ marginTop: 10 }}
        onClick={() => {
          update((d) => { d.notes[key] = text; });
          toast('Notes saved');
        }}
      >
        Save notes
      </button>
    </details>
  );
}
