import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const pk = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !pk) {
  // Fail loudly during dev so misconfig is obvious
  // eslint-disable-next-line no-console
  console.error(
    '[SariStock] Missing Supabase env vars. Create .env with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
  );
}

export const supabase = createClient(url, pk, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});