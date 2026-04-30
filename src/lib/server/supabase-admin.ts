import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL_PROD } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY_PROD } from '$env/static/private';
import type { Database } from '$lib/database.types';

// Server-only client — uses service role key, bypasses RLS.
// Never import this from frontend (.svelte) files.
export const supabaseAdmin = createClient<Database>(PUBLIC_SUPABASE_URL_PROD, SUPABASE_SERVICE_ROLE_KEY_PROD);
