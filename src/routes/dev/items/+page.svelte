<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';

  type Universe = { id: string; name: string; slug: string };
  type Item = {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    wins: number;
    appearances: number;
    universes: { name: string; slug: string } | null;
    categories: { name: string; slug: string } | null;
  };

  let universes = $state<Universe[]>([]);
  let items = $state<Item[]>([]);
  let loading = $state(true);
  let error = $state('');
  let search = $state('');
  let selectedUniverse = $state($page.url.searchParams.get('universe') ?? '');

  async function load() {
    loading = true;
    error = '';
    const params = new URLSearchParams();
    if (selectedUniverse) params.set('universe', selectedUniverse);
    const res = await fetch(`/api/dev/items?${params}`);
    const data = await res.json();
    if (data.error) { error = data.error; loading = false; return; }
    universes = data.universes;
    items = data.items;
    loading = false;
  }

  function onUniverseChange() {
    const params = new URLSearchParams($page.url.searchParams);
    if (selectedUniverse) params.set('universe', selectedUniverse);
    else params.delete('universe');
    goto(`?${params}`, { replaceState: true, noScroll: true });
    load();
  }

  $effect(() => {
    selectedUniverse = $page.url.searchParams.get('universe') ?? '';
  });

  onMount(load);

  let filtered = $derived(
    search.trim()
      ? items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.slug.includes(search.toLowerCase()))
      : items
  );
</script>

<main>
  <div class="header">
    <a href="/" class="back">← Vote</a>
    <h1>Dev — All Items</h1>
  </div>

  <div class="controls">
    <select bind:value={selectedUniverse} onchange={onUniverseChange}>
      <option value="">All universes</option>
      {#each universes as u}
        <option value={u.slug}>{u.name}</option>
      {/each}
    </select>
    <input
      type="search"
      placeholder="Search by name or slug…"
      bind:value={search}
    />
    <span class="count">{filtered.length} item{filtered.length === 1 ? '' : 's'}</span>
  </div>

  {#if loading}
    <p class="status">Loading…</p>
  {:else if error}
    <p class="status error">{error}</p>
  {:else}
    <div class="grid">
      {#each filtered as item (item.id)}
        <div class="card">
          <div class="img-wrap">
            {#if item.image_url}
              <img src={item.image_url} alt={item.name} loading="lazy" />
            {:else}
              <div class="no-img">?</div>
            {/if}
          </div>
          <div class="info">
            <span class="name">{item.name}</span>
            <span class="meta">{item.universes?.name ?? '—'} · {item.categories?.name ?? '—'}</span>
            <span class="stats">{item.wins}W / {item.appearances}A</span>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</main>

<style>
  main {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem 1rem;
    font-family: sans-serif;
  }
  .header {
    display: flex;
    align-items: baseline;
    gap: 1.5rem;
    margin-bottom: 1.5rem;
  }
  .back { color: #888; text-decoration: none; font-size: 0.9rem; }
  .back:hover { color: #fff; }
  h1 { margin: 0; font-size: 1.5rem; color: #fff; }

  .controls {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
  }
  select, input[type="search"] {
    background: #1e1e1e;
    color: #fff;
    border: 1px solid #333;
    border-radius: 6px;
    padding: 0.4rem 0.75rem;
    font-size: 0.9rem;
  }
  input[type="search"] { flex: 1; min-width: 200px; }
  .count { color: #888; font-size: 0.85rem; margin-left: auto; }

  .status { color: #888; text-align: center; margin-top: 3rem; }
  .status.error { color: #f87171; }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 0.75rem;
  }
  .card {
    background: #1a1a1a;
    border: 1px solid #2a2a2a;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .img-wrap {
    aspect-ratio: 1;
    background: #111;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .img-wrap img { width: 100%; height: 100%; object-fit: contain; padding: 0.5rem; box-sizing: border-box; image-rendering: pixelated; }
  .no-img { color: #555; font-size: 1.5rem; }
  .info {
    padding: 0.5rem 0.6rem;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .name { font-size: 0.8rem; font-weight: 600; color: #fff; line-height: 1.2; }
  .meta { font-size: 0.7rem; color: #888; }
  .stats { font-size: 0.7rem; color: #666; }
</style>
