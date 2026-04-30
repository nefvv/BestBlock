<script lang="ts">
  import { onMount } from 'svelte';

  type Item = { id: string; name: string; slug: string; image_url: string | null };
  type Matchup = { left: Item; right: Item };

  const QUEUE_SIZE = 3;

  let queue = $state<Matchup[]>([]);
  let loadError = $state('');
  let initialLoading = $state(true);

  let current = $derived(queue[0] ?? null);
  let left = $derived(current?.left ?? null);
  let right = $derived(current?.right ?? null);

  async function preloadImages(matchup: Matchup): Promise<void> {
    const urls = [matchup.left.image_url, matchup.right.image_url].filter(Boolean) as string[];
    await Promise.all(urls.map(url => new Promise<void>(resolve => {
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = url;
    })));
  }

  async function fetchMatchup(): Promise<Matchup | null> {
    try {
      const res = await fetch('/api/matchup?universe=minecraft');
      const data = await res.json();
      if (!res.ok || data.error) {
        console.error('[matchup] failed:', data.error ?? res.status);
        return null;
      }
      const matchup: Matchup = { left: data.left, right: data.right };
      await preloadImages(matchup);
      return matchup;
    } catch (e) {
      console.error('[matchup] network error:', e);
      return null;
    }
  }

  let refillPromise: Promise<void> | null = null;

  async function fillQueue(): Promise<void> {
    if (refillPromise) return refillPromise;
    refillPromise = (async () => {
      const needed = QUEUE_SIZE - queue.length;
      if (needed <= 0) return;
      const fetches = Array.from({ length: needed }, fetchMatchup);
      const results = await Promise.all(fetches);
      const fresh = results.filter((m): m is Matchup => m !== null);
      queue = [...queue.slice(0, Math.max(0, QUEUE_SIZE - fresh.length)), ...fresh];
    })();
    try {
      await refillPromise;
    } finally {
      refillPromise = null;
    }
  }

  let transitioning = $state(false);

  let loading = $derived(initialLoading || transitioning);

  async function vote(winner: Item, loser: Item) {
    if (transitioning) return;
    transitioning = true;
    loadError = '';

    // Fire vote in background — don't await
    fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ winner_id: winner.id, loser_id: loser.id }),
    }).catch(e => console.error('[vote] failed:', e));

    // Small delay so the skeleton is visible
    await new Promise(r => setTimeout(r, 150));

    queue = queue.slice(1);

    if (queue.length === 0) {
      // Queue empty — stay in skeleton state until refilled
      await fillQueue();
      if (queue.length === 0) loadError = 'Could not load next matchup';
    } else {
      fillQueue();
    }

    transitioning = false;
  }

  async function retry() {
    loadError = '';
    initialLoading = true;
    await fillQueue();
    loadError = queue.length === 0 ? 'Could not load matchup' : '';
    initialLoading = false;
  }

  onMount(async () => {
    await fillQueue();
    loadError = queue.length === 0 ? 'Could not load matchup' : '';
    initialLoading = false;
  });
</script>

<main>
  <h1>BestBlock</h1>
  <p class="subtitle">Which one is better?</p>

  {#if loading}
    <div class="matchup">
      <div class="item skeleton">
        <div class="skel-img"></div>
        <div class="skel-text"></div>
      </div>
      <span class="vs">VS</span>
      <div class="item skeleton">
        <div class="skel-img"></div>
        <div class="skel-text"></div>
      </div>
    </div>
  {:else if loadError}
    <p class="load-error">⚠ {loadError}</p>
    <button class="retry" onclick={retry}>Retry</button>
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

  <a href="/leaderboard" class="leaderboard-link">View Leaderboard →</a>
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

  @keyframes shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position: 400px 0; }
  }

  .skeleton {
    pointer-events: none;
    border-color: #e0e0e0 !important;
  }

  .skel-img {
    width: 96px;
    height: 96px;
    border-radius: 8px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }

  .skel-text {
    width: 100px;
    height: 18px;
    border-radius: 4px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }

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
    justify-content: center;
    gap: 1rem;
    padding: 2rem;
    border: 2px solid #ddd;
    border-radius: 12px;
    background: #fff;
    cursor: pointer;
    width: 220px;
    height: 240px;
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
    min-height: 2.8em;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1.4;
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

  .leaderboard-link {
    display: inline-block;
    margin-top: 2rem;
    color: #888;
    text-decoration: none;
    font-size: 0.9rem;
  }
  .leaderboard-link:hover { color: #333; }

  .load-error { color: #c0392b; margin-top: 2rem; }
  .retry {
    margin-top: 0.5rem;
    padding: 0.5rem 1.25rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
  }
  .retry:hover { background: #f5f5f5; }
</style>
