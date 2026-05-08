import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../lib/database.types.js';

const supabase = createClient<Database>(
  process.env.PUBLIC_SUPABASE_URL_PROD!,
  process.env.SUPABASE_SERVICE_ROLE_KEY_PROD!
);

const TARGET_VOTES = process.env.VOTES_COUNT ? parseInt(process.env.VOTES_COUNT, 10) : null;

async function generateVotes() {
  // Load all items
  const { data: items, error } = await supabase
    .from('items')
    .select('id, name, wins, appearances');

  if (error || !items?.length) {
    console.error('Failed to load items:', error?.message);
    process.exit(1);
  }
  console.log(`Loaded ${items.length} items`);

  // If VOTES_COUNT is set use it directly, otherwise default to 15 per item
  const totalVotes = TARGET_VOTES ?? items.length * 15;
  const VOTES_PER_ITEM = Math.ceil(totalVotes / items.length);

  const votes: { winner_id: string; loser_id: string; voter_key: string }[] = [];

  // Simulate random matchups — each item appears at least VOTES_PER_ITEM times
  for (let i = 0; i < items.length * VOTES_PER_ITEM; i++) {
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    const winner = shuffled[0];
    const loser = shuffled[1];
    votes.push({
      winner_id: winner.id,
      loser_id: loser.id,
      voter_key: `test-voter-${i}`,
    });
  }

  // Insert votes in batches of 100
  const BATCH = 100;
  for (let i = 0; i < votes.length; i += BATCH) {
    const batch = votes.slice(i, i + BATCH);
    const { error: vErr } = await supabase.from('votes').insert(batch);
    if (vErr) { console.error('Vote insert error:', vErr.message); process.exit(1); }
  }
  console.log(`Inserted ${votes.length} votes`);

  // Recalculate wins and appearances from the votes table
  const stats: Record<string, { wins: number; appearances: number }> = {};
  for (const item of items) {
    stats[item.id] = { wins: 0, appearances: 0 };
  }
  for (const v of votes) {
    stats[v.winner_id].wins++;
    stats[v.winner_id].appearances++;
    stats[v.loser_id].appearances++;
  }

  // Update each item
  for (const [id, { wins, appearances }] of Object.entries(stats)) {
    const { error: uErr } = await supabase
      .from('items')
      .update({ wins, appearances })
      .eq('id', id);
    if (uErr) { console.error(`Failed to update stats for ${id}:`, uErr.message); }
  }

  const summary = items.map(item => {
    const s = stats[item.id];
    return `  ${item.name}: ${s.wins}W / ${s.appearances} appearances (${((s.wins / s.appearances) * 100).toFixed(1)}%)`;
  });
  console.log('Stats summary:\n' + summary.join('\n'));
}

generateVotes();
