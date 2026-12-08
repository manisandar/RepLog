<script>
  import { db, getExercise, moveItem, startWorkout, deleteProgram } from '../lib/db.svelte.js';
  import { go, back } from '../lib/router.svelte.js';
  import { toast, confirmDialog } from '../lib/ui.svelte.js';
  import { uid } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import Sheet from '../components/Sheet.svelte';

  let { programId } = $props();

  const program = $derived(db.programs.find((p) => p.id === programId));

  let renameOpen = $state(false);
  let nameInput = $state('');
  let newDayName = $state('');

  function openRename() {
    if (!program) return;
    nameInput = program.name;
    renameOpen = true;
  }

  function saveRename(e) {
    e?.preventDefault();
    if (program && nameInput.trim()) program.name = nameInput.trim();
    renameOpen = false;
  }

  function quickAddDay(e) {
    e?.preventDefault();
    if (!program) return;
    const label = newDayName.trim() || `Day ${program.days.length + 1}`;
    const day = { id: uid('d_'), name: label, exercises: [] };
    program.days.push(day);
    newDayName = '';
    go(`programs/${program.id}/${day.id}`);
  }

  async function removeDay(e, idx, d) {
    e.stopPropagation();
    const ok = await confirmDialog({
      title: `Delete “${d.name}”?`,
      message: 'All planned exercises in this day will be removed.',
      confirmLabel: 'Delete',
      danger: true
    });
    if (ok && program) {
      program.days.splice(idx, 1);
      toast('Day removed');
    }
  }

  function launchDay(e, d) {
    e.stopPropagation();
    if (!program) return;
    if (d.exercises.length === 0) {
      go(`programs/${program.id}/${d.id}`);
      return;
    }
    startWorkout(program.id, d.id);
    go('workout');
  }

  async function removeThisProgram() {
    if (!program) return;
    const ok = await confirmDialog({
      title: `Delete “${program.name}”?`,
      message: 'Your logged workout history will stay intact.',
      confirmLabel: 'Delete program',
      danger: true
    });
    if (ok) {
      deleteProgram(program.id);
      go('programs');
    }
  }
</script>

<div class="page">
  <div class="subheader">
    <button class="icon-btn" onclick={() => back('programs')} aria-label="Back to Programs">
      <Icon name="chevronLeft" />
    </button>
    <span class="grow ellipsis muted small">Programs</span>
    {#if program}
      {#if db.activeProgramId !== program.id}
        <button class="btn sm" onclick={() => { db.activeProgramId = program.id; toast('Active program updated'); }}>Set active</button>
      {:else}
        <span class="badge">Active</span>
      {/if}
      <button class="icon-btn" onclick={openRename} aria-label="Rename program"><Icon name="edit" size={18} /></button>
      <button class="icon-btn" onclick={removeThisProgram} aria-label="Delete program"><Icon name="trash" size={18} /></button>
    {/if}
  </div>

  {#if !program}
    <div class="card empty">
      <p>Program not found.</p>
      <button class="btn" onclick={() => go('programs')}>Back to Programs</button>
    </div>
  {:else}
    <h1>{program.name}</h1>

    <div class="day-list">
      {#each program.days as d, idx (d.id)}
        <div
          class="day-card"
          role="button"
          tabindex="0"
          onclick={() => go(`programs/${program.id}/${d.id}`)}
          onkeydown={(e) => { if (e.key === 'Enter') go(`programs/${program.id}/${d.id}`); }}
        >
          <div class="row between">
            <div class="grow ellipsis">
              <div class="row">
                <span class="day-idx num">{idx + 1}</span>
                <h2 class="ellipsis">{d.name}</h2>
              </div>
              <p class="muted small ellipsis" style="margin-top: 3px">
                {d.exercises.length
                  ? d.exercises.map((e) => getExercise(e.exerciseId).name).join(' · ')
                  : 'No exercises yet — tap to add'}
              </p>
            </div>

            <div class="row" style="gap: 2px" onclick={(e) => e.stopPropagation()} role="presentation">
              {#if program.days.length > 1}
                <button class="icon-btn mini" disabled={idx === 0} onclick={() => moveItem(program.days, idx, -1)} aria-label="Move up">
                  <Icon name="up" size={15} />
                </button>
                <button class="icon-btn mini" disabled={idx === program.days.length - 1} onclick={() => moveItem(program.days, idx, 1)} aria-label="Move down">
                  <Icon name="down" size={15} />
                </button>
              {/if}
              <button class="icon-btn mini" onclick={(e) => removeDay(e, idx, d)} aria-label="Delete day">
                <Icon name="trash" size={15} />
              </button>
              <button class="btn primary sm" onclick={(e) => launchDay(e, d)}>
                {#if d.exercises.length}<Icon name="play" size={13} /> Start{:else}Edit{/if}
              </button>
            </div>
          </div>
        </div>
      {/each}
    </div>

    <form class="add-day-bar row" onsubmit={quickAddDay}>
      <input class="input grow" bind:value={newDayName} placeholder="Add day (e.g. Pull, Legs, Arms)…" autocomplete="off" />
      <button class="btn primary" type="submit">
        <Icon name="plus" size={16} /> Add Day
      </button>
    </form>
  {/if}
</div>

<Sheet open={renameOpen} title="Rename program" onclose={() => (renameOpen = false)}>
  <form class="stack" onsubmit={saveRename}>
    <label class="field">
      <span>Name</span>
      <input class="input" bind:value={nameInput} />
    </label>
    <button class="btn primary block" type="submit">Save</button>
  </form>
</Sheet>

<style>
  .day-list { display: flex; flex-direction: column; gap: 8px; }
  .day-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 11px 13px;
    cursor: pointer;
    transition: background .12s;
  }
  .day-card:active { background: var(--surface-2); }
  .day-card h2 { font-size: 16px; }
  .day-idx {
    width: 22px; height: 22px; border-radius: 6px;
    background: var(--surface-2); color: var(--text-2);
    font-size: 11.5px; font-weight: 800;
    display: grid; place-items: center; flex-shrink: 0;
  }
  .mini { width: 30px; height: 30px; }
  .add-day-bar { margin-top: 2px; }
</style>
