import { supabase } from './supabase.js';
import { marksMap } from './cloud.js';
import { fromSaved, lessonScore } from './store.jsx';
import { getLevel } from './course.js';

const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

/** Every student with their progress and marks (the database lets only admins read other people's rows) */
export async function loadStudents() {
  const [profiles, states, marks] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at').then(must),
    supabase.from('user_state').select('user_id, state, updated_at').then(must),
    supabase.from('marks').select('user_id, lesson_key, main, bonus, comment').then(must),
  ]);
  return profiles.map((p) => {
    const row = states.find((s) => s.user_id === p.id);
    return withSummary(p, row, marks.filter((m) => m.user_id === p.id));
  });
}

export async function loadStudent(id) {
  const [profile, row, marks] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle().then(must),
    supabase.from('user_state').select('state, updated_at').eq('user_id', id).maybeSingle().then(must),
    supabase.from('marks').select('lesson_key, main, bonus, comment').eq('user_id', id).then(must),
  ]);
  return profile ? withSummary(profile, row, marks) : null;
}

function withSummary(profile, row, markRows) {
  const state = fromSaved(row?.state);
  const tmarks = marksMap(markRows);
  const keys = new Set([...Object.keys(state.progress), ...Object.keys(tmarks)]);
  const scores = [...keys]
    .map((k) => { const [lid, uid, lessonId] = k.split(':'); return lessonScore(state, lid, uid, lessonId, tmarks).main; })
    .filter((m) => m !== null && m !== '' && m !== undefined);
  return {
    profile,
    state,
    tmarks,
    lastActive: row?.updated_at || null,
    level: getLevel(state.levelId),
    lessons: Object.keys(state.progress).length,
    avg: scores.length ? Math.round((scores.reduce((a, b) => a + Number(b), 0) / scores.length) * 10) / 10 : null,
    marked: markRows.length,
  };
}

export const setBlocked = (id, blocked) => supabase.from('profiles').update({ blocked }).eq('id', id).then(must);

export const deleteStudent = (id) => supabase.rpc('admin_delete_user', { uid: id }).then(must);

const num = (v, max) => (v === '' || v === null || v === undefined ? null : Math.max(0, Math.min(max, Math.round(Number(v)) || 0)));

/** Saves (or with nothing in it, removes) a teacher's mark for one lesson */
export async function saveMark(userId, lessonKey, { main, bonus, comment }) {
  const m = num(main, 20);
  const b = num(bonus, 4);
  const c = (comment || '').trim();
  if (m === null && b === null && !c) {
    await supabase.from('marks').delete().eq('user_id', userId).eq('lesson_key', lessonKey).then(must);
    return null;
  }
  await supabase
    .from('marks')
    .upsert({ user_id: userId, lesson_key: lessonKey, main: m, bonus: b, comment: c, updated_at: new Date().toISOString() })
    .then(must);
  return { main: m ?? '', bonus: b ?? '', comment: c };
}

export function ago(iso) {
  if (!iso) return 'never';
  const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} d ago` : new Date(iso).toLocaleDateString();
}
