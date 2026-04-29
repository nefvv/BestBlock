<script lang="ts">
  import { onMount } from 'svelte';

  type Item = { id: string; name: string; slug: string; image_url: string };

  let left = $state<Item | null>(null);
  let right = $state<Item | null>(null);
  let voted = $state(false);
  let loading = $state(true);
  let error = $state('');

  async function loadMatchup() {
    loading = true;
    voted = false;
    error = '';
    const res = await fetch('/api/matchup');
    if (!res.ok) { error = 'Failed to load matchup'; loading = false; return; }
    const data = await res.json();
    left = data.left;
    right = data.right;
    loading = false;
  }

  async function vote(winner: Item, loser: Item) {
    voted = true;
    await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winner_id: winner.id, loser_id: loser.id })
    });
  }

  onMount(loadMatchup);
</script>

<main>
  <h1>BestBlock</h1>
  <p class="subtitle">Which is better?</p>

  {#if loading}
    <p>Loading...</p>
  {:else if error}
    <p class="error">{error}</p>
  {:else if left && right}
    <div class="arena">
      <button class="item" class:winner={voted} onclick={() => !voted && vote(left!, right!)}>
        <img src={left.image_url} alt={left.name} />
        <span>{left.name}</span>
      </button>

      <span class="vs">VS</span>

      <button class="item" class:winner={voted} onclick={() => !voted && vote(right!, left!)}>
        <img src={right.image_url} alt={right.name} />
        <span>{right.name}</span>
      </button>
    </div>

    {#if voted}
      <button class="next" onclick={loadMatchup}>Next matchup →</button>
    {/if}
  {/if}
</main>

<style>
  main {
    font-family: sans-serif;
    max-width: 800px;
    margin: 4rem auto;
    text-align: center;
  }
  h1 { font-size: 2.5rem; margin-bottom: 0.25rem; }
  .subtitle { color: #666; margin-bottom: 2rem; }

  .arena {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2rem;
  }

  .item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 2rem;
    border: 2px solid #ddd;
    border-radius: 12px;
    background: #fff;
    cursor: pointer;
    transition: transform 0.1s, border-color 0.1s;
    width: 220px;
  }
  .item:hover:not(:disabled) {
    transform: scale(1.04);
    border-color: #333;
  }
  .item img {
    width: 96px;
    height: 96px;
    image-rendering: pixelated;
  }
  .item span { font-size: 1.1rem; font-weight: bold; }

  .vs { font-size: 1.5rem; font-weight: bold; color: #999; }

  .next {
    margin-top: 2rem;
    padding: 0.75rem 2rem;
    font-size: 1rem;
    background: #333;
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
  }
  .next:hover { background: #000; }

  .error { color: red; }
</style>
