<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';

  let adminToken = $state('');
  let tokenStorageWarning = $state('');

  function devFetch(url: string, options: RequestInit = {}): Promise<Response> {
    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers as Record<string, string> | undefined),
        'x-admin-token': adminToken,
      },
    });
  }

  type Universe = { id: string; name: string; slug: string; matchup_tag_id: string | null };
  type Tag = { id: string; name: string; tag_group: string | null; universe_id: string | null };
  type ItemTag = { tag_id: string; tags: Tag };
  type Item = {
    id: string;
    name: string;
    slug: string;
    image_url: string | null;
    wins: number;
    appearances: number;
    is_active: boolean;
    universes: { name: string; slug: string } | null;
    categories: { name: string; slug: string } | null;
    item_tags: { tag_id: string }[];
  };
  type DetailItem = Item & { item_tags: ItemTag[] };

  let universes = $state<Universe[]>([]);
  let items = $state<Item[]>([]);
  let allTags = $state<Tag[]>([]);
  let loading = $state(true);
  let error = $state('');
  let search = $state('');
  let selectedUniverse = $state($page.url.searchParams.get('universe') ?? '');
  let selectedTagId = $state('');
  let totalVotes = $state<number | null>(null);

  // Panel state
  let panelItem = $state<DetailItem | null>(null);
  let panelLoading = $state(false);
  let panelError = $state('');
  let confirmDelete = $state(false);
  let newTagId = $state('');
  let createTagName = $state('');
  let createTagGroup = $state('');
  let creatingTag = $state(false);
  let createTagError = $state('');

  // Multi-select state
  let selectMode = $state(false);
  let selectedIds = $state(new Set<string>());
  let bulkTagId = $state('');
  let bulkWorking = $state(false);
  let bulkError = $state('');
  let confirmBulkDelete = $state(false);

  // Add mode state
  let addMode = $state(false);
  let addName = $state('');
  let addSlug = $state('');
  let addSlugManual = $state(false);
  let addImageUrl = $state('');
  let addTagIds = $state(new Set<string>());
  let addWorking = $state(false);
  let addError = $state('');

  // Add universe state
  let addUnivMode = $state(false);
  let addUnivName = $state('');
  let addUnivSlug = $state('');
  let addUnivSlugManual = $state(false);
  let addUnivWorking = $state(false);
  let addUnivError = $state('');

  // Manage tags state
  let tagsMode = $state(false);
  let newTagName = $state('');
  let newTagGroup = $state('');
  let newTagWorking = $state(false);
  let newTagError = $state('');
  let confirmDeleteTagId = $state<string | null>(null);

  // Batch tag state
  let batchTagId = $state('');
  let batchExcludeTagId = $state('');
  let batchWorking = $state(false);
  let batchError = $state('');

  // Matchup filter state
  let matchupTagWorking = $state(false);
  let matchupTagError = $state('');

  // Derived: universe id for the currently selected universe filter
  let currentUniverseId = $derived(
    universes.find(u => u.slug === selectedUniverse)?.id ?? null
  );

  // Tags for the current universe (used in add item panel)
  let addPanelTags = $derived(
    currentUniverseId
      ? allTags.filter(t => t.universe_id === currentUniverseId)
      : []
  );

  async function load() {
    loading = true;
    error = '';
    const params = new URLSearchParams();
    if (selectedUniverse) params.set('universe', selectedUniverse);
    try {
      const [itemsRes, tagsRes] = await Promise.all([
        devFetch(`/api/dev/items?${params}`),
        devFetch('/api/dev/tags')
      ]);
      const itemsData = await itemsRes.json();
      if (!itemsRes.ok || itemsData.error) {
        error = itemsData.error ?? 'Failed to load items';
        loading = false;
        return;
      }
      const tagsData = await tagsRes.json();
      if (!tagsRes.ok || tagsData.error) {
        error = tagsData.error ?? 'Failed to load tags';
        loading = false;
        return;
      }
      universes = itemsData.universes;
      items = itemsData.items;
      totalVotes = itemsData.totalVotes ?? null;
      allTags = tagsData.tags ?? [];
    } catch (e) {
      error = 'Network error loading data';
    }
    loading = false;
  }

  function onUniverseChange() {
    selectedTagId = '';
    const params = new URLSearchParams($page.url.searchParams);
    if (selectedUniverse) params.set('universe', selectedUniverse);
    else params.delete('universe');
    goto(`?${params}`, { replaceState: true, noScroll: true });
    load();
  }

  $effect(() => {
    selectedUniverse = $page.url.searchParams.get('universe') ?? '';
  });

  onMount(() => {
    try {
      adminToken = localStorage.getItem('devAdminToken') ?? '';
    } catch {
      tokenStorageWarning = 'Token cannot be saved (storage unavailable).';
    }
    load();
  });

  let filtered = $derived(
    items.filter(i => {
      if (search.trim() && !i.name.toLowerCase().includes(search.toLowerCase()) && !i.slug.includes(search.toLowerCase())) return false;
      if (selectedTagId && !i.item_tags.some(t => t.tag_id === selectedTagId)) return false;
      return true;
    })
  );

  async function openPanel(item: Item) {
    panelItem = null;
    panelLoading = true;
    panelError = '';
    confirmDelete = false;
    newTagId = '';
    createTagName = '';
    createTagGroup = '';
    createTagError = '';

    const res = await devFetch(`/api/dev/items/${item.id}`);
    const data = await res.json();
    if (data.error) {
      panelError = data.error;
    } else {
      panelItem = data.item;
    }
    panelLoading = false;
  }

  function closePanel() {
    panelItem = null;
    panelLoading = false;
    panelError = '';
    confirmDelete = false;
  }

  async function toggleActive() {
    if (!panelItem) return;
    const newVal = !panelItem.is_active;
    const res = await devFetch(`/api/dev/items/${panelItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: newVal }),
    });
    const data = await res.json();
    if (data.error) { panelError = data.error; return; }
    panelItem = { ...panelItem, is_active: newVal };
    items = items.map(i => i.id === panelItem!.id ? { ...i, is_active: newVal } : i);
  }

  async function deleteItem() {
    if (!panelItem) return;
    const res = await devFetch(`/api/dev/items/${panelItem.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.error) { panelError = data.error; return; }
    items = items.filter(i => i.id !== panelItem!.id);
    closePanel();
  }

  async function removeTag(tagId: string) {
    if (!panelItem) return;
    const res = await devFetch(`/api/dev/items/${panelItem.id}/tags/${tagId}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.error) { panelError = data.error; return; }
    panelItem = { ...panelItem, item_tags: panelItem.item_tags.filter(t => t.tag_id !== tagId) };
  }

  async function addTag() {
    if (!panelItem || !newTagId) return;
    const res = await devFetch(`/api/dev/items/${panelItem.id}/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tag_id: newTagId }),
    });
    const data = await res.json();
    if (data.error) { panelError = data.error; return; }
    const tag = allTags.find(t => t.id === newTagId);
    if (!tag) { panelError = 'Selected tag could not be found.'; return; }
    panelItem = { ...panelItem, item_tags: [...panelItem.item_tags, { tag_id: newTagId, tags: tag }] };
    newTagId = '';
  }

  async function createAndAddTag() {
    if (!createTagName.trim()) return;
    creatingTag = true;
    createTagError = '';
    const createTagUniverseSlug = panelItem?.universes?.slug ?? selectedUniverse ?? null;
    const res = await devFetch('/api/dev/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: createTagName.trim(),
        tag_group: createTagGroup.trim() || null,
        universe_slug: createTagUniverseSlug,
      }),
    });
    const data = await res.json();
    creatingTag = false;
    if (data.error) { createTagError = data.error; return; }
    allTags = [...allTags, data.tag];
    if (panelItem) {
      const attachRes = await devFetch(`/api/dev/items/${panelItem.id}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag_id: data.tag.id }),
      });
      const attachData = await attachRes.json();
      if (!attachRes.ok || attachData.error) {
        createTagError = attachData.error || 'Failed to attach tag to item';
        return;
      }
      panelItem = { ...panelItem, item_tags: [...panelItem.item_tags, { tag_id: data.tag.id, tags: data.tag }] };
    }
    createTagName = '';
    createTagGroup = '';
  }

  let availableTags = $derived(
    panelItem
      ? allTags.filter(t => {
          const panelUniverseId = universes.find(u => u.slug === panelItem!.universes?.slug)?.id;
          const matchesPanelUniverse = panelUniverseId
            ? t.universe_id === panelUniverseId || t.universe_id === null
            : t.universe_id === null;
          if (!matchesPanelUniverse) return false;
          return !panelItem!.item_tags.some(it => it.tag_id === t.id);
        })
      : allTags
  );

  // Tags scoped to the selected universe for the page filter dropdown
  // Also includes global tags (universe_id = null) which apply to all universes
  let pageFilterTags = $derived(
    selectedUniverse
      ? allTags.filter(t => {
          const u = universes.find(u => u.slug === selectedUniverse);
          return u ? t.universe_id === u.id || t.universe_id === null : true;
        })
      : allTags
  );

  // Tags available for the bulk-tag action, scoped to the universe(s) of the selected items.
  // If selected items all share one universe → show that universe's tags + global tags.
  // If selected items span multiple universes → show only global tags.
  // If nothing is selected yet → fall back to the page-level universe filter.
  let bulkTagOptions = $derived.by(() => {
    if (selectedIds.size > 0) {
      const selectedItems = items.filter(i => selectedIds.has(i.id));
      const univSlugs = new Set(selectedItems.map(i => i.universes?.slug ?? null));
      if (univSlugs.size === 1) {
        const slug = [...univSlugs][0];
        if (slug) {
          const u = universes.find(u => u.slug === slug);
          if (u) return allTags.filter(t => t.universe_id === u.id || t.universe_id === null);
        }
        // Items have no universe → only global tags
        return allTags.filter(t => t.universe_id === null);
      }
      // Items span multiple universes → only global tags
      return allTags.filter(t => t.universe_id === null);
    }
    return pageFilterTags;
  });

  // Reset the selected bulk tag whenever it is no longer in the available options
  $effect(() => {
    if (bulkTagId && !bulkTagOptions.some(t => t.id === bulkTagId)) {
      bulkTagId = '';
    }
  });

  function toggleSelectMode() {
    selectMode = !selectMode;
    selectedIds = new Set();
    bulkError = '';
    confirmBulkDelete = false;
    if (selectMode) closePanel();
  }

  function toggleSelect(id: string) {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    selectedIds = next;
  }

  function selectAll() {
    selectedIds = new Set(filtered.map(i => i.id));
  }

  function clearSelection() {
    selectedIds = new Set();
    confirmBulkDelete = false;
    bulkError = '';
  }

  async function bulkSetActive(val: boolean) {
    bulkWorking = true;
    bulkError = '';
    const results = await Promise.all(
      [...selectedIds].map(id =>
        devFetch(`/api/dev/items/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_active: val }),
        })
      )
    );
    const failed = results.filter(r => !r.ok);
    if (failed.length > 0) {
      bulkError = `${failed.length} item(s) failed to update.`;
    } else {
      items = items.map(i => selectedIds.has(i.id) ? { ...i, is_active: val } : i);
      clearSelection();
    }
    bulkWorking = false;
  }

  async function bulkAddTag() {
    if (!bulkTagId) return;
    bulkWorking = true;
    bulkError = '';
    const ids = [...selectedIds];
    // Only add to items that don't already have the tag
    const targets = ids.filter(id => {
      const item = items.find(i => i.id === id);
      return item && !item.item_tags.some(t => t.tag_id === bulkTagId);
    });
    const results = await Promise.all(
      targets.map(id =>
        devFetch(`/api/dev/items/${id}/tags`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tag_id: bulkTagId }),
        })
      )
    );
    const failed = results.filter(r => !r.ok);
    if (failed.length > 0) {
      bulkError = `${failed.length} item(s) failed to tag.`;
      bulkWorking = false;
      return;
    }
    items = items.map(i =>
      targets.includes(i.id)
        ? { ...i, item_tags: [...i.item_tags, { tag_id: bulkTagId }] }
        : i
    );
    bulkTagId = '';
    bulkWorking = false;
    clearSelection();
  }

  async function bulkDelete() {
    bulkWorking = true;
    bulkError = '';
    const results = await Promise.all(
      [...selectedIds].map(id =>
        devFetch(`/api/dev/items/${id}`, { method: 'DELETE' })
      )
    );
    const failed = results.filter(r => !r.ok);
    if (failed.length > 0) {
      bulkError = `${failed.length} item(s) failed to delete.`;
    } else {
      items = items.filter(i => !selectedIds.has(i.id));
      clearSelection();
      confirmBulkDelete = false;
    }
    bulkWorking = false;
  }

  function slugify(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }

  $effect(() => { if (!addSlugManual) addSlug = slugify(addName); });
  $effect(() => { if (!addUnivSlugManual) addUnivSlug = slugify(addUnivName); });

  function openAdd() {
    closePanel();
    selectMode = false;
    selectedIds = new Set();
    addUnivMode = false;
    addMode = true;
    addName = '';
    addSlug = '';
    addSlugManual = false;
    addImageUrl = '';
    addTagIds = new Set();
    addError = '';
  }

  function closeAdd() {
    addMode = false;
    addError = '';
  }

  function openAddUniverse() {
    closePanel();
    closeAdd();
    selectMode = false;
    selectedIds = new Set();
    addUnivMode = true;
    addUnivName = '';
    addUnivSlug = '';
    addUnivSlugManual = false;
    addUnivError = '';
  }

  function closeAddUniverse() {
    addUnivMode = false;
    addUnivError = '';
  }

  function openTagsPanel() {
    closePanel();
    closeAdd();
    closeAddUniverse();
    selectMode = false;
    selectedIds = new Set();
    tagsMode = true;
    newTagName = '';
    newTagGroup = '';
    newTagError = '';
    confirmDeleteTagId = null;
    batchTagId = '';
    batchExcludeTagId = '';
    batchError = '';
    matchupTagError = '';
  }

  function closeTagsPanel() {
    tagsMode = false;
    newTagError = '';
    confirmDeleteTagId = null;
  }

  function toggleAddTag(id: string) {
    const next = new Set(addTagIds);
    next.has(id) ? next.delete(id) : next.add(id);
    addTagIds = next;
  }

  async function createItem() {
    if (!addName.trim() || !addSlug.trim()) { addError = 'Name and slug are required'; return; }
    addWorking = true;
    addError = '';

    const res = await devFetch('/api/dev/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: addName.trim(),
        slug: addSlug.trim(),
        universe_id: currentUniverseId ?? null,
        image_url: addImageUrl.trim() || null,
        tag_ids: [...addTagIds],
      }),
    });
    const data = await res.json();
    if (data.error) { addError = data.error; addWorking = false; return; }
    items = [data.item, ...items];
    addWorking = false;
    closeAdd();
  }

  async function createUniverse() {
    if (!addUnivName.trim() || !addUnivSlug.trim()) { addUnivError = 'Name and slug are required'; return; }
    addUnivWorking = true;
    addUnivError = '';
    const res = await devFetch('/api/dev/universes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: addUnivName.trim(), slug: addUnivSlug.trim() }),
    });
    const data = await res.json();
    if (data.error) { addUnivError = data.error; addUnivWorking = false; return; }
    universes = [...universes, data.universe];
    addUnivWorking = false;
    closeAddUniverse();
  }

  async function createTag() {
    if (!newTagName.trim()) { newTagError = 'Name is required'; return; }
    newTagWorking = true;
    newTagError = '';
    const res = await devFetch('/api/dev/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newTagName.trim(),
        tag_group: newTagGroup.trim() || null,
        universe_slug: selectedUniverse || null,
      }),
    });
    const data = await res.json();
    newTagWorking = false;
    if (data.error) { newTagError = data.error; return; }
    allTags = [...allTags, data.tag];
    newTagName = '';
    newTagGroup = '';
  }

  async function deleteTag(tagId: string) {
    const res = await devFetch(`/api/dev/tags/${tagId}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.error) { newTagError = data.error; return; }
    allTags = allTags.filter(t => t.id !== tagId);
    confirmDeleteTagId = null;
  }

  // Count of items in the current loaded list that don't already have batchTagId
  // (and optionally don't have batchExcludeTagId)
  let batchUntaggedCount = $derived(
    batchTagId ? items.filter(i => {
      if (i.item_tags.some(t => t.tag_id === batchTagId)) return false;
      if (batchExcludeTagId && i.item_tags.some(t => t.tag_id === batchExcludeTagId)) return false;
      return true;
    }).length : 0
  );

  // The matchup_tag_id for the currently selected universe
  let currentMatchupTagId = $derived(
    universes.find(u => u.slug === selectedUniverse)?.matchup_tag_id ?? null
  );

  async function tagAllUntagged() {
    if (!batchTagId) return;
    const untagged = items.filter(i => {
      if (i.item_tags.some(t => t.tag_id === batchTagId)) return false;
      if (batchExcludeTagId && i.item_tags.some(t => t.tag_id === batchExcludeTagId)) return false;
      return true;
    });
    if (untagged.length === 0) { batchError = 'All matching items already have this tag.'; return; }
    batchWorking = true;
    batchError = '';
    try {
      for (const item of untagged) {
        await devFetch(`/api/dev/items/${item.id}/tags`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tag_id: batchTagId }),
        });
        items = items.map(i =>
          i.id === item.id ? { ...i, item_tags: [...i.item_tags, { tag_id: batchTagId }] } : i
        );
      }
    } finally {
      batchWorking = false;
    }
  }

  async function saveMatchupTag(tagId: string | null) {
    if (!currentUniverseId) return;
    matchupTagWorking = true;
    matchupTagError = '';
    const res = await devFetch(`/api/dev/universes/${currentUniverseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matchup_tag_id: tagId || null }),
    });
    const data = await res.json();
    matchupTagWorking = false;
    if (data.error) { matchupTagError = data.error; return; }
    universes = universes.map(u => u.id === currentUniverseId ? data.universe : u);
  }
