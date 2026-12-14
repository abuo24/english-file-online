import { Link } from 'react-router-dom';
import { COURSE, grade } from '../lib/course.js';
import { ROUND_META, getUnits, lessonPath } from '../lib/units.js';
import { lessonScore, roundPct, unitProgress, unitScore, useStore } from '../lib/store.jsx';
import { Empty, MobileTop, Stars, unitLabel } from '../components/ui.jsx';

export default function Marks() {
  const { state, tmarks } = useStore();
  const levels = COURSE.map((lv) => ({
    lv,
    rows: getUnits(lv)
      .map((u) => ({ u, score: unitScore(state, lv.id, u) }))
      .filter((x) => x.score != null || x.u.lessons.some((l) => { const m = lessonScore(state, lv.id, x.u.uid, l.id, tmarks).main; return m != null && m !== ''; })),
  })).filter((x) => x.rows.length);

  return (
    <>
      <MobileTop />
      <h1>My marks</h1>
      <p className="muted">Average of your best scores in each unit. Lesson scores are out of 20 (Translate /12 + Text B /8) with the bonus out of 4. ★ 40%+ · ★★ 70%+ · ★★★ 90%+</p>
      {levels.length === 0 && (
        <div className="card">
          <Empty icon="⭐"><p>No marks yet. Finish an exercise or test to see it here.</p></Empty>
        </div>
      )}
      {levels.map(({ lv, rows }) => (
        <div className="card stack" style={{ marginTop: 16 }} key={lv.id}>
          <h2>{lv.name}</h2>
          {rows.map(({ u, score }) => {
            const g = grade(score ?? 0);
            const tests = u.lessons.flatMap((l) =>
              l.rounds
                .map((r) => ({ l, r, v: roundPct(state, lv.id, u.uid, l.id, r) }))
                .filter((x) => typeof x.v === 'number'),
            );
            const lessonMarks = u.type === 'file'
              ? u.lessons.map((l) => ({ l, s: lessonScore(state, lv.id, u.uid, l.id, tmarks) })).filter((x) => x.s.main != null && x.s.main !== '')
              : [];
            return (
              <div className="mark-row" key={u.uid}>
                <span className="mark" style={{ background: score == null ? 'var(--muted)' : g.c }}>{score ?? '–'}</span>
                <span style={{ flex: 1 }}>
                  <Link to={`/unit/${lv.id}/${u.uid}`}><b>{unitLabel(u)}: {u.title}</b></Link>
                  <span className="row small muted" style={{ gap: 8, marginTop: 4 }}>
                    <Stars pct={score} /> {Math.round(unitProgress(state, lv.id, u) * 100)}% of unit done
                  </span>
                  {lessonMarks.length > 0 && (
                    <span className="test-chips">
                      {lessonMarks.map(({ l, s }) => (
                        <Link key={l.id} className="chip" to={lessonPath(lv, u, l)}>
                          {l.code}: {s.main}/20{s.bonus != null && s.bonus !== '' ? ` · ${s.bonus}/4` : ''}{s.teacher ? ' 🧑‍🏫' : ''}
                        </Link>
                      ))}
                    </span>
                  )}
                  <span className="test-chips">
                    {tests.map(({ l, r, v }) => (
                      <Link key={l.id + r} className="chip grey" to={lessonPath(lv, u, l, r)}>
                        {l.id !== 'main' && `${l.code} `}{ROUND_META[r].label}: {v}%
                      </Link>
                    ))}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
