// Project Settings > API. Use the anon (publishable) key only, never service_role.
const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR-ANON-KEY';
window.db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
