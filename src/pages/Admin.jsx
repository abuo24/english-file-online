import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { ago, deleteStudent, loadStudents, setBlocked } from '../lib/admin.js';
import { useStore } from '../lib/store.jsx';
import { MobileTop } from '../components/ui.jsx';

/** Admin: every student, their level and results; block or delete them */
export default function Admin() {
  const { user } = useAuth();
  const { toast } = useStore();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  const load = useCallback(() => {
    loadStudents().then((l) => { setList(l); setError(''); }).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const block = async (s) => {
    const next = !s.profile.blocked;
    if (next && !window.confirm(`Block ${s.profile.email}? They will not be able to use the site until you unblock them.`)) return;
    try {
      await setBlocked(s.profile.id, next);
      toast(next ? 'Blocked' : 'Unblocked');
      load();
    } catch (e) { toast(e.message); }
  };
  const remove = async (s) => {
    if (!window.confirm(`Delete ${s.profile.email}?\n\nTheir account, progress, answers and marks will be deleted for ever. This cannot be undone.`)) return;
    try {
      await deleteStudent(s.profile.id);
      toast('Deleted');
      load();
    } catch (e) { toast(e.message); }
  };

  const shown = (list || []).filter((s) =>
    `${s.profile.full_name} ${s.profile.email} ${s.state.name}`.toLowerCase().includes(q.trim().toLowerCase()));
  const week = (list || []).filter((s) => s.lastActive && Date.now() - Date.parse(s.lastActive) < 7 * 864e5).length;

  return (
    <>
      <MobileTop />
      <h1>🛡️ Admin</h1>
      <p className="muted">
        {list ? `${list.length} ${list.length === 1 ? 'person' : 'people'} · ${week} active this week` : 'Loading…'}
      </p>
      {error && <div className="card" style={{ color: 'var(--bad)' }}>Could not load students: {error}</div>}

      {list && (
        <div className="card stack">
          <div className="row spread">
            <input className="search" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="button" className="btn sm ghost" onClick={load}>↻ Refresh</button>
          </div>
          <div className="table-wrap">
            <table className="admin-table stack-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Level</th>
                  <th className="num">Lessons</th>
                  <th className="num">Avg /20</th>
                  <th className="num">Coins</th>
                  <th>Last active</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => {
                  const p = s.profile;
                  const me = p.id === user?.id;
                  return (
                    <tr key={p.id} className={p.blocked ? 'blocked' : ''}>
                      <td className="lead">
                        <Link to={`/admin/${p.id}`} className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                          {p.avatar_url ? <img className="avatar sm" src={p.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="avatar sm">👤</span>}
                          <span>
                            <b>{p.full_name || s.state.name || 'No name'}</b>
                            {p.role === 'admin' && <> <span className="chip">Admin</span></>}
                            {p.blocked && <> <span className="chip" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }}>Blocked</span></>}
                            <br />
                            <span className="small muted">{p.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td data-label="Level">{s.level?.name || '–'}</td>
                      <td className="num" data-label="Lessons">{s.lessons}</td>
                      <td className="num" data-label="Avg /20">{s.avg ?? '–'}</td>
                      <td className="num" data-label="Coins">🪙 {s.state.coins} · 🔥 {s.state.streak.count}</td>
                      <td className="small" data-label="Last active">{ago(s.lastActive)}</td>
                      <td className="num actions">
                        <span className="row" style={{ gap: 6, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                          <Link className="btn sm" to={`/admin/${p.id}`}>Open</Link>
                          {!me && <button type="button" className="btn sm ghost" onClick={() => block(s)}>{p.blocked ? 'Unblock' : 'Block'}</button>}
                          {!me && <button type="button" className="btn sm bad" onClick={() => remove(s)} aria-label={`Delete ${p.email}`}>🗑</button>}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={7} className="muted">No one found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
