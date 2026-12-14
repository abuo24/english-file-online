import { COURSE } from '../lib/course.js';
import { LevelCard, MobileTop } from '../components/ui.jsx';

export default function Levels() {
  return (
    <>
      <MobileTop />
      <h1>English File 4th edition</h1>
      <p className="muted">Pick a level. Your current level has a dark outline; you can change it on the level page.</p>
      <div className="grid g3 levels-grid">
        {COURSE.map((lv) => (
          <LevelCard key={lv.id} lv={lv} />
        ))}
      </div>
    </>
  );
}
