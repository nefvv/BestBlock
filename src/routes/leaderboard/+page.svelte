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

  const REQUIRED_VOTES = 10;
  const SPOTLIGHT_DURATION = 1800; // ms the big card is held before shrinking
  const SHRINK_DURATION = 600;     // ms for the shrink transition

  let items = $state<LeaderboardItem[]>([]);
  let loading = $state(true);
  let error = $state('');
  let voteCount = $state(0);
  let totalVotes = $state<number | null>(null);
  const MIN_APPEARANCES = 5;

  // 'spotlight' → show big centered card
  // 'shrink'    → animate card toward table
  // 'done'      → show normal table
  let introPhase = $state<'spotlight' | 'shrink' | 'done'>('done');
  let introTimers: ReturnType<typeof setTimeout>[] = [];

  let unlocked = $derived(voteCount >= REQUIRED_VOTES);
  let votesLeft = $derived(Math.max(0, REQUIRED_VOTES - voteCount));
  let firstItem = $derived(items[0] ?? null);

  function skipIntro() {
    introTimers.forEach(clearTimeout);
    introTimers = [];
    introPhase = 'done';
  }

  function runIntro() {
    introPhase = 'spotlight';
    introTimers.push(setTimeout(() => {
      introPhase = 'shrink';
      introTimers.push(setTimeout(() => {
        introPhase = 'done';
      }, SHRINK_DURATION));
    }, SPOTLIGHT_DURATION));
  }

  onMount(async () => {
    voteCount = parseInt(localStorage.getItem('vote_count') ?? '0', 10);

    if (voteCount < REQUIRED_VOTES) {
      loading = false;
      return;
    }

    const res = await fetch('/api/leaderboard?universe=minecraft');
    const data = await res.json();
    if (data.error) {
      error = data.error;
    } else {
      items = data.items;
      totalVotes = data.totalVotes;
      if (items.length > 0) runIntro();
    }
    loading = false;

    return () => introTimers.forEach(clearTimeout);
  });
</script>

