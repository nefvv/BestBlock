<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/stores';

  type Item = {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    wins: number;
    appearances: number;
  };

  let item = $state<Item | null>(null);
  let loading = $state(true);
  let error = $state('');

  let winRate = $derived(
    item && item.appearances > 0
      ? (item.wins / item.appearances) * 100
      : 0
  );

  let wikiUrl = $derived(
    item ? `https://minecraft.wiki/w/${encodeURIComponent(item.name.replaceAll(' ', '_'))}` : '#'
  );

  onMount(async () => {
    const slug = $page.params.slug;
    const res = await fetch(`/api/browse/${slug}`);
    const data = await res.json();
    if (data.error) {
      error = data.error;
    } else {
      item = data.item;
    }
    loading = false;
  });
</script>

<main>
  <a href="/browse" class="back">← Browse</a>

  {#if loading}
    <div class="detail skeleton">
      <div class="skel-img"></div>
      <div class="skel-title"></div>
      <div class="skel-bar"></div>
      <div class="skel-stats"></div>
    </div>
  {:else if error}
    <p class="error">⚠ {error}</p>
  {:else if item}
    <div class="detail">
      <div class="img-wrap">
        {#if item.image_url}
          <img src={item.image_url} alt={item.name} />
        {:else}
          <div class="no-img">?</div>
        {/if}
      </div>

      <h1>{item.name}</h1>

      <div class="stats-card">
        <div class="stat-row">
          <span class="stat-label">Win Rate</span>
          <span class="stat-value winrate">{winRate.toFixed(1)}%</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width: {winRate}%"></div>
        </div>

        <div class="stat-row">
          <span class="stat-label">Wins</span>
          <span class="stat-value">{item.wins}</span>
        </div>
        <div class="stat-row">
          <span class="stat-label">Appearances</span>
          <span class="stat-value">{item.appearances}</span>
        </div>

        {#if item.appearances < 5}
          <p class="note">Not enough data yet — keep voting to build up stats!</p>
        {/if}
      </div>

      <a href={wikiUrl} target="_blank" rel="noopener noreferrer" class="wiki-link">
        View on Minecraft Wiki ↗
      </a>
    </div>
  {/if}
</main>

<style>
  main {
    font-family: sans-serif;
    max-width: 480px;
    margin: 3rem auto;
    padding: 0 1rem;
  }

  .back {
    color: #666;
    text-decoration: none;
    font-size: 0.9rem;
  }
  .back:hover { color: #333; }

  .detail {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    margin-top: 2rem;
    gap: 1rem;
  }

  .img-wrap img {
    width: 96px;
    height: 96px;
    image-rendering: pixelated;
  }
  .no-img {
    width: 96px;
    height: 96px;
    background: #f5f5f5;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2rem;
    color: #bbb;
  }

  h1 { font-size: 1.8rem; margin: 0; }

  .stats-card {
    width: 100%;
    border: 1.5px solid #eee;
    border-radius: 12px;
    padding: 1.25rem 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: #fff;
  }

  .stat-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.95rem;
  }

  .stat-label { color: #888; }
  .stat-value { font-weight: bold; }
  .winrate { color: #4caf50; font-size: 1.1rem; }

  .bar-track {
    height: 8px;
    background: #eee;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 0.5rem;
  }
  .bar-fill {
    height: 100%;
    background: #4caf50;
    border-radius: 4px;
    transition: width 0.5s ease;
  }

  .note {
    font-size: 0.82rem;
    color: #aaa;
    margin: 0;
    margin-top: 0.25rem;
  }

  .wiki-link {
    display: inline-block;
    padding: 0.6rem 1.5rem;
    border: 1.5px solid #4caf50;
    border-radius: 8px;
    color: #4caf50;
    text-decoration: none;
    font-weight: bold;
    font-size: 0.9rem;
    transition: background 0.15s, color 0.15s;
  }
  .wiki-link:hover {
    background: #4caf50;
    color: #fff;
  }

  .error { color: #c0392b; margin-top: 2rem; }

  /* Skeleton */
  @keyframes shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position:  400px 0; }
  }

  .skeleton { pointer-events: none; }

  .skel-img {
    width: 96px;
    height: 96px;
    border-radius: 10px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }
  .skel-title {
    width: 160px;
    height: 28px;
    border-radius: 6px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }
  .skel-bar {
    width: 100%;
    height: 80px;
    border-radius: 12px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }
  .skel-stats {
    width: 180px;
    height: 36px;
    border-radius: 8px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }
</style>
