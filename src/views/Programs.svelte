<script>
  import { db, addProgram, deleteProgram, activeProgram, startWorkout } from '../lib/db.svelte.js';
  import { programFromTemplate } from '../lib/templates.js';
  import { go } from '../lib/router.svelte.js';
  import { toast, confirmDialog } from '../lib/ui.svelte.js';
  import { uid } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import Sheet from '../components/Sheet.svelte';
  import TemplateGallery from '../components/TemplateGallery.svelte';

  let createOpen = $state(false);
  let newName = $state('');
  let daysText = $state('');

  const current = $derived(activeProgram());

  function openCreate() {
    newName = '';
    daysText = '';
    createOpen = true;
  }

  function createCustom(e) {
    e?.preventDefault();
    const name = newName.trim() || 'My Program';
    const parsedDays = daysText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const dayNames = parsedDays.length ? parsedDays : ['Day 1'];
    const days = dayNames.map((dName) => ({ id: uid('d_'), name: dName, exercises: [] }));
    const p = addProgram({ id: uid('p_'), name, days }, true);
    createOpen = false;
    toast(`Created “${p.name}”`);
    if (days.length === 1) go(`programs/${p.id}/${days[0].id}`);
    else go(`programs/${p.id}`);
  }

  function pickTemplate(tpl) {
    const p = addProgram(programFromTemplate(tpl), true);
    createOpen = false;
    toast(`Added “${p.name}”`);
  }

  function setActive(e, id) {
    e.stopPropagation();
    db.activeProgramId = id;
    toast('Active program switched');
  }

  function quickStartDay(e, programId, day) {
    e.stopPropagation();
    if (day.exercises.length === 0) {
      go(`programs/${programId}/${day.id}`);
      return;
    }
    startWorkout(programId, day.id);
    go('workout');
  }

  async function removeProgram(e, p) {
    e.stopPropagation();
    const ok = await confirmDialog({
      title: `Delete “${p.name}”?`,
      message: 'Past workouts in your activity feed will stay intact.',
      confirmLabel: 'Delete',
      danger: true
    });
    if (ok) {
      deleteProgram(p.id);
      toast('Program deleted');
    }
  }
</script>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">Training splits</div>
      <h1>Programs</h1>
    </div>
    <button class="btn primary sm" onclick={openCreate}>
      <Icon name="plus" size={15} /> New
    </button>
  </header>

  {#if db.programs.length === 0}
    <form class="card tight stack" onsubmit={createCustom}>
      <span class="tiny accent">Quick create</span>
      <div class="row">
        <input class="input grow" bind:value={newName} placeholder="Program name (e.g. My Split)" autocomplete="off" />
        <button class="btn primary" type="submit">Create</button>
      </div>
      <input class="input" bind:value={daysText} placeholder="Days, comma-separated (optional: Push, Pull, Legs)" autocomplete="off" />
    </form>

    <div class="section-title">Or pick a 1-tap starter split</div>
    <TemplateGallery onpick={pickTemplate} />
  {:else}
    <div class="prog-list">
      {#each db.programs as p (p.id)}
        {@const isActive = current?.id === p.id}
        {@const totalEx = p.days.reduce((a, d) => a + d.exercises.length, 0)}
        <div
          class="prog-card"
          class:is-active={isActive}
          role="button"
          tabindex="0"
          onclick={() => go(`programs/${p.id}`)}
          onkeydown={(e) => { if (e.key === 'Enter') go(`programs/${p.id}`); }}
        >
          <div class="prog-top row between">
            <div class="grow ellipsis">
              <div class="row">
                <h2 class="ellipsis">{p.name}</h2>
                {#if isActive}
                  <span class="badge">Active</span>
                {/if}
              </div>
              <div class="muted small num">
                {p.days.length} {p.days.length === 1 ? 'day' : 'days'} · {totalEx} {totalEx === 1 ? 'exercise' : 'exercises'}
              </div>
            </div>

            <div class="row" style="gap: 4px">
              {#if !isActive}
                <button class="btn sm" type="button" onclick={(e) => setActive(e, p.id)}>Use</button>
              {/if}
              <button class="icon-btn sm-ico" type="button" onclick={(e) => removeProgram(e, p)} aria-label="Delete {p.name}">
                <Icon name="trash" size={16} />
              </button>
              <span class="chev muted"><Icon name="chevronRight" size={18} /></span>
            </div>
          </div>

          {#if p.days.length}
            <div class="day-pills">
              {#each p.days as d (d.id)}
                <button
                  class="day-chip"
                  type="button"
                  onclick={(e) => { e.stopPropagation(); go(`programs/${p.id}/${d.id}`); }}
                  title="Edit {d.name}"
                >
                  <span>{d.name}</span>
                  <span class="cnt num">{d.exercises.length}</span>
                </button>
              {/each}
              {#if isActive && p.days[0]?.exercises.length}
                <button
                  class="day-chip play-chip"
                  type="button"
                  onclick={(e) => quickStartDay(e, p.id, p.days[0])}
                  title="Start {p.days[0].name}"
                >
                  <Icon name="play" size={12} /> Train
                </button>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<Sheet open={createOpen} title="New program" onclose={() => (createOpen = false)}>
  <form class="stack" onsubmit={createCustom}>
    <label class="field">
      <span>Custom program name</span>
      <input class="input" bind:value={newName} placeholder="e.g. Arnold Split" autocomplete="off" />
    </label>
    <label class="field">
      <span>Training days (comma-separated, optional)</span>
      <input class="input" bind:value={daysText} placeholder="e.g. Chest & Back, Shoulders & Arms, Legs" autocomplete="off" />
    </label>
    <button class="btn primary block" type="submit">Create custom program</button>
  </form>

  <div class="divider"><span>or 1-tap preset</span></div>

  <TemplateGallery onpick={pickTemplate} />
</Sheet>

<style>
  .prog-list { display: flex; flex-direction: column; gap: 10px; }

  .prog-card {
    position: relative;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 12px 13px;
    display: flex; flex-direction: column; gap: 10px;
    cursor: pointer;
    overflow: hidden;
    transition: border-color .15s, background .15s;
  }
  .prog-card:active { background: var(--surface-2); }
  .prog-card.is-active {
    border-color: color-mix(in oklab, var(--accent) 45%, var(--border));
    box-shadow: inset 3px 0 0 var(--accent);
    padding-left: 15px;
  }

  .prog-top h2 { font-size: 16.5px; }
  .sm-ico { width: 32px; height: 32px; }
  .chev { display: grid; place-items: center; }

  .day-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .day-chip {
    display: inline-flex; align-items: center; gap: 5px;
    height: 27px; padding: 0 9px;
    border-radius: 7px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    font-size: 12.5px; font-weight: 650; color: var(--text);
  }
  .day-chip:active { background: var(--surface-3); }
  .day-chip .cnt {
    font-size: 11px; font-weight: 750; color: var(--text-3);
  }
  .play-chip {
    background: var(--accent-soft);
    border-color: color-mix(in oklab, var(--accent) 30%, transparent);
    color: var(--accent-ink);
    font-weight: 750;
  }

  .divider {
    display: flex; align-items: center; gap: 10px;
    color: var(--text-3); font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em;
    margin: 2px 0;
  }
  .divider::before, .divider::after { content: ''; flex: 1; height: 1px; background: var(--border); }
</style>