<main>
  <a href="/" class="back">← Vote</a>
  <h1>Leaderboard</h1>

  {#if !unlocked && !loading}
    <div class="locked">
      <div class="lock-icon">🔒</div>
      <h2>Leaderboard Locked</h2>
      <p>Vote <strong>{votesLeft}</strong> more time{votesLeft === 1 ? '' : 's'} to unlock the leaderboard.</p>
      <a href="/" class="vote-btn">Start Voting →</a>
    </div>
  {:else}

  <!-- #1 spotlight overlay -->
  {#if introPhase !== 'done' && firstItem}
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div
      class="intro-overlay"
      class:shrinking={introPhase === 'shrink'}
      onclick={skipIntro}
    >
      <div class="intro-card" class:shrinking={introPhase === 'shrink'}>
        <div class="intro-crown">🏆</div>
        <div class="intro-rank">#1</div>
        {#if firstItem.image_url}
          <img class="intro-img" src={firstItem.image_url} alt={firstItem.name} />
        {/if}
        <div class="intro-name">{firstItem.name}</div>
        <div class="intro-winrate">{(firstItem.win_rate * 100).toFixed(1)}% win rate</div>
      </div>
      <p class="intro-skip">Click anywhere to skip</p>
    </div>
  {/if}

  <div class="table-wrap" class:hidden={introPhase !== 'done'}>
  <p class="subtitle">
    Minimum {MIN_APPEARANCES} appearances to qualify
    {#if totalVotes !== null}
      · <strong>{totalVotes.toLocaleString()}</strong> total votes cast
    {/if}
  </p>

  {#if loading}
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th></th>
          <th>Name</th>
          <th>Win Rate</th>
          <th class="col-hide">Wins</th>
          <th class="col-hide">Appearances</th>
        </tr>
      </thead>
      <tbody>
        {#each Array(12) as _, i}
          <tr class="skel-row">
            <td class="rank"><div class="skel" style="width:1.2rem"></div></td>
            <td class="img-cell"><div class="skel skel-img"></div></td>
            <td><div class="skel" style="width:{60 + (i * 17) % 80}px"></div></td>
            <td><div class="skel" style="width:3rem"></div></td>
            <td class="col-hide"><div class="skel" style="width:2rem"></div></td>
            <td class="col-hide"><div class="skel" style="width:2.5rem"></div></td>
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
          <tr class="rank-{i + 1 <= 3 ? i + 1 : 'other'}">
            <td class="rank">{i + 1}</td>
            <td class="img-cell">
              {#if item.image_url}
                <img src={item.image_url} alt={item.name} />
              {/if}
            </td>
            <td class="name">{item.name}</td>
            <td class="winrate">{(item.win_rate * 100).toFixed(1)}%</td>
            <td class="col-hide">{item.wins}</td>
            <td class="col-hide">{item.appearances}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
  </div> <!-- end table-wrap -->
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
  .empty { color: #999; }
  .error { color: red; }

  .locked {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 4rem 2rem;
    gap: 0.75rem;
  }

  .lock-icon {
    font-size: 3.5rem;
    line-height: 1;
  }

  .locked h2 {
    font-size: 1.6rem;
    margin: 0;
  }

  .locked p {
    color: #555;
    font-size: 1rem;
    margin: 0;
  }

  .vote-btn {
    display: inline-block;
    margin-top: 0.75rem;
    padding: 0.6rem 1.5rem;
    background: #4caf50;
    color: #fff;
    border-radius: 8px;
    text-decoration: none;
    font-weight: bold;
    font-size: 1rem;
    transition: background 0.2s;
  }
  .vote-btn:hover { background: #43a047; }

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
    transition: font-size 0.2s;
  }

  .rank { color: #999; font-size: 0.9rem; width: 2rem; }

  /* ── Gold row (1st) ── */
  tr.rank-1 {
    background: rgba(240,180,41,0.1);
  }
  tr.rank-1 td {
    padding-top: 1rem;
    padding-bottom: 1rem;
    border-bottom: 2px solid rgba(240,180,41,0.3);
  }
  .rank-1 .rank  { color: #f0b429; font-size: 1.4rem; font-weight: 800; }
  .rank-1 .name  { font-size: 1.15rem; }
  .rank-1 .winrate { font-size: 1.05rem; }
  .rank-1 .img-cell img { width: 48px; height: 48px; }

  /* ── Silver row (2nd) ── */
  tr.rank-2 {
    background: rgba(168,169,173,0.1);
  }
  tr.rank-2 td {
    padding-top: 0.8rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid rgba(168,169,173,0.25);
  }
  .rank-2 .rank  { color: #a8a9ad; font-size: 1.15rem; font-weight: 700; }
  .rank-2 .name  { font-size: 1.05rem; }
  .rank-2 .img-cell img { width: 40px; height: 40px; }

  /* ── Bronze row (3rd) ── */
  tr.rank-3 {
    background: rgba(205,127,50,0.08);
  }
  tr.rank-3 td {
    border-bottom: 1px solid rgba(205,127,50,0.2);
  }
  .rank-3 .rank  { color: #cd7f32; font-weight: 700; }

  .img-cell { width: 40px; }
  .img-cell img { width: 32px; height: 32px; image-rendering: pixelated; display: block; }
  .name { font-weight: bold; }
  .winrate { font-weight: bold; color: #4caf50; }

  /* ── Intro overlay ── */
  .intro-overlay {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: rgba(0, 0, 0, 0.82);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    cursor: pointer;
    animation: overlay-in 0.4s ease;
  }

  .intro-overlay.shrinking {
    opacity: 0;
    transition: opacity 0.5s ease;
  }

  @keyframes overlay-in {
    from { opacity: 0; }
    to   { opacity: 1; }
  }

  .intro-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
    background: #fff;
    border-radius: 20px;
    padding: 2.5rem 3rem;
    box-shadow: 0 0 60px rgba(240, 180, 41, 0.4);
    border: 3px solid #f0b429;
    animation: card-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
    transition: transform 0.5s ease, opacity 0.5s ease;
  }

  .intro-card.shrinking {
    transform: scale(0.15) translateY(-120vh);
    opacity: 0;
  }

  @keyframes card-in {
    from { transform: scale(0.5); opacity: 0; }
    to   { transform: scale(1);   opacity: 1; }
  }

  .intro-crown {
    font-size: 3rem;
    line-height: 1;
    animation: crown-bounce 0.6s 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  }

  @keyframes crown-bounce {
    from { transform: translateY(-20px) scale(0.6); opacity: 0; }
    to   { transform: translateY(0) scale(1); opacity: 1; }
  }

  .intro-rank {
    font-size: 1rem;
    font-weight: 800;
    color: #f0b429;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .intro-img {
    width: 120px;
    height: 120px;
    image-rendering: pixelated;
    border-radius: 8px;
  }

  .intro-name {
    font-size: 1.8rem;
    font-weight: 800;
    color: #111;
    text-align: center;
  }

  .intro-winrate {
    font-size: 1rem;
    font-weight: 600;
    color: #4caf50;
  }

  .intro-skip {
    color: rgba(255,255,255,0.4);
    font-size: 0.8rem;
    margin: 0;
  }

  /* ── Table visibility ── */
  .table-wrap {
    animation: table-in 0.4s ease;
  }

  .table-wrap.hidden {
    visibility: hidden;
  }

  @keyframes table-in {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 480px) {
    main { margin: 1.5rem auto; }
    h1 { font-size: 1.6rem; }

    .col-hide { display: none; }

    th, td { padding: 0.5rem 0.4rem; font-size: 0.85rem; }
    .rank { width: 1.5rem; }
  }
</style>
