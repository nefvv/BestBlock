import { json } from '@sveltejs/kit';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import type { RequestHandler } from './$types';
import { createHash } from 'crypto';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const { winner_id, loser_id } = await request.json();
  console.log(`[vote] received: winner=${winner_id} loser=${loser_id}`);

  if (!winner_id || !loser_id || winner_id === loser_id) {
    console.warn('[vote] invalid payload');
    return json({ error: 'Invalid vote' }, { status: 400 });
  }

  // Hash the IP — never store raw IPs
  const ip = getClientAddress();
  const voter_key = createHash('sha256').update(ip).digest('hex');

  // Record the vote
  const { error: voteError } = await supabaseAdmin
    .from('votes')
    .insert({ winner_id, loser_id, voter_key });

  if (voteError) {
    console.error('[vote] insert error:', voteError.message);
    return json({ error: voteError.message }, { status: 500 });
  }
  console.log('[vote] recorded successfully');

  // Increment winner: wins + 1, appearances + 1
  const { error: winErr } = await supabaseAdmin.rpc('increment_item_stats', {
    p_item_id: winner_id,
    p_wins: 1,
    p_appearances: 1,
  });

  // Increment loser: appearances + 1 only
  const { error: loseErr } = await supabaseAdmin.rpc('increment_item_stats', {
    p_item_id: loser_id,
    p_wins: 0,
    p_appearances: 1,
  });

  if (winErr || loseErr) {
    console.error('[vote] stats update error:', winErr?.message ?? loseErr?.message);
  } else {
    console.log('[vote] stats updated for winner and loser');
  }

  return json({ success: true });
};
