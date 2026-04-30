<script lang="ts">
  import { onMount } from 'svelte';

  type Item = {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    wins: number;
    appearances: number;
  };

  let items = $state<Item[]>([]);
  let loading = $state(true);
  let error = $state('');
  let search = $state('');

  let filtered = $derived(
    search.trim()
      ? items.filter(i => i.name.toLowerCase().includes(search.trim().toLowerCase()))
      : items
  );

  onMount(async () => {
    const res = await fetch('/api/browse?universe=minecraft');
    const data = await res.json();
    if (data.error) {
      error = data.error;
    } else {
      items = data.items;
    }
    loading = false;
  });
</script>

<main>
  <a href="/" class="back">← Vote</a>
  <h1>Browse Blocks</h1>
  <p class="subtitle">All Minecraft blocks — click one to see its stats</p>

  <div class="controls">
    <input
      type="search"
      placeholder="Search blocks…"
      bind:value={search}
      autofocus
    />
    {#if !loading}
      <span class="count">{filtered.length} block{filtered.length === 1 ? '' : 's'}</span>
    {/if}
  </div>

  {#if loading}
    <div class="grid">
      {#each Array(24) as _, i}
        <div class="card skeleton">
          <div class="skel-img"></div>
          <div class="skel-name" style="width: {50 + (i * 23) % 50}%"></div>
        </div>
      {/each}
    </div>
  {:else if error}
    <p class="error">⚠ {error}</p>
  {:else if filtered.length === 0}
    <p class="empty">No blocks found for "{search}"</p>
  {:else}
    <div class="grid">
      {#each filtered as item (item.id)}
        <a href="/browse/{item.slug}" class="card">
          <div class="img-wrap">
            {#if item.image_url}
              <img src={item.image_url} alt={item.name} loading="lazy" />
            {:else}
              <div class="no-img">?</div>
            {/if}
          </div>
          <span class="name">{item.name}</span>
        </a>
      {/each}
    </div>
  {/if}
</main>

<style>
  main {
    font-family: sans-serif;
    max-width: 1100px;
    margin: 3rem auto;
    padding: 0 1rem;
  }

  .back {
    color: #666;
    text-decoration: none;
    font-size: 0.9rem;
  }
  .back:hover { color: #333; }

  h1 { font-size: 2rem; margin: 0.5rem 0 0.25rem; }
  .subtitle { color: #888; font-size: 0.9rem; margin-bottom: 1.5rem; }

  .controls {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
  }

  input[type="search"] {
    flex: 1;
    max-width: 360px;
    padding: 0.5rem 0.875rem;
    border: 1.5px solid #ddd;
    border-radius: 8px;
    font-size: 0.95rem;
    outline: none;
    transition: border-color 0.15s;
  }
  input[type="search"]:focus { border-color: #4caf50; }

  .count { color: #999; font-size: 0.85rem; }

  .empty { color: #999; margin-top: 3rem; text-align: center; }
  .error { color: #c0392b; margin-top: 2rem; }

  @keyframes shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position:  400px 0; }
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 0.75rem;
  }

  .card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 0.5rem;
    border: 1.5px solid #eee;
    border-radius: 10px;
    background: #fff;
    text-decoration: none;
    color: inherit;
    transition: border-color 0.15s, transform 0.1s, box-shadow 0.15s;
    cursor: pointer;
  }
  .card:hover {
    border-color: #4caf50;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  }

  .img-wrap {
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .img-wrap img {
    width: 64px;
    height: 64px;
    image-rendering: pixelated;
  }
  .no-img {
    width: 64px;
    height: 64px;
    background: #f5f5f5;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #bbb;
    font-size: 1.5rem;
  }

  .name {
    font-size: 0.78rem;
    font-weight: 600;
    text-align: center;
    line-height: 1.3;
    color: #333;
    word-break: break-word;
  }

  /* Skeleton */
  .card.skeleton {
    pointer-events: none;
    border-color: #eee;
    gap: 0.6rem;
  }

  .skel-img {
    width: 64px;
    height: 64px;
    border-radius: 8px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }

  .skel-name {
    height: 12px;
    border-radius: 4px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }
</style>
