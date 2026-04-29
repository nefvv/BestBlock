<script lang="ts">
  import { onMount } from 'svelte';

  type Item = { id: string; name: string; slug: string; image_url: string | null };

  let left = $state<Item | null>(null);
  let right = $state<Item | null>(null);
  let message = $state('');
  let loading = $state(true);

  async function loadMatchup() {
    loading = true;
    message = '';
    const res = await fetch('/api/matchup?universe=minecraft');
    const data = await res.json();
    left = data.left;
    right = data.right;
    loading = false;
  }

  async function vote(winner: Item, loser: Item) {
    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winner_id: winner.id, loser_id: loser.id }),
    });
    const data = await res.json();
    if (data.success) {
      message = `You voted for ${winner.name}!`;
      await loadMatchup();
    } else {
      message = `Error: ${data.error}`;
    }
  }

  onMount(loadMatchup);
</script>

<main>
  <h1>BestBlock</h1>
  <p class="subtitle">Which one is better?</p>

  {#if loading}
    <p class="loading">Loading matchup...</p>
  {:else if left && right}
    <div class="matchup">
      <button class="item" onclick={() => vote(left!, right!)}>
        {#if left.image_url}
          <img src={left.image_url} alt={left.name} />
        {/if}
        <span>{left.name}</span>
      </button>

      <span class="vs">VS</span>

      <button class="item" onclick={() => vote(right!, left!)}>
        {#if right.image_url}
          <img src={right.image_url} alt={right.name} />
        {/if}
        <span>{right.name}</span>
      </button>
    </div>
  {/if}

  {#if message}
    <p class="message">{message}</p>
  {/if}
</main>

<style>
  main {
    font-family: sans-serif;
    max-width: 800px;
    margin: 4rem auto;
    text-align: center;
    padding: 0 1rem;
  }

  h1 { font-size: 2.5rem; margin-bottom: 0.25rem; }
  .subtitle { color: #666; margin-bottom: 2rem; }
  .loading { color: #999; }

  .matchup {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    margin: 2rem 0;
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
    width: 220px;
    transition: border-color 0.2s, transform 0.1s;
  }

  .item:hover {
    border-color: #4caf50;
    transform: scale(1.03);
  }

  .item img {
    width: 96px;
    height: 96px;
    image-rendering: pixelated;
  }

  .item span {
    font-size: 1.1rem;
    font-weight: bold;
  }

  .vs {
    font-size: 1.5rem;
    font-weight: bold;
    color: #999;
  }

  .message {
    margin-top: 1rem;
    font-size: 1.1rem;
    color: #4caf50;
  }
</style>