</script>

<main>
  <a href="/" class="back">← Vote</a>
  <h1>Dev — All Items</h1>
  <p class="subtitle">
    Click an item to edit it. Inactive items are hidden from public pages.
    {#if totalVotes !== null}
      · <strong>{totalVotes.toLocaleString()}</strong> total votes cast
    {/if}
  </p>

  <div class="token-bar">
    <label for="admin-token">🔑 Admin token</label>
    <input
      id="admin-token"
      type="password"
      placeholder="Enter DEV_ADMIN_TOKEN…"
      bind:value={adminToken}
      oninput={() => {
        try {
          localStorage.setItem('devAdminToken', adminToken);
          tokenStorageWarning = '';
        } catch {
          tokenStorageWarning = 'Token cannot be saved (storage unavailable).';
        }
      }}
    />
    <button class="btn-reload" onclick={load}>Reload</button>
    <button class="btn-reset-gate" onclick={() => { try { localStorage.removeItem('vote_count'); } catch {} alert('Vote gate reset — refresh the main page to see the locked state.'); }}>Reset vote gate</button>
    {#if tokenStorageWarning}
      <span class="token-warning">⚠ {tokenStorageWarning}</span>
    {/if}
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
    {#if pageFilterTags.length > 0}
      <select bind:value={selectedTagId}>
        <option value="">All tags</option>
        {#each pageFilterTags as t}
          <option value={t.id}>{t.tag_group ? `${t.tag_group}: ` : ''}{t.name}</option>
        {/each}
      </select>
    {/if}
    {#if !loading}
      <span class="count">{filtered.length} item{filtered.length === 1 ? '' : 's'}</span>
    {/if}
    <button class="btn-select" class:active={selectMode} onclick={toggleSelectMode}>
      {selectMode ? '✕ Cancel' : '☑ Select'}
    </button>
    <button class="btn-add-item" onclick={openAdd} style="margin-left: auto">+ Add item</button>
    <button class="btn-add-univ" onclick={openTagsPanel}>🏷 Tags</button>
    <button class="btn-add-univ" onclick={openAddUniverse}>+ New Universe</button>
  </div>

  {#if loading}
    <div class="grid">
      {#each Array(24) as _, i}
        <div class="card skeleton">
          <div class="skel-img"></div>
          <div class="skel-name" style="width: {50 + (i * 23) % 50}%"></div>
          <div class="skel-meta" style="width: {40 + (i * 17) % 40}%"></div>
        </div>
      {/each}
    </div>
  {:else if error}
    <p class="error">⚠ {error}</p>
  {:else if filtered.length === 0}
    <p class="empty">No items found{search ? ` for "${search}"` : ''}</p>
  {:else}
    <div class="grid">
      {#each filtered as item (item.id)}
        <button
          class="card"
          class:inactive={!item.is_active}
          class:selected={selectedIds.has(item.id)}
          onclick={() => selectMode ? toggleSelect(item.id) : openPanel(item)}
        >
          {#if selectMode}
            <span class="check-indicator">{selectedIds.has(item.id) ? '✓' : ''}</span>
          {/if}
          <div class="img-wrap">
            {#if item.image_url}
              <img src={item.image_url} alt={item.name} loading="lazy" />
            {:else}
              <div class="no-img">?</div>
            {/if}
          </div>
          {#if !item.is_active}
            <span class="inactive-badge">Inactive</span>
          {/if}
          <span class="name">{item.name}</span>
          <span class="meta">{item.universes?.name ?? '—'} · {item.categories?.name ?? '—'}</span>
          <span class="stats">{item.wins}W / {item.appearances}A</span>
        </button>
      {/each}
    </div>
  {/if}
</main>

<!-- Bulk action bar -->
{#if selectMode}
  <div class="bulk-bar">
    <span class="bulk-count">
      {selectedIds.size} selected
    </span>
    <button class="bulk-link" onclick={selectAll} disabled={selectedIds.size === filtered.length}>
      Select all ({filtered.length})
    </button>
    <button class="bulk-link" onclick={clearSelection} disabled={selectedIds.size === 0}>
      Clear
    </button>
    <div class="bulk-divider"></div>
    <button class="bulk-btn green" onclick={() => bulkSetActive(true)} disabled={bulkWorking || selectedIds.size === 0}>
      Activate
    </button>
    <button class="bulk-btn gray" onclick={() => bulkSetActive(false)} disabled={bulkWorking || selectedIds.size === 0}>
      Deactivate
    </button>
    {#if bulkTagOptions.length > 0}
      <div class="bulk-tag-row">
        <select bind:value={bulkTagId} disabled={bulkWorking || selectedIds.size === 0}>
          <option value="">Add tag…</option>
          {#each bulkTagOptions as t}
            <option value={t.id}>{t.tag_group ? `${t.tag_group}: ` : ''}{t.name}</option>
          {/each}
        </select>
        <button class="bulk-btn green" onclick={bulkAddTag} disabled={bulkWorking || !bulkTagId || selectedIds.size === 0}>
          Add
        </button>
      </div>
    {/if}
    {#if confirmBulkDelete}
      <span class="bulk-confirm-text">Delete {selectedIds.size} item{selectedIds.size === 1 ? '' : 's'}?</span>
      <button class="bulk-btn red" onclick={bulkDelete} disabled={bulkWorking}>Yes, delete</button>
      <button class="bulk-btn gray" onclick={() => confirmBulkDelete = false}>Cancel</button>
    {:else}
      <button class="bulk-btn red" onclick={() => confirmBulkDelete = true} disabled={bulkWorking || selectedIds.size === 0}>
        Delete
      </button>
    {/if}
    {#if bulkError}<span class="bulk-error">{bulkError}</span>{/if}
  </div>
{/if}

<!-- Add item panel -->
{#if addMode}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="overlay" onclick={closeAdd}></div>
  <aside class="panel">
    <button class="panel-close" onclick={closeAdd}>✕</button>
    <h2>Add item</h2>
    {#if selectedUniverse}
      <p class="panel-meta">Universe: <strong>{universes.find(u => u.slug === selectedUniverse)?.name}</strong></p>
    {:else}
      <p class="tags-disabled-note" style="margin:0">No universe selected — item will have no universe.</p>
    {/if}

    <label class="field-label">
      Name *
      <input type="text" placeholder="e.g. Diamond Ore" bind:value={addName} />
    </label>

    <label class="field-label">
      Slug *
      <div class="slug-row">
        <input
          type="text"
          placeholder="e.g. diamond_ore"
          bind:value={addSlug}
          oninput={() => (addSlugManual = true)}
        />
        {#if addSlugManual}
          <button class="slug-reset" onclick={() => { addSlugManual = false; addSlug = slugify(addName); }}>Auto</button>
        {/if}
      </div>
    </label>

    <label class="field-label">
      Image URL <span class="opt">(optional)</span>
      <input type="url" placeholder="https://…" bind:value={addImageUrl} />
    </label>

    {#if addPanelTags.length > 0}
      <div class="field-label">
        Tags <span class="opt">(optional — click to toggle)</span>
        <div class="tag-list" style="margin-top:0.35rem">
          {#each addPanelTags as t (t.id)}
            <button
              class="tag-chip"
              class:tag-selected={addTagIds.has(t.id)}
              onclick={() => toggleAddTag(t.id)}
            >
              {#if t.tag_group}<em>{t.tag_group}:</em>{/if}
              {t.name}
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#if addError}<p class="error small">{addError}</p>{/if}

    <div class="add-actions">
      <button class="btn-add" onclick={createItem} disabled={addWorking || !addName.trim() || !addSlug.trim()}>
        {addWorking ? 'Creating…' : 'Create item'}
      </button>
      <button class="btn-cancel" onclick={closeAdd}>Cancel</button>
    </div>
  </aside>
{/if}

<!-- Add universe panel -->
{#if addUnivMode}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="overlay" onclick={closeAddUniverse}></div>
  <aside class="panel">
    <button class="panel-close" onclick={closeAddUniverse}>✕</button>
    <h2>Add universe</h2>

    <label class="field-label">
      Name *
      <input type="text" placeholder="e.g. Minecraft" bind:value={addUnivName} />
    </label>

    <label class="field-label">
      Slug *
      <div class="slug-row">
        <input
          type="text"
          placeholder="e.g. minecraft"
          bind:value={addUnivSlug}
          oninput={() => (addUnivSlugManual = true)}
        />
        {#if addUnivSlugManual}
          <button class="slug-reset" onclick={() => { addUnivSlugManual = false; addUnivSlug = slugify(addUnivName); }}>Auto</button>
        {/if}
      </div>
    </label>

    {#if addUnivError}<p class="error small">{addUnivError}</p>{/if}

    <div class="add-actions">
      <button class="btn-add" onclick={createUniverse} disabled={addUnivWorking || !addUnivName.trim() || !addUnivSlug.trim()}>
        {addUnivWorking ? 'Creating…' : 'Create universe'}
      </button>
      <button class="btn-cancel" onclick={closeAddUniverse}>Cancel</button>
    </div>
  </aside>
{/if}

<!-- Manage tags panel -->
{#if tagsMode}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="overlay" onclick={closeTagsPanel}></div>
  <aside class="panel">
    <button class="panel-close" onclick={closeTagsPanel}>✕</button>
    <h2>Manage Tags</h2>
    {#if selectedUniverse}
      <p class="panel-meta">Universe: <strong>{universes.find(u => u.slug === selectedUniverse)?.name}</strong></p>
    {:else}
      <p class="tags-disabled-note" style="margin:0">Showing tags across all universes. Select a universe to filter.</p>
    {/if}

    <hr />
    <h3>Create tag</h3>
    <label class="field-label">
      Name *
      <input type="text" placeholder="e.g. Transparent" bind:value={newTagName} />
    </label>
    <label class="field-label">
      Group <span class="opt">(optional)</span>
      <input type="text" placeholder="e.g. type, rarity" bind:value={newTagGroup} />
    </label>
    {#if newTagError}<p class="error small">{newTagError}</p>{/if}
    <button class="btn-add" onclick={createTag} disabled={newTagWorking || !newTagName.trim()}>
      {newTagWorking ? 'Creating…' : 'Create tag'}
    </button>

    <hr />
    <h3>
      Tags
      {#if selectedUniverse}
        in {universes.find(u => u.slug === selectedUniverse)?.name}
      {/if}
      <span class="opt">({pageFilterTags.length})</span>
    </h3>

    {#if pageFilterTags.length === 0}
      <p class="no-tags">No tags yet.</p>
    {:else}
      <div class="tag-manage-list">
        {#each pageFilterTags as t (t.id)}
          <div class="tag-manage-row">
            <span class="tag-manage-name">
              {#if t.tag_group}<em class="tag-group-label">{t.tag_group}:</em>{/if}
              {t.name}
            </span>
            {#if !selectedUniverse}
              <span class="tag-universe-label">{universes.find(u => u.id === t.universe_id)?.name ?? '—'}</span>
            {/if}
            {#if confirmDeleteTagId === t.id}
              <span class="tag-confirm-text">Delete?</span>
              <button class="tag-del-confirm" onclick={() => deleteTag(t.id)}>Yes</button>
              <button class="tag-del-cancel" onclick={() => confirmDeleteTagId = null}>No</button>
            {:else}
              <button class="tag-del-btn" onclick={() => confirmDeleteTagId = t.id}>✕</button>
            {/if}
          </div>
        {/each}
      </div>
    {/if}

    {#if selectedUniverse}
      <hr />
      <h3>Batch tag</h3>
      <p class="tags-disabled-note" style="margin:0 0 0.5rem">Apply a tag to items in this universe. Optionally skip items that already have a certain tag.</p>
      {#if pageFilterTags.length === 0}
        <p class="no-tags">No tags for this universe yet.</p>
      {:else}
        <label class="field-label">
          Tag to apply
          <select bind:value={batchTagId}>
            <option value="">Pick a tag…</option>
            {#each pageFilterTags as t}
              <option value={t.id}>{t.tag_group ? `${t.tag_group}: ` : ''}{t.name}</option>
            {/each}
          </select>
        </label>
        <label class="field-label">
          Skip items that have <span class="opt">(optional)</span>
          <select bind:value={batchExcludeTagId}>
            <option value="">No exclusion — tag all</option>
            {#each pageFilterTags.filter(t => t.id !== batchTagId) as t}
              <option value={t.id}>{t.tag_group ? `${t.tag_group}: ` : ''}{t.name}</option>
            {/each}
          </select>
        </label>
        {#if batchTagId}
          <p class="batch-count">{batchUntaggedCount} item{batchUntaggedCount === 1 ? '' : 's'} will be tagged</p>
        {/if}
        {#if batchError}<p class="error small">{batchError}</p>{/if}
        <button class="btn-add" onclick={tagAllUntagged} disabled={batchWorking || !batchTagId || batchUntaggedCount === 0}>
          {batchWorking ? 'Tagging…' : batchTagId ? `Apply to ${batchUntaggedCount} item${batchUntaggedCount === 1 ? '' : 's'}` : 'Apply'}
        </button>
      {/if}

      <hr />
      <h3>Matchup filter</h3>
      <p class="tags-disabled-note" style="margin:0 0 0.5rem">Only items with this tag will appear in voting. Leave empty to show all active items.</p>
      {#if pageFilterTags.length === 0}
        <p class="no-tags">No tags for this universe yet.</p>
      {:else}
        <label class="field-label">
          Required tag
          <select
            value={currentMatchupTagId ?? ''}
            onchange={(e) => saveMatchupTag((e.target as HTMLSelectElement).value || null)}
            disabled={matchupTagWorking}
          >
            <option value="">All active items (no filter)</option>
            {#each pageFilterTags as t}
              <option value={t.id}>{t.tag_group ? `${t.tag_group}: ` : ''}{t.name}</option>
            {/each}
          </select>
        </label>
        {#if matchupTagError}<p class="error small">{matchupTagError}</p>{/if}
        {#if matchupTagWorking}<p class="no-tags">Saving…</p>{/if}
      {/if}
    {/if}
  </aside>
{/if}

<!-- Detail panel -->
{#if panelLoading || panelItem || panelError}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="overlay" onclick={closePanel}></div>
  <aside class="panel">
    <button class="panel-close" onclick={closePanel}>✕</button>

    {#if panelLoading}
      <div class="panel-skel">
        <div class="ps-img"></div>
        <div class="ps-title"></div>
        <div class="ps-bar"></div>
        <div class="ps-bar short"></div>
      </div>
    {:else if panelError}
      <p class="error">⚠ {panelError}</p>
    {:else if panelItem}
      <div class="panel-img-wrap">
        {#if panelItem.image_url}
          <img src={panelItem.image_url} alt={panelItem.name} />
        {:else}
          <div class="panel-no-img">?</div>
        {/if}
      </div>

      <h2>{panelItem.name}</h2>
      <p class="panel-slug">{panelItem.slug}</p>
      <p class="panel-meta">{panelItem.universes?.name ?? '—'} · {panelItem.categories?.name ?? '—'}</p>

      <div class="stat-row">
        <span>Wins</span><strong>{panelItem.wins}</strong>
      </div>
      <div class="stat-row">
        <span>Appearances</span><strong>{panelItem.appearances}</strong>
      </div>
      <div class="stat-row">
        <span>Win Rate</span>
        <strong class="winrate">
          {panelItem.appearances > 0 ? ((panelItem.wins / panelItem.appearances) * 100).toFixed(1) : '—'}%
        </strong>
      </div>

      <hr />

      <div class="toggle-row">
        <span>Status</span>
        <button
          class="toggle-btn"
          class:active={panelItem.is_active}
          onclick={toggleActive}
        >
          {panelItem.is_active ? '✓ Active' : '✗ Inactive'}
        </button>
      </div>

      <hr />

      <h3>Tags</h3>
      <div class="tag-picker">
        <p class="tag-picker-label">Active — click to remove</p>
        {#if panelItem.item_tags.length > 0}
          <div class="tag-list">
            {#each panelItem.item_tags as it (it.tag_id)}
              <button class="tag-chip tag-chip-active" onclick={() => removeTag(it.tag_id)}>
                {#if it.tags.tag_group}<em>{it.tags.tag_group}:</em>{/if}
                {it.tags.name}
                <span class="tag-remove-x">✕</span>
              </button>
            {/each}
          </div>
        {:else}
          <p class="no-tags">No tags active for this item.</p>
        {/if}
        {#if availableTags.length > 0}
          <p class="tag-picker-label" style="margin-top:0.5rem">Available — click to add</p>
          <div class="tag-list">
            {#each availableTags as t (t.id)}
              <button class="tag-chip tag-chip-available" onclick={() => { newTagId = t.id; addTag(); }}>
                {#if t.tag_group}<em>{t.tag_group}:</em>{/if}
                {t.name}
              </button>
            {/each}
          </div>
        {:else if panelItem.item_tags.length > 0}
          <p class="no-tags" style="margin-top:0.5rem">All tags are already active.</p>
        {/if}
        {#if panelItem.item_tags.length === 0 && availableTags.length === 0}
          <p class="no-tags">No tags for this universe yet.</p>
        {/if}
      </div>

      <details class="create-tag">
        <summary>Create new tag</summary>
        <div class="create-tag-form">
          <input type="text" placeholder="Tag name *" bind:value={createTagName} />
          <input type="text" placeholder="Group (e.g. type, rarity)" bind:value={createTagGroup} />
          {#if createTagError}<p class="error small">{createTagError}</p>{/if}
          <button class="btn-add" onclick={createAndAddTag} disabled={creatingTag || !createTagName.trim()}>
            {creatingTag ? 'Creating…' : 'Create & add'}
          </button>
        </div>
      </details>

      <hr />

      {#if confirmDelete}
        <p class="confirm-text">Are you sure? This permanently deletes <strong>{panelItem.name}</strong>.</p>
        <div class="confirm-row">
          <button class="btn-danger" onclick={deleteItem}>Yes, delete</button>
          <button class="btn-cancel" onclick={() => confirmDelete = false}>Cancel</button>
        </div>
      {:else}
        <button class="btn-danger" onclick={() => confirmDelete = true}>Delete item</button>
      {/if}
    {/if}
  </aside>
{/if}

<style>
  main {
    font-family: sans-serif;
    max-width: 1100px;
    margin: 3rem auto;
    padding: 0 1rem;
  }

  .back { color: #666; text-decoration: none; font-size: 0.9rem; }
  .back:hover { color: #333; }

  h1 { font-size: 2rem; margin: 0.5rem 0 0.25rem; }
  .subtitle { color: #888; font-size: 0.9rem; margin-bottom: 1.5rem; }

  .token-bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 1rem;
    padding: 0.5rem 0.75rem;
    background: #fffbeb;
    border: 1.5px solid #f59e0b;
    border-radius: 8px;
    font-size: 0.9rem;
  }
  .token-bar label { color: #92400e; white-space: nowrap; }
  .token-bar input[type="password"] {
    flex: 1;
    max-width: 320px;
    padding: 0.375rem 0.625rem;
    border: 1.5px solid #d97706;
    border-radius: 6px;
    font-size: 0.9rem;
    outline: none;
    background: #fff;
  }
  .token-bar input[type="password"]:focus { border-color: #b45309; }
  .btn-reload {
    padding: 0.375rem 0.75rem;
    background: #f59e0b;
    color: #fff;
    border: none;
    border-radius: 6px;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .btn-reload:hover { background: #d97706; }

  .btn-reset-gate {
    padding: 0.375rem 0.75rem;
    background: #6b7280;
    color: #fff;
    border: none;
    border-radius: 6px;
    font-size: 0.85rem;
    cursor: pointer;
  }
  .btn-reset-gate:hover { background: #4b5563; }

  .token-warning { color: #b45309; font-size: 0.82rem; }

  .controls {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
  }

  select {
    padding: 0.5rem 0.75rem;
    border: 1.5px solid #ddd;
    border-radius: 8px;
    font-size: 0.95rem;
    background: #fff;
    outline: none;
    transition: border-color 0.15s;
  }
  select:focus { border-color: #4caf50; }

  input[type="search"], input[type="text"] {
    padding: 0.5rem 0.875rem;
    border: 1.5px solid #ddd;
    border-radius: 8px;
    font-size: 0.95rem;
    outline: none;
    transition: border-color 0.15s;
    background: #fff;
  }
  input[type="search"] { flex: 1; max-width: 360px; }
  input[type="search"]:focus, input[type="text"]:focus { border-color: #4caf50; }

  .count { color: #999; font-size: 0.85rem; }

  .btn-select {
    padding: 0.45rem 1rem;
    border: 1.5px solid #ddd; border-radius: 8px;
    background: #fff; color: #555; font-size: 0.88rem;
    cursor: pointer; transition: background 0.15s, border-color 0.15s, color 0.15s;
    font-family: inherit;
  }
  .btn-select:hover { border-color: #4caf50; color: #2e7d32; }
  .btn-select.active { background: #f0faf0; border-color: #4caf50; color: #2e7d32; font-weight: 600; }
  .empty { color: #999; margin-top: 3rem; text-align: center; }
  .error { color: #c0392b; margin-top: 2rem; }
  .error.small { margin: 0; font-size: 0.8rem; }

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
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 0.75rem 0.5rem;
    border: 1.5px solid #eee;
    border-radius: 10px;
    background: #fff;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s, transform 0.1s, box-shadow 0.15s;
    font-family: inherit;
  }
  .card:hover {
    border-color: #4caf50;
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  }
  .card.inactive { opacity: 0.45; border-style: dashed; }
  .card.selected { border-color: #4caf50; background: #f0faf0; box-shadow: 0 0 0 2px #4caf5055; }

  .check-indicator {
    position: absolute; top: 4px; left: 6px;
    font-size: 0.75rem; color: #2e7d32; font-weight: 700;
    width: 16px; height: 16px;
    display: flex; align-items: center; justify-content: center;
  }

  .inactive-badge {
    position: absolute;
    top: 4px; right: 4px;
    font-size: 0.6rem;
    background: #f44336;
    color: #fff;
    padding: 1px 5px;
    border-radius: 4px;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .img-wrap { width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; }
  .img-wrap img { width: 64px; height: 64px; image-rendering: pixelated; }
  .no-img {
    width: 64px; height: 64px;
    background: #f5f5f5; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #bbb; font-size: 1.5rem;
  }
  .name { font-size: 0.78rem; font-weight: 600; color: #333; line-height: 1.3; word-break: break-word; }
  .meta { font-size: 0.7rem; color: #aaa; }
  .stats { font-size: 0.7rem; color: #4caf50; font-weight: 600; }

  .card.skeleton { pointer-events: none; border-color: #eee; }
  .skel-img {
    width: 64px; height: 64px; border-radius: 8px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%; animation: shimmer 1.2s infinite linear;
  }
  .skel-name, .skel-meta {
    height: 11px; border-radius: 4px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%; animation: shimmer 1.2s infinite linear;
  }

  .overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.3);
    z-index: 110;
  }

  .panel {
    position: fixed; top: 0; right: 0;
    width: min(380px, 100vw);
    height: 100dvh;
    background: #fff;
    z-index: 120;
    overflow-y: auto;
    padding: 2rem 1.5rem;
    box-shadow: -4px 0 24px rgba(0,0,0,0.12);
    display: flex; flex-direction: column; gap: 0.6rem;
  }

  .panel-close {
    position: absolute; top: 1rem; right: 1rem;
    border: none; background: none;
    font-size: 1.1rem; cursor: pointer; color: #999;
    padding: 0.25rem 0.5rem; border-radius: 6px;
  }
  .panel-close:hover { background: #f0f0f0; color: #333; }

  .panel-img-wrap { display: flex; justify-content: center; margin-bottom: 0.5rem; }
  .panel-img-wrap img { width: 80px; height: 80px; image-rendering: pixelated; }
  .panel-no-img {
    width: 80px; height: 80px; background: #f5f5f5; border-radius: 10px;
    display: flex; align-items: center; justify-content: center; font-size: 2rem; color: #bbb;
  }

  .panel h2 { margin: 0; font-size: 1.3rem; text-align: center; }
  .panel-slug { color: #aaa; font-size: 0.78rem; text-align: center; margin: 0; font-family: monospace; }
  .panel-meta { color: #888; font-size: 0.82rem; text-align: center; margin: 0; }

  .stat-row { display: flex; justify-content: space-between; font-size: 0.9rem; color: #555; }
  .winrate { color: #4caf50; }

  hr { border: none; border-top: 1px solid #eee; margin: 0.25rem 0; }

  .toggle-row {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 0.9rem; color: #555;
  }
  .toggle-btn {
    padding: 0.3rem 0.85rem; border-radius: 6px;
    border: 1.5px solid #ddd; background: #f5f5f5; color: #888;
    font-size: 0.82rem; font-weight: 600; cursor: pointer;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
  }
  .toggle-btn.active { background: #e8f5e9; color: #2e7d32; border-color: #4caf50; }
  .toggle-btn:hover { opacity: 0.8; }

  .panel h3 { font-size: 0.9rem; font-weight: 700; color: #333; margin: 0; }
  .no-tags { color: #bbb; font-size: 0.82rem; margin: 0; }

  .tag-list { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .tag-picker { display: flex; flex-direction: column; gap: 0.5rem; }
  .tag-picker-label { font-size: 0.72rem; color: #999; margin: 0; text-transform: uppercase; letter-spacing: 0.04em; }

  .tag-chip {
    display: inline-flex; align-items: center; gap: 0.3rem;
    padding: 0.25rem 0.6rem;
    border-radius: 999px; font-size: 0.78rem;
    cursor: pointer; border: 1px solid transparent;
    background: none; transition: background 0.12s, border-color 0.12s;
  }
  .tag-chip em { font-style: normal; font-size: 0.72rem; }

  .tag-chip-active {
    background: #f0f4ff; border-color: #c7d2fe; color: #3730a3;
  }
  .tag-chip-active em { color: #818cf8; }
  .tag-chip-active:hover { background: #fee2e2; border-color: #fca5a5; color: #b91c1c; }
  .tag-chip-active:hover .tag-remove-x { opacity: 1; }
  .tag-remove-x { font-size: 0.68rem; opacity: 0.4; transition: opacity 0.12s; }

  .tag-chip-available {
    background: #f9fafb; border-color: #e5e7eb; color: #6b7280;
  }
  .tag-chip-available em { color: #9ca3af; }
  .tag-chip-available:hover { background: #e8f5e9; border-color: #a5d6a7; color: #2e7d32; }

  .btn-add {
    padding: 0.4rem 0.85rem;
    background: #4caf50; color: #fff; border: none;
    border-radius: 7px; font-size: 0.82rem; font-weight: 600;
    cursor: pointer; white-space: nowrap; transition: background 0.15s;
  }
  .btn-add:hover:not(:disabled) { background: #43a047; }
  .btn-add:disabled { opacity: 0.4; cursor: default; }

  .create-tag summary { font-size: 0.82rem; color: #888; cursor: pointer; user-select: none; }
  .create-tag-form { display: flex; flex-direction: column; gap: 0.4rem; margin-top: 0.5rem; }
  .create-tag-form input { font-size: 0.85rem; padding: 0.4rem 0.6rem; }

  .btn-danger {
    padding: 0.45rem 1rem;
    background: #fee2e2; color: #b91c1c; border: 1.5px solid #fca5a5;
    border-radius: 7px; font-size: 0.85rem; font-weight: 600;
    cursor: pointer; transition: background 0.15s; align-self: flex-start;
  }
  .btn-danger:hover { background: #fecaca; }

  .btn-cancel {
    padding: 0.45rem 1rem;
    background: #f5f5f5; color: #555; border: 1.5px solid #ddd;
    border-radius: 7px; font-size: 0.85rem; cursor: pointer;
  }

  .confirm-text { font-size: 0.85rem; color: #555; margin: 0; }
  .confirm-row { display: flex; gap: 0.5rem; }

  .bulk-bar {
    position: fixed; bottom: 0; left: 0; right: 0;
    background: #1e1e1e; color: #fff;
    display: flex; align-items: center; gap: 0.6rem;
    padding: 0.75rem 1.5rem;
    z-index: 130; flex-wrap: wrap;
    box-shadow: 0 -2px 16px rgba(0,0,0,0.25);
  }
  .bulk-count { font-weight: 700; font-size: 0.9rem; color: #fff; white-space: nowrap; }
  .bulk-link {
    background: none; border: none; color: #a3e635;
    font-size: 0.82rem; cursor: pointer; padding: 0;
    text-decoration: underline; white-space: nowrap;
  }
  .bulk-link:disabled { opacity: 0.35; cursor: default; }
  .bulk-divider { flex: 1; }
  .bulk-tag-row { display: flex; gap: 0.4rem; align-items: center; }
  .bulk-tag-row select {
    font-size: 0.82rem; padding: 0.3rem 0.5rem;
    border-radius: 6px; border: none; background: #333; color: #fff;
  }
  .bulk-btn {
    padding: 0.35rem 0.85rem; border-radius: 6px; border: none;
    font-size: 0.82rem; font-weight: 600; cursor: pointer;
    transition: opacity 0.15s; white-space: nowrap;
  }
  .bulk-btn:disabled { opacity: 0.35; cursor: default; }
  .bulk-btn.green { background: #4caf50; color: #fff; }
  .bulk-btn.green:hover:not(:disabled) { background: #43a047; }
  .bulk-btn.gray { background: #444; color: #eee; }
  .bulk-btn.gray:hover:not(:disabled) { background: #555; }
  .bulk-btn.red { background: #ef4444; color: #fff; }
  .bulk-btn.red:hover:not(:disabled) { background: #dc2626; }
  .bulk-confirm-text { font-size: 0.82rem; color: #fca5a5; white-space: nowrap; }
  .bulk-error { color: #fca5a5; font-size: 0.8rem; }

  .btn-add-item {
    padding: 0.45rem 1rem;
    background: #4caf50; color: #fff; border: none;
    border-radius: 8px; font-size: 0.88rem; font-weight: 600;
    cursor: pointer; transition: background 0.15s; font-family: inherit;
  }
  .btn-add-item:hover { background: #43a047; }

  .btn-add-univ {
    padding: 0.45rem 1rem;
    background: #fff; color: #555; border: 1.5px solid #ddd;
    border-radius: 8px; font-size: 0.88rem; font-weight: 600;
    cursor: pointer; transition: background 0.15s, border-color 0.15s; font-family: inherit;
  }
  .btn-add-univ:hover { border-color: #4caf50; color: #2e7d32; }

  .field-label {
    display: flex; flex-direction: column; gap: 0.3rem;
    font-size: 0.85rem; font-weight: 600; color: #444;
  }
  .field-label input[type="text"], .field-label input[type="url"], .field-label select {
    font-size: 0.88rem; padding: 0.4rem 0.6rem;
    border: 1.5px solid #ddd; border-radius: 7px;
    outline: none; background: #fff; transition: border-color 0.15s; font-family: inherit;
  }
  .field-label input:focus, .field-label select:focus { border-color: #4caf50; }

  .slug-row { display: flex; gap: 0.4rem; align-items: center; }
  .slug-row input { flex: 1; }
  .slug-reset {
    padding: 0.3rem 0.6rem; font-size: 0.78rem;
    border: 1px solid #ddd; border-radius: 6px;
    background: #f5f5f5; color: #666; cursor: pointer; white-space: nowrap;
  }
  .slug-reset:hover { background: #e8e8e8; }

  .opt { font-weight: 400; color: #aaa; font-size: 0.78rem; }

  .tag-chip.tag-selected { background: #e8f5e9; border-color: #4caf50; color: #2e7d32; }
  .tag-chip.tag-selected em { color: #66bb6a; }

  .tags-disabled-note { font-size: 0.8rem; color: #aaa; margin: 0.25rem 0 0; font-weight: 400; }

  .tag-manage-list { display: flex; flex-direction: column; gap: 0.3rem; }
  .batch-count { font-size: 0.82rem; color: #555; margin: 0.25rem 0; }
  .tag-manage-row {
    display: flex; align-items: center; gap: 0.4rem;
    padding: 0.35rem 0.5rem;
    background: #f9f9f9; border: 1px solid #eee; border-radius: 7px;
  }
  .tag-manage-name { flex: 1; font-size: 0.85rem; color: #333; }
  .tag-universe-label { font-size: 0.75rem; color: #aaa; font-style: italic; margin-right: 0.25rem; }
  .tag-group-label { font-style: normal; color: #818cf8; font-size: 0.78rem; margin-right: 0.2rem; }
  .tag-del-btn {
    background: none; border: none; cursor: pointer;
    color: #ccc; font-size: 0.8rem; padding: 0 0.25rem; line-height: 1;
    transition: color 0.15s;
  }
  .tag-del-btn:hover { color: #ef4444; }
  .tag-confirm-text { font-size: 0.78rem; color: #ef4444; }
  .tag-del-confirm {
    padding: 0.2rem 0.5rem; border-radius: 5px; border: none;
    background: #ef4444; color: #fff; font-size: 0.75rem; cursor: pointer;
  }
  .tag-del-cancel {
    padding: 0.2rem 0.5rem; border-radius: 5px; border: 1px solid #ddd;
    background: #fff; color: #666; font-size: 0.75rem; cursor: pointer;
  }

  .add-actions { display: flex; gap: 0.5rem; align-items: center; margin-top: 0.5rem; }

  .panel-skel { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; margin-top: 1rem; }
  .ps-img {
    width: 80px; height: 80px; border-radius: 10px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%; animation: shimmer 1.2s infinite linear;
  }
  .ps-title {
    width: 160px; height: 22px; border-radius: 6px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%; animation: shimmer 1.2s infinite linear;
  }
  .ps-bar {
    width: 100%; height: 14px; border-radius: 4px;
    background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
    background-size: 400px 100%; animation: shimmer 1.2s infinite linear;
  }
  .ps-bar.short { width: 60%; }
</style>
