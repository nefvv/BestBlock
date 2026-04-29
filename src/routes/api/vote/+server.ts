import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';
import { createHash } from 'crypto';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const { winner_id, loser_id } = await request.json();

  if (!winner_id || !loser_id || winner_id === loser_id) {
    return json({ error: 'Invalid vote' }, { status: 400 });
  }

  // Hash the IP — never store raw IPs
  const ip = getClientAddress();
  const voter_key = createHash('sha256').update(ip).digest('hex');

  const { error } = await supabase.from('votes').insert({ winner_id, loser_id, voter_key });

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  return json({ success: true });
};
