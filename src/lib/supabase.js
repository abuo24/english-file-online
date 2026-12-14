import { createClient } from '@supabase/supabase-js';

/* Set these in .env.local (and in Vercel → Settings → Environment Variables).
   Without them the app works as before: one person, progress saved in this browser only. */
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key
  ? createClient(url, key, {
      // PKCE returns "?code=…" instead of "#access_token=…", which keeps the HashRouter's # free
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
    })
  : null;

export const cloudOn = !!supabase;
