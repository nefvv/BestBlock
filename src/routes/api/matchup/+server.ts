import { json } from '@sveltejs/kit';
import { supabase } from '$lib/supabase';

export async function GET() {
  const { data, error } = await supabase.from('items').select('id, name, slug, image_url');

  if (error) {
    return json({ error: error.message }, { status: 500 });
  }

  if (!data || data.length < 2) {
    return json({ error: 'Not enough items' }, { status: 404 });
  }

  // Pick 2 distinct random items
  const shuffled = data.sort(() => Math.random() - 0.5);
  const [left, right] = shuffled;

  return json({ left, right });
}
