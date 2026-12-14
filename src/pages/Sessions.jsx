import { COURSE, getLevel } from '../lib/course.js';
import { getUnits } from '../lib/units.js';
import { today } from '../lib/dates.js';
import { nextLesson, useStore } from '../lib/store.jsx';
import { MobileTop, SessionRow, unitLabel } from '../components/ui.jsx';

export default function Sessions() {
  const { state, update, toast } = useStore();
  const list = state.sessions.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = list.filter((s) => s.date >= today());
  const past = list.filter((s) => s.date < today()).reverse();
  const lv = getLevel(state.levelId) || COURSE[0];
  const defaultUnit = `${lv.id}:${nextLesson(state, lv).unit.uid}`;

  const submit = (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.currentTarget));
    const [lid, uid] = (fd.unit || '').split(':');
    update((d) => {
      d.sessions.push({
        id: Date.now().toString(36),
        date: fd.date,
        time: fd.time,
        topic: fd.topic.trim(),
        teacher: fd.teacher.trim(),
        link: fd.link.trim(),
        notes: fd.notes.trim(),
        lid: lid || '',
        uid: uid || '',
      });
    });
    e.currentTarget.reset();
    toast('Lesson added');
  };

  const remove = (id) => {
    if (!window.confirm('Delete this lesson?')) return;
    update((d) => {
      d.sessions = d.sessions.filter((s) => s.id !== id);
    });
  };

  return (
    <>
      <MobileTop />
      <h1>1-to-1 lessons</h1>
      <p className="muted">Plan your private lessons, link each one to a unit and keep the call link in one place.</p>
      <div className="grid g2" style={{ alignItems: 'start', marginTop: 12 }}>
        <form className="card stack" onSubmit={submit}>
          <h2>Plan a lesson</h2>
          <div className="grid g2" style={{ gap: 12 }}>
            <label className="field">
              Date
              <input type="date" name="date" required defaultValue={today()} />
            </label>
            <label className="field">
              Time
              <input type="time" name="time" required defaultValue="18:00" />
            </label>
          </div>
          <label className="field">
            Topic
            <input name="topic" placeholder="e.g. Speaking practice + past simple" />
          </label>
          <label className="field">
            Teacher
            <input name="teacher" placeholder="Teacher's name" />
          </label>
          <label className="field">
            Unit
            <select name="unit" defaultValue={defaultUnit} key={defaultUnit}>
              <option value="">None</option>
              {COURSE.map((l) => (
                <optgroup label={l.name} key={l.id}>
                  {getUnits(l).map((u) => (
                    <option value={`${l.id}:${u.uid}`} key={u.uid}>
                      {unitLabel(u)}: {u.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="field">
            Call link (Zoom, Meet, Telegram…)
            <input name="link" type="url" placeholder="https://" />
          </label>
          <label className="field">
            Notes
            <textarea name="notes" rows={3} placeholder="What to prepare" />
          </label>
          <button className="btn" type="submit">+ Add lesson</button>
        </form>

        <div className="stack">
          <div className="card">
            <h2>Upcoming ({upcoming.length})</h2>
            {upcoming.length ? upcoming.map((s) => <SessionRow key={s.id} s={s} onDelete={remove} />) : <p className="muted">Nothing planned.</p>}
          </div>
          <div className="card">
            <h2>Past ({past.length})</h2>
            {past.length ? past.map((s) => <SessionRow key={s.id} s={s} onDelete={remove} />) : <p className="muted">No past lessons yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
