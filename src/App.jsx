import { HashRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import Unit from './pages/Unit.jsx';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import AccountGate from './components/AccountGate.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Levels from './pages/Levels.jsx';
import LevelMap from './pages/LevelMap.jsx';
import Lesson from './pages/Lesson.jsx';
import Words from './pages/Words.jsx';
import Marks from './pages/Marks.jsx';
import Sessions from './pages/Sessions.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import Admin from './pages/Admin.jsx';
import Stats from './pages/Stats.jsx';
import AdminStudent from './pages/AdminStudent.jsx';

/** Links from the first version (#/lesson/level/0) go to the matching File */
function OldLessonLink() {
  const { levelId, fileIdx } = useParams();
  return <Navigate to={`/unit/${levelId}/f${Number(fileIdx) + 1}`} replace />;
}

/** The Admin pages are for admins only (the database checks this too) */
function AdminOnly({ children }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <NotFound />;
}

// HashRouter keeps links working on any static host (no server rewrites needed)
export default function App() {
  return (
    <AuthProvider>
      <AccountGate>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="levels" element={<Levels />} />
            <Route path="level/:levelId" element={<LevelMap />} />
            <Route path="unit/:levelId/:unitId" element={<Unit />} />
            <Route path="unit/:levelId/:unitId/:lessonId/:round?" element={<Lesson />} />
            <Route path="lesson/:levelId/:fileIdx/*" element={<OldLessonLink />} />
            <Route path="words" element={<Words />} />
            <Route path="marks" element={<Marks />} />
            <Route path="stats" element={<Stats />} />
            <Route path="sessions" element={<Sessions />} />
            <Route path="profile" element={<Profile />} />
            <Route path="admin" element={<AdminOnly><Admin /></AdminOnly>} />
            <Route path="admin/:userId" element={<AdminOnly><AdminStudent /></AdminOnly>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
      </AccountGate>
    </AuthProvider>
  );
}
