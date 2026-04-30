<script lang="ts">
  import { onMount } from 'svelte';

  type LeaderboardItem = {
    id: string;
    name: string;
    image_url: string | null;
    wins: number;
    appearances: number;
    win_rate: number;
  };

  let items = $state<LeaderboardItem[]>([]);
  let loading = $state(true);
  let error = $state('');
  const MIN_APPEARANCES = 10;

  onMount(async () => {
    const res = await fetch('/api/leaderboard?universe=minecraft');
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
  <h1>Leaderboard</h1>
  <p class="subtitle">Minimum {MIN_APPEARANCES} appearances to qualify</p>

  {#if loading}
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th></th>
          <th>Name</th>
          <th>Win Rate</th>
          <th>Wins</th>
          <th>Appearances</th>
        </tr>
      </thead>
      <tbody>
        {#each Array(12) as _, i}
          <tr class="skel-row">
            <td class="rank"><div class="skel" style="width:1.2rem"></div></td>
            <td class="img-cell"><div class="skel skel-img"></div></td>
            <td><div class="skel" style="width:{60 + (i * 17) % 80}px"></div></td>
            <td><div class="skel" style="width:3rem"></div></td>
            <td><div class="skel" style="width:2rem"></div></td>
            <td><div class="skel" style="width:2.5rem"></div></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else if error}
    <p class="error">{error}</p>
  {:else if items.length === 0}
    <p class="empty">No items have reached {MIN_APPEARANCES} appearances yet. Keep voting!</p>
  {:else}
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th></th>
          <th>Name</th>
          <th>Win Rate</th>
          <th>Wins</th>
          <th>Appearances</th>
        </tr>
      </thead>
      <tbody>
        {#each items as item, i}
          <tr>
            <td class="rank">{i + 1}</td>
            <td class="img-cell">
              {#if item.image_url}
                <img src={item.image_url} alt={item.name} />
              {/if}
            </td>
            <td class="name">{item.name}</td>
            <td class="winrate">{(item.win_rate * 100).toFixed(1)}%</td>
            <td>{item.wins}</td>
            <td>{item.appearances}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</main>

<style>
  main {
    font-family: sans-serif;
    max-width: 700px;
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
  .subtitle { color: #888; margin-bottom: 2rem; font-size: 0.9rem; }
  .loading, .empty { color: #999; }
  .error { color: red; }

  @keyframes shimmer {
    0%   { background-position: -400px 0; }
    100% { background-position:  400px 0; }
  }

  .skel {
    height: 14px;
    border-radius: 4px;
    background: linear-gradient(90deg, #e0e0e0 25%, #efefef 50%, #e0e0e0 75%);
    background-size: 400px 100%;
    animation: shimmer 1.2s infinite linear;
  }

  .skel-img {
    width: 32px;
    height: 32px;
    border-radius: 4px;
  }

  .skel-row td { border-bottom: 1px solid #f0f0f0; padding: 0.75rem 0.75rem; }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th {
    text-align: left;
    border-bottom: 2px solid #eee;
    padding: 0.5rem 0.75rem;
    color: #666;
    font-size: 0.85rem;
    text-transform: uppercase;
  }

  td {
    padding: 0.6rem 0.75rem;
    border-bottom: 1px solid #f0f0f0;
    vertical-align: middle;
  }

  .rank { color: #999; font-size: 0.9rem; width: 2rem; }
  .img-cell { width: 40px; }
  .img-cell img { width: 32px; height: 32px; image-rendering: pixelated; display: block; }
  .name { font-weight: bold; }
  .winrate { font-weight: bold; color: #4caf50; }
</style>
