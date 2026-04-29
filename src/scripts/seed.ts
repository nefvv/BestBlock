import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../lib/database.types.js';

// Service role key bypasses RLS — safe for server-side seed scripts only, never expose in frontend
const supabase = createClient<Database>(
  process.env.PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BLOCKS = [
  { name: 'Dirt',         slug: 'dirt',          image_url: 'https://minecraft.wiki/images/Dirt_JE2_BE2.png' },
  { name: 'Stone',        slug: 'stone',         image_url: 'https://minecraft.wiki/images/Stone_JE4.png' },
  { name: 'Iron Block',   slug: 'iron_block',    image_url: 'https://minecraft.wiki/images/Block_of_Iron_JE4_BE3.png' },
  { name: 'Gold Block',   slug: 'gold_block',    image_url: 'https://minecraft.wiki/images/Block_of_Gold_JE5_BE3.png' },
  { name: 'Diamond Block',slug: 'diamond_block', image_url: 'https://minecraft.wiki/images/Block_of_Diamond_JE5_BE3.png' },
];

async function seed() {
  // 1. Insert universe
  const { data: universe, error: uErr } = await supabase
    .from('universes')
    .upsert({ name: 'Minecraft', slug: 'minecraft' }, { onConflict: 'slug' })
    .select()
    .single();
  if (uErr) { console.error('Universe error:', uErr.message); process.exit(1); }
  console.log('Universe:', universe.name);

  // 2. Insert category
  const { data: category, error: cErr } = await supabase
    .from('categories')
    .upsert({ name: 'Block', slug: 'block', universe_id: universe.id }, { onConflict: 'universe_id, slug' })
    .select()
    .single();
  if (cErr) { console.error('Category error:', cErr.message); process.exit(1); }
  console.log('Category:', category.name);

  // 3. Insert items
  const items = BLOCKS.map(b => ({
    ...b,
    universe_id: universe.id,
    category_id: category.id,
    elo: 1000,
  }));

  const { data: inserted, error: iErr } = await supabase
    .from('items')
    .upsert(items, { onConflict: 'universe_id, slug' })
    .select();
  if (iErr) { console.error('Items error:', iErr.message); process.exit(1); }
  console.log('Items inserted:', inserted?.map(i => i.name).join(', '));
}

seed();
