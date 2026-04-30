import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../lib/database.types.js';

const supabase = createClient<Database>(
  process.env.PUBLIC_SUPABASE_URL_PROD!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_PROD!
);

async function clearVotes() {
  // Delete all votes
  const { error: vErr } = await supabase.from('votes').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (vErr) { console.error('Failed to clear votes:', vErr.message); process.exit(1); }
  console.log('Cleared all votes');

  // Reset wins and appearances on all items
  const { error: iErr } = await supabase
    .from('items')
    .update({ wins: 0, appearances: 0 })
    .neq('id', '00000000-0000-0000-0000-000000000000');
  if (iErr) { console.error('Failed to reset item stats:', iErr.message); process.exit(1); }
  console.log('Reset wins and appearances on all items');
}

clearVotes();
