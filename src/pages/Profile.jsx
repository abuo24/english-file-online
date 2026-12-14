import { COURSE } from '../lib/course.js';
import { today } from '../lib/dates.js';
import { blankState, useStore } from '../lib/store.jsx';
import { useAuth } from '../lib/auth.jsx';
import { cloudOn } from '../lib/supabase.js';
import { MobileTop } from '../components/ui.jsx';
import defaultMistakes from '../data/my-mistakes.js';

export default function Profile() {
  const { state, update, replace, toast } = useStore();
  const { user, profile, isAdmin, signOut } = useAuth();

  const save = (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    update((d) => {
      d.name = String(fd.get('name')).trim();
      d.levelId = fd.get('level');
      d.dark = fd.get('dark') === 'on';
    });
    toast('Saved');
  };

  const exportData = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = `one2one-english-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const d = JSON.parse(await file.text());
      if (typeof d !== 'object' || !d || !d.progress) throw new Error('not a backup');
      replace(d);
      toast('Progress imported');
    } catch {
      toast('That file is not a One2One backup');
    }
  };

  const reset = () => {
    if (window.confirm(`Delete all progress, words, notes and lessons ${cloudOn ? 'in your account' : 'on this device'}? This cannot be undone.`)) {
      replace(blankState());
      toast('Progress reset');
    }
  };

  return (
    <>
      <MobileTop />
      <h1>Profile &amp; settings</h1>
      {user && (
        <div className="card row spread" style={{ marginBottom: 16 }}>
          <span className="row" style={{ gap: 12 }}>
            {profile?.avatar_url ? <img className="avatar" src={profile.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="avatar">👤</span>}
            <span>
              <b>{profile?.full_name || state.name || 'Signed in'}</b> {isAdmin && <span className="chip">🛡️ Admin</span>}
              <br />
              <span className="small muted">{user.email}</span>
            </span>
          </span>
          <button type="button" className="btn ghost" onClick={signOut}>Sign out</button>
        </div>
      )}
      <div className="grid g2" style={{ alignItems: 'start' }}>
        {/* key remounts the form after an import or reset so it shows the new values */}
        <form className="card stack" onSubmit={save} key={`${state.name}|${state.levelId}|${state.dark}`}>
          <label className="field">
            Your name
            <input name="name" defaultValue={state.name} placeholder="Name" />
          </label>
          <label className="field">
            My level
            <select name="level" defaultValue={state.levelId}>
              {COURSE.map((l) => (
                <option value={l.id} key={l.id}>
                  {l.name} ({l.cefr})
                </option>
              ))}
            </select>
          </label>
          <label className="row">
            <input type="checkbox" name="dark" defaultChecked={state.dark} /> Dark mode
          </label>
          <button className="btn" type="submit">Save</button>
        </form>

        <div className="card stack">
          <h2>Back up progress</h2>
          <p className="muted small">{cloudOn ? 'Progress is saved to your account, so you see it on every device. Export makes a backup file.' : 'Progress is saved in this browser only. Export it to move to another device.'}</p>
          <div className="row">
            <button type="button" className="btn ghost" onClick={exportData}>⬇ Export</button>
            <label className="btn ghost" style={{ cursor: 'pointer' }}>
              ⬆ Import
              <input type="file" accept="application/json" hidden onChange={importData} />
            </label>
          </div>
          <hr className="divider" />
          <button type="button" className="btn bad" onClick={reset}>Reset all progress</button>
        </div>
      </div>

      <form
        className="card stack"
        style={{ marginTop: 16 }}
        key={(state.myMistakes || []).join('|')}
        onSubmit={(e) => {
          e.preventDefault();
          const list = String(new FormData(e.currentTarget).get('mistakes')).split('\n').map((x) => x.trim()).filter(Boolean);
          update((d) => { d.myMistakes = list.length ? list : null; });
          toast('Saved');
        }}
      >
        <h2>My recurring mistakes</h2>
        <p className="muted small" style={{ margin: 0 }}>One per line. They are shown as a checklist above every translation task.</p>
        <textarea name="mistakes" rows={10} defaultValue={(state.myMistakes || defaultMistakes).join('\n')} />
        <div className="row">
          <button className="btn" type="submit">Save</button>
          <button className="btn ghost" type="button" onClick={() => { update((d) => { d.myMistakes = null; }); toast('Back to the default list'); }}>Use default list</button>
        </div>
      </form>
    </>
  );
}
