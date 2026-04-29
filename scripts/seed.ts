import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.PUBLIC_SUPABASE_URL!,
  process.env.PUBLIC_SUPABASE_ANON_KEY!
);

const blocks = [
  {
    name: 'Dirt',
    slug: 'dirt',
    image_url: 'https://minecraft.wiki/images/Dirt_JE2_BE2.png'
  },
  {
    name: 'Stone',
    slug: 'stone',
    image_url: 'https://minecraft.wiki/images/Stone_JE5.png'
  },
  {
    name: 'Iron Block',
    slug: 'iron_block',
    image_url: 'https://minecraft.wiki/images/Block_of_Iron_JE4_BE3.png'
  },
  {
    name: 'Gold Block',
    slug: 'gold_block',
    image_url: 'https://minecraft.wiki/images/Block_of_Gold_JE6_BE3.png'
  },
  {
    name: 'Diamond Block',
    slug: 'diamond_block',
    image_url: 'https://minecraft.wiki/images/Block_of_Diamond_JE4_BE3.png'
  }
];

const { data, error } = await supabase.from('items').insert(blocks).select();

if (error) {
  console.error('Seed failed:', error.message);
} else {
  console.log(`Seeded ${data.length} blocks:`);
  data.forEach((item) => console.log(` - ${item.name} (${item.id})`));
}
