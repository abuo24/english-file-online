import { Link, useParams } from 'react-router-dom';
import { getLevel } from '../lib/course.js';
import { UNIT_TYPES, getUnits } from '../lib/units.js';
import { lessonProgress, levelProgress, unitProgress, unitScore, useStore } from '../lib/store.jsx';
import { MobileTop, ProgressBar, SceneArt, Stars, unitBackground, unitLabel } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

export default function LevelMap() {
  const { levelId } = useParams();
  const { state, update, toast } = useStore();
  const lv = getLevel(levelId);
  if (!lv) return <NotFound />;
  const units = getUnits(lv);
  const view = state.unitsView === 'cards' ? 'cards' : 'map';

  const setLevel = () => {
    update((d) => { d.levelId = lv.id; });
    toast('Level updated');
  };
  const setView = (v) => update((d) => { d.unitsView = v; });

  return (
    <>
      <MobileTop />
      <Link className="back" to="/levels">← All levels</Link>
      <div className="row spread">
        <div>
          <h1>{lv.name} <span className="chip">{lv.cefr}</span></h1>
          <p className="muted" style={{ margin: 0 }}>{lv.about}</p>
        </div>
        {lv.id === state.levelId ? (
          <span className="chip ok">✓ My level</span>
        ) : (
          <button type="button" className="btn sm ghost" onClick={setLevel}>Make this my level</button>
        )}
      </div>

      <div className="row spread" style={{ margin: '16px 0 6px' }}>
        <div className="legend small muted">
          {Object.entries(UNIT_TYPES).map(([k, t]) => (
            <span key={k}>{t.icon} {t.label}</span>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Units view">
          <button type="button" className={view === 'map' ? 'on' : ''} aria-pressed={view === 'map'} onClick={() => setView('map')}>🗺️ Map</button>
          <button type="button" className={view === 'cards' ? 'on' : ''} aria-pressed={view === 'cards'} onClick={() => setView('cards')}>▦ Cards</button>
        </div>
      </div>
      <ProgressBar value={levelProgress(state, lv)} />

      {view === 'map' ? (
        <div className="map">
          {units.map((u) => (
            <div className={`map-node node-${u.type}`} key={u.uid}>
              <UnitCard lv={lv} unit={u} />
            </div>
          ))}
        </div>
      ) : (
        <div className="unit-grid">
          {units.map((u) => (
            <UnitCard key={u.uid} lv={lv} unit={u} />
          ))}
        </div>
      )}
    </>
  );
}

export function UnitCard({ lv, unit }) {
  const { state } = useStore();
  const p = unitProgress(state, lv.id, unit);
  const score = unitScore(state, lv.id, unit);
  return (
    <Link className={`scene unit-${unit.type}`} to={`/unit/${lv.id}/${unit.uid}`} style={{ background: unitBackground(unit) }}>
      {unit.type === 'file' && <SceneArt i={unit.n - 1} />}
      {unit.type !== 'file' && <span className="unit-art" aria-hidden="true">{UNIT_TYPES[unit.type].icon}</span>}
      <div className="content">
        <div className="file-no">{unitLabel(unit)}</div>
        <h3>{unit.title}</h3>
        {unit.type === 'file' ? (
          <div className="lesson-pills">
            {unit.lessons.map((l) => {
              const lp = lessonProgress(state, lv.id, unit, l);
              return (
                <span key={l.id} className={`pill ${lp === 1 ? 'done' : lp > 0 ? 'half' : ''}`} title={`${l.code} ${l.title}`}>
                  {l.code}
                </span>
              );
            })}
          </div>
        ) : (
          <span className="meta">{unit.subtitle}</span>
        )}
      </div>
      <span className="card-foot">
        <Stars pct={score} light />
        {p === 1 ? <span className="done-badge">✓ Done</span> : p > 0 ? <span className="done-badge part">{Math.round(p * 100)}%</span> : null}
      </span>
    </Link>
  );
}
