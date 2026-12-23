import { createClient } from "@supabase/supabase-js";

// The user's own Supabase project. The publishable key is safe for the browser.
export const SUPABASE_URL = "https://zqadvmfyksqnlgdvxphw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_lB2A8hW15R0d5Woj1SphzQ_IOZhYv3X";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
