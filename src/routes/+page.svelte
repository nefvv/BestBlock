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
  let voteCount = $state(0);

  const REQUIRED_VOTES = 10;
  let leaderboardUnlocked = $derived(voteCount >= REQUIRED_VOTES);
  let votesLeft = $derived(Math.max(0, REQUIRED_VOTES - voteCount));

  let loading = $derived(initialLoading || transitioning);

  async function vote(winner: Item, loser: Item) {
    if (transitioning) return;
    transitioning = true;
    loadError = '';

    try {
      // Fire vote in background — don't await
      fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ winner_id: winner.id, loser_id: loser.id }),
      }).catch(e => console.error('[vote] failed:', e));

      // Track vote count locally for leaderboard gating
      try {
        const prev = parseInt(localStorage.getItem('vote_count') ?? '0', 10);
        const next = prev + 1;
        localStorage.setItem('vote_count', String(next));
        voteCount = next;
      } catch {
        voteCount += 1;
      }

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
    } finally {
      transitioning = false;
    }
  }

  async function retry() {
    loadError = '';
    initialLoading = true;
    await fillQueue();
    loadError = queue.length === 0 ? 'Could not load matchup' : '';
    initialLoading = false;
  }

  onMount(async () => {
    try {
      voteCount = parseInt(localStorage.getItem('vote_count') ?? '0', 10);
    } catch {
      voteCount = 0;
    }
    await fillQueue();
    loadError = queue.length === 0 ? 'Could not load matchup' : '';
    initialLoading = false;
  });
</script>

<main>
  <h1>What is the best Block?</h1>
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

  <div class="nav-links">
    <div class="leaderboard-wrap">
      {#if leaderboardUnlocked}
        <a href="/leaderboard" class="leaderboard-link unlocked">View Leaderboard →</a>
      {:else}
        <div class="leaderboard-locked">
          <span class="leaderboard-link locked">Vote to view Leaderboard</span>
          <div class="unlock-progress">
            <div class="progress-bar">
              <div class="progress-fill" style="width: {(voteCount / REQUIRED_VOTES) * 100}%"></div>
            </div>
            <span class="progress-label">{voteCount} / {REQUIRED_VOTES} votes — {votesLeft} more to unlock</span>
          </div>
        </div>
      {/if}
    </div>
  </div>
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

  @media (max-width: 480px) {
    main { margin: 2rem auto; }
    h1 { font-size: 1.9rem; }
  }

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

  @media (max-width: 480px) {
    .matchup { gap: 0.75rem; margin: 1.25rem 0; }

    .item {
      width: calc(50% - 0.375rem);
      height: auto;
      padding: 1.25rem 0.75rem;
      gap: 0.75rem;
    }

    .item img { width: 72px; height: 72px; }

    .item span { font-size: 0.9rem; min-height: 2.4em; }

    .skel-img { width: 72px; height: 72px; }

    .vs { font-size: 1.1rem; flex-shrink: 0; }
  }

  .nav-links {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 1.5rem;
    margin-top: 2rem;
    flex-wrap: wrap;
  }

  .leaderboard-wrap {
    display: flex;
    justify-content: center;
  }

  .leaderboard-link {
    display: inline-block;
    font-size: 0.9rem;
    text-decoration: none;
    position: relative;
  }

  .leaderboard-link.locked {
    color: #aaa;
    cursor: default;
    font-size: 0.9rem;
  }

  .leaderboard-locked {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
  }

  .unlock-progress {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
  }

  .progress-bar {
    width: 180px;
    height: 6px;
    background: #e0e0e0;
    border-radius: 99px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: #4caf50;
    border-radius: 99px;
    transition: width 0.3s ease;
  }

  .progress-label {
    font-size: 0.78rem;
    color: #888;
  }

  .leaderboard-link.unlocked {
    color: #4caf50;
    font-weight: bold;
    animation: bounce-in 0.5s ease;
  }
  .leaderboard-link.unlocked:hover { color: #388e3c; }

  @keyframes bounce-in {
    0%   { transform: scale(0.85); opacity: 0; }
    60%  { transform: scale(1.08); opacity: 1; }
    100% { transform: scale(1); }
  }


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
