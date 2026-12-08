<script>
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';
  import { allExercises, addCustomExercise, db } from '../lib/db.svelte.js';
  import { MUSCLES, EQUIPMENT, TYPES, normalizeName } from '../lib/exercises.js';

  let { open = false, title = 'Add exercise', onclose, onpick } = $props();

  let query = $state('');
  let muscle = $state('All');
  let creating = $state(false);
  let form = $state({ name: '', muscle: 'Chest', equipment: 'Barbell', type: 'weight' });

  // Exercises used recently float to the top
  const recentIds = $derived.by(() => {
    const seen = new Set();
    for (const h of db.history.slice(0, 20)) for (const e of h.exercises) seen.add(e.exerciseId);
    return seen;
  });

  const results = $derived.by(() => {
    const q = normalizeName(query);
    let list = allExercises();
    if (muscle !== 'All') list = list.filter((e) => e.muscle === muscle);
    if (q) list = list.filter((e) => normalizeName(e.name).includes(q) || normalizeName(e.equipment).includes(q) || normalizeName(e.muscle).includes(q));
    return list.sort((a, b) => (recentIds.has(b.id) ? 1 : 0) - (recentIds.has(a.id) ? 1 : 0));
  });

  function pick(id) {
    onpick?.(id);
    query = '';
    creating = false;
  }

  function startCreate() {
    form = { name: query.trim(), muscle: muscle !== 'All' ? muscle : 'Chest', equipment: 'Barbell', type: 'weight' };
    creating = true;
  }

  function saveCustom() {
    if (!form.name.trim()) return;
    const ex = addCustomExercise(form);
    pick(ex.id);
  }
</script>

<Sheet {open} {title} full onclose={() => { creating = false; onclose?.(); }}>
  {#if creating}
    <label class="field"><span>Name</span>
      <input class="input" bind:value={form.name} placeholder="e.g. Landmine Press" autocomplete="off" />
    </label>
    <label class="field"><span>Tracks</span>
      <div class="segmented wrap">
        {#each TYPES as t (t.id)}
          <button class:on={form.type === t.id} onclick={() => (form.type = t.id)}>{t.label}</button>
        {/each}
      </div>
    </label>
    <div class="two">
      <label class="field"><span>Muscle group</span>
        <select class="input" bind:value={form.muscle}>{#each MUSCLES as m}<option>{m}</option>{/each}<option>Other</option></select>
      </label>
      <label class="field"><span>Equipment</span>
        <select class="input" bind:value={form.equipment}>{#each EQUIPMENT as m}<option>{m}</option>{/each}</select>
      </label>
    </div>
    <div class="two">
      <button class="btn" onclick={() => (creating = false)}>Back</button>
      <button class="btn primary" disabled={!form.name.trim()} onclick={saveCustom}>Create & add</button>
    </div>
  {:else}
    <div class="search">
      <Icon name="search" size={18} />
      <input class="grow" type="search" placeholder="Search {allExercises().length} exercises" bind:value={query} autocomplete="off" />
    </div>
    <div class="chips">
      {#each ['All', ...MUSCLES] as m}
        <button class="chip" class:on={muscle === m} onclick={() => (muscle = m)}>{m}</button>
      {/each}
    </div>

    <button class="create" onclick={startCreate}>
      <Icon name="plus" size={18} />
      <span>{query.trim() ? `Create “${query.trim()}”` : 'Create custom exercise'}</span>
    </button>

    <ul class="results">
      {#each results as ex (ex.id)}
        <li>
          <button onclick={() => pick(ex.id)}>
            <span class="grow">
              <span class="name">{ex.name}</span>
              <span class="meta">{ex.muscle} · {ex.equipment}{ex.custom ? ' · Custom' : ''}</span>
            </span>
            {#if recentIds.has(ex.id)}<span class="badge neutral">Recent</span>{/if}
          </button>
        </li>
      {:else}
        <li class="none muted">No match. Create it as a custom exercise above.</li>
      {/each}
    </ul>
  {/if}
</Sheet>

<style>
  .search { display: flex; align-items: center; gap: 10px; background: var(--surface-2); border-radius: var(--radius); padding: 0 14px; min-height: 46px; color: var(--text-3); }
  .search input { background: none; color: var(--text); min-height: 44px; }
  .create { display: flex; align-items: center; gap: 10px; color: var(--accent-ink); font-weight: 650; min-height: 44px; }
  .results { list-style: none; margin: 0 -8px; }
  .results button { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 10px 8px; border-radius: 12px; }
  .results button:active { background: var(--surface-2); }
  .name { display: block; font-weight: 600; }
  .meta { display: block; font-size: 13px; color: var(--text-2); }
  .none { padding: 20px 8px; text-align: center; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .wrap { flex-wrap: wrap; }
  .wrap button { flex: 1 1 45%; }
</style>
