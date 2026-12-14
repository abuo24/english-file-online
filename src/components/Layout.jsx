import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store.jsx';

const NAV = [
  { to: '/', label: 'Home', icon: '🏠', end: true },
  { to: '/levels', label: 'Lessons', icon: '📚', match: ['/levels', '/level/', '/unit/', '/lesson/'] },
  { to: '/words', label: 'Words', icon: '🧠' },
  { to: '/marks', label: 'Marks', icon: '⭐' },
  { to: '/sessions', label: '1-to-1', icon: '🎧' },
  { to: '/profile', label: 'Profile', icon: '👤', cls: 'nav-profile' },
];

export default function Layout() {
  const { state, toastMsg } = useStore();
  const { pathname } = useLocation();
  const main = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <aside className="sidebar">
        <NavLink className="brand" to="/">
          <span className="brand-mark">1:1</span>
          <span className="brand-name">
            One2One
            <br />
            <small>English</small>
          </span>
        </NavLink>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                [n.cls, isActive || n.match?.some((m) => pathname.startsWith(m)) ? 'active' : ''].filter(Boolean).join(' ')
              }
            >
              <span className="ico">{n.icon}</span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="coin-pill" title="Coins">
            <span>🪙</span>
            <b>{state.coins}</b>
          </div>
          <div className="coin-pill" title="Day streak">
            <span>🔥</span>
            <b>{state.streak.count}</b>
          </div>
        </div>
      </aside>

      <main className="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>

      <div className={`toast ${toastMsg.text ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg.text}
      </div>
    </>
  );
}
