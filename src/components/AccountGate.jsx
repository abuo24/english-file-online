import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { loadMarks, loadState, makeSaver } from '../lib/cloud.js';
import { cloudOn } from '../lib/supabase.js';
import { StoreProvider } from '../lib/store.jsx';

/** Without Supabase settings: the old one-person app. With them: sign in, then your own progress. */
export default function AccountGate({ children }) {
  const { session, user, profile, profileError, signOut } = useAuth();
  if (!cloudOn) return <StoreProvider>{children}</StoreProvider>;
  if (session === undefined) return <Splash text="Loading…" />;
  if (!session) return <Login />;
  if (profileError) return <Splash text={`Could not load your account: ${profileError}`} action={<button type="button" className="btn ghost" onClick={signOut}>Sign out</button>} />;
  if (!profile) return <Splash text="Loading your account…" />;
  if (profile.blocked) {
    return (
      <Splash
        text="Your account is blocked. Please contact your teacher."
        action={<button type="button" className="btn ghost" onClick={signOut}>Sign out</button>}
      />
    );
  }
  return <CloudStore key={user.id} user={user}>{children}</CloudStore>;
}

function CloudStore({ user, children }) {
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState('');
  const [tmarks, setTmarks] = useState({});
  const [sync, setSync] = useState('saved');
  const saver = useMemo(() => makeSaver(user.id, setSync), [user.id]);

  // the user object changes when the login token refreshes; load only once per account
  const userRef = useRef(user);
  useEffect(() => {
    let alive = true;
    Promise.all([loadState(userRef.current), loadMarks(userRef.current.id)])
      .then(([s, m]) => { if (alive) { setInitial(s); setTmarks(m); } })
      .catch((e) => alive && setError(e.message || String(e)));
    return () => { alive = false; };
  }, [saver]);
  useEffect(() => () => { saver.flush(); }, [saver]);

  // send unsaved changes when you leave the tab; get new teacher marks when you come back
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') saver.flush();
      else loadMarks(user.id).then(setTmarks).catch(() => {});
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [user.id, saver]);

  // the first render after loading is the saved state itself: no need to send it back
  const refreshMarks = useCallback(() => loadMarks(user.id).then(setTmarks).catch(() => {}), [user.id]);
  const first = useRef(true);
  const persist = useCallback((s) => {
    if (first.current) { first.current = false; return; }
    saver.save(s);
  }, [saver]);

  if (error) return <Splash text={`Could not load your progress: ${error}`} action={<button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button>} />;
  if (!initial) return <Splash text="Loading your progress…" />;
  return <StoreProvider initial={initial} persist={persist} tmarks={tmarks} sync={sync} refreshMarks={refreshMarks}>{children}</StoreProvider>;
}

function Login() {
  const { signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    setBusy(true);
    const { error } = await signIn();
    if (error) { setErr(error.message); setBusy(false); }
  };
  return (
    <div className="auth-wrap">
      <div className="card stack auth-card">
        <div className="brand auth-brand">
          <span className="brand-mark">1:1</span>
          <span className="brand-name">One2One<br /><small>English</small></span>
        </div>
        <h1 style={{ textAlign: 'center' }}>Welcome!</h1>
        <p className="muted" style={{ textAlign: 'center' }}>Sign in to save your lessons, marks and words, and to see them on any device.</p>
        <button type="button" className="btn google-btn" onClick={go} disabled={busy}>
          <GoogleIcon /> {busy ? 'Opening Google…' : 'Continue with Google'}
        </button>
        {err && <p className="small" style={{ color: 'var(--bad)', textAlign: 'center' }}>{err}</p>}
      </div>
    </div>
  );
}

function Splash({ text, action = null }) {
  return (
    <div className="auth-wrap">
      <div className="card stack auth-card" style={{ textAlign: 'center' }}>
        <span className="brand-mark" style={{ margin: '0 auto' }}>1:1</span>
        <p>{text}</p>
        {action}
      </div>
    </div>
  );
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
