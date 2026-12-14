import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase.js';

const AuthCtx = createContext(null);

/** The signed-in Google account and its profile (role, blocked) */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(supabase ? undefined : null); // undefined = still checking
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // after Google sends you back, take "?code=…" out of the address
  useEffect(() => {
    if (session && window.location.search) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, [session]);

  const uid = session?.user?.id;
  const loadProfile = useCallback(async () => {
    if (!uid) return setProfile(null);
    const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (error) return setProfileError(error.message);
    setProfileError('');
    setProfile(data || { id: uid, role: 'student', blocked: false });
  }, [uid]);

  useEffect(() => {
    setProfile(null);
    loadProfile();
  }, [loadProfile]);

  const signIn = useCallback(
    () => supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname, queryParams: { prompt: 'select_account' } },
    }),
    [],
  );
  const signOut = useCallback(() => supabase.auth.signOut(), []);

  const value = useMemo(
    () => ({ session, user: session?.user || null, profile, profileError, isAdmin: profile?.role === 'admin', signIn, signOut, reloadProfile: loadProfile }),
    [session, profile, profileError, signIn, signOut, loadProfile],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx) || { session: null, user: null, profile: null, isAdmin: false };
}
