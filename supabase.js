// Project Settings > API. Use the anon (publishable) key only, never service_role.
const SUPABASE_URL = 'https://kixzkwkjjjqxkfursfbx.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_nB9zU4yMLE1g8xaUIeLWMg_S8te02Af';
window.db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
