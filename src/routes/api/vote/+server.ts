import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const { winner_id, loser_id } = await request.json();

  if (!winner_id || !loser_id || winner_id === loser_id) {
    return json({ error: 'Invalid vote' }, { status: 400 });
  }

  const { error } = await supabase.from('votes').insert({ winner_id, loser_id });

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  return json({ success: true });
};
