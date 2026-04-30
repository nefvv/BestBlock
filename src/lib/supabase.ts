import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL_PROD, PUBLIC_SUPABASE_ANON_KEY_PROD_PROD_PROD } from '$env/static/public';
import type { Database } from './database.types';

export const supabase = createClient<Database>(PUBLIC_SUPABASE_URL_PROD, PUBLIC_SUPABASE_ANON_KEY_PROD_PROD_PROD);
