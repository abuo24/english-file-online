import { Link } from 'react-router-dom';
import { COURSE, getLevel } from '../lib/course.js';
import { getUnits, lessonPath } from '../lib/units.js';
import { today } from '../lib/dates.js';
import { dueWords, levelProgress, nextLesson, unitProgress, useStore } from '../lib/store.jsx';
import { LevelCard, MobileTop, SessionRow, unitLabel } from '../components/ui.jsx';
import { UnitCard } from './LevelMap.jsx';

export default function Home() {
  const { state } = useStore();
  const lv = getLevel(state.levelId) || COURSE[0];
  const { unit, lesson } = nextLesson(state, lv);
  const unitsDone = COURSE.reduce((a, l) => a + getUnits(l).filter((u) => unitProgress(state, l.id, u) === 1).length, 0);
  const upcoming = state.sessions
    .filter((s) => s.date >= today())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const due = dueWords(state).length;

  return (
    <>
      <MobileTop />
      <section className="hero">
        <h1>{state.name ? `Hi, ${state.name}!` : 'Welcome!'} 👋</h1>
        <p>{lv.name} · {lv.cefr} · {Math.round(levelProgress(state, lv) * 100)}% of the course done</p>
        <Link className="btn" to={lessonPath(lv, unit, lesson)}>
          ▶ Continue: {lesson.code} · {unit.type === 'file' ? lesson.title : unit.title}
        </Link>
        <div className="hero-sub small">{unitLabel(unit)}: {unit.title}</div>
      </section>

      <div className="grid g4" style={{ marginTop: 16 }}>
        <Stat emoji="🪙" value={state.coins} label="Coins" />
        <Stat emoji="🔥" value={state.streak.count} label="Day streak" />
        <Stat emoji="🧠" value={Object.keys(state.words).length} label="Words saved" />
        <Stat emoji="✅" value={unitsDone} label="Units finished" />
      </div>

      <div className="grid g2" style={{ marginTop: 16 }}>
        <div className="card stack">
          <div className="row spread">
            <h2>Next 1-to-1 lesson</h2>
            <Link className="btn sm ghost" to="/sessions">All</Link>
          </div>
          {upcoming ? (
            <SessionRow s={upcoming} />
          ) : (
            <>
              <p className="muted">No lesson planned yet.</p>
              <Link className="btn sm" to="/sessions">+ Plan a lesson</Link>
            </>
          )}
        </div>
        <div className="card stack">
          <div className="row spread">
            <h2>Word review</h2>
            <Link className="btn sm ghost" to="/words">Open</Link>
          </div>
          <p className="muted">
            {due ? (
              <><b style={{ color: 'var(--ink)' }}>{due}</b> word{due > 1 ? 's are' : ' is'} ready to review today.</>
            ) : (
              'Nothing due. Learn the vocabulary in a lesson to fill your deck.'
            )}
          </p>
          {due > 0 && <Link className="btn sm" to="/words">Review now</Link>}
        </div>
      </div>

      <h2 style={{ margin: '26px 0 12px' }}>Up next</h2>
      <div className="grid g3">
        <UnitCard lv={lv} unit={unit} />
        <LevelCard lv={lv} />
      </div>
    </>
  );
}

function Stat({ emoji, value, label }) {
  return (
    <div className="card stat">
      <span className="emoji">{emoji}</span>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
