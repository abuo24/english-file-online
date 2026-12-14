import { supabase } from './supabase.js';
import { KEY } from './store.jsx';

const cacheKey = (uid) => `${KEY}:${uid}`;
const readCache = (uid) => {
  try { return JSON.parse(localStorage.getItem(cacheKey(uid)) || 'null'); } catch { return null; }
};

/** Marks from the table → { "levelId:unitId:lessonId": { main, bonus, comment } } */
export const marksMap = (rows = []) =>
  Object.fromEntries(rows.map((r) => [r.lesson_key, { main: r.main ?? '', bonus: r.bonus ?? '', comment: r.comment || '' }]));

export async function loadMarks(uid) {
  const { data, error } = await supabase.from('marks').select('lesson_key, main, bonus, comment').eq('user_id', uid);
  if (error) throw error;
  return marksMap(data);
}

const push = (uid, state) =>
  supabase.from('user_state').upsert({ user_id: uid, state, updated_at: new Date().toISOString() });

/** Your progress from the database. The first time, this browser's progress moves into your account. */
export async function loadState(user) {
  const { data: row, error } = await supabase.from('user_state').select('state, updated_at').eq('user_id', user.id).maybeSingle();
  if (error) throw error;

  // changes this browser made but could not send yet (closed the tab, no internet) win if they are newer
  const cache = readCache(user.id);
  if (row && cache?.dirty && cache.at > Date.parse(row.updated_at)) {
    await push(user.id, cache.state);
    return cache.state;
  }
  if (row) return row.state;

  const old = localStorage.getItem(KEY);
  let state = {};
  try { state = old ? JSON.parse(old) : {}; } catch { /* broken old save: start fresh */ }
  if (!state.name) state.name = user.user_metadata?.full_name || user.user_metadata?.name || '';
  const { error: e2 } = await push(user.id, state);
  if (e2) throw e2;
  if (old) localStorage.removeItem(KEY); // only the first account on this browser gets it
  return state;
}

/** Saves the state a moment after the last change; keeps a copy in this browser until it is sent */
export function makeSaver(uid, onStatus) {
  let timer;
  let latest = null;
  let at = 0;

  const send = async () => {
    clearTimeout(timer);
    if (!latest) return;
    const state = latest;
    const sentAt = at;
    latest = null;
    onStatus('saving');
    const { error } = await push(uid, state);
    if (error) {
      if (!latest) { latest = state; at = sentAt; }
      onStatus('error');
      timer = setTimeout(send, 10000);
      return;
    }
    const cache = readCache(uid);
    if (cache && cache.at === sentAt) localStorage.setItem(cacheKey(uid), JSON.stringify({ ...cache, dirty: false }));
    onStatus(latest ? 'saving' : 'saved');
  };

  const save = (state) => {
    latest = state;
    at = Date.now();
    localStorage.setItem(cacheKey(uid), JSON.stringify({ state, at, dirty: true }));
    clearTimeout(timer);
    timer = setTimeout(send, 1200);
  };

  return { save, flush: send, stop: () => clearTimeout(timer) };
}
