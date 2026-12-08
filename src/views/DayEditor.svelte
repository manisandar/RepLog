<script>
  import {
    db, findDay, getExercise, newTarget, moveItem, startWorkout, lastPerformance
  } from '../lib/db.svelte.js';
  import { go, back } from '../lib/router.svelte.js';
  import {
    distLabel, toDisplay, fromDisplay, distToDisplay, distFromDisplay, fmtSetWeight, fmtClock, round
  } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import Sheet from '../components/Sheet.svelte';
  import ExercisePicker from '../components/ExercisePicker.svelte';

  let { programId, dayId } = $props();

  const found = $derived(findDay(programId, dayId));
  const program = $derived(found.program);
  const day = $derived(found.day);
  const globalUnit = $derived(db.settings.unit);

  let pickerOpen = $state(false);
  let swapIdx = $state(-1);
  let renameOpen = $state(false);
  let dayNameInput = $state('');

  function openAdd() {
    swapIdx = -1;
    pickerOpen = true;
  }

  function openSwap(idx) {
    swapIdx = idx;
    pickerOpen = true;
  }

  function handlePick(exerciseId) {
    if (!day) return;
    if (swapIdx >= 0 && day.exercises[swapIdx]) {
      const prev = day.exercises[swapIdx];
      day.exercises[swapIdx] = { ...newTarget(exerciseId), sets: prev.sets };
    } else {
      day.exercises.push(newTarget(exerciseId));
    }
    pickerOpen = false;
  }

  function removeEx(idx) {
    day?.exercises.splice(idx, 1);
  }

  function launch() {
    if (!program || !day || !day.exercises.length) return;
    startWorkout(program.id, day.id);
    go('workout');
  }

  function openRename() {
    if (!day) return;
    dayNameInput = day.name;
    renameOpen = true;
  }

  function saveRename(e) {
    e?.preventDefault();
    if (day && dayNameInput.trim()) day.name = dayNameInput.trim();
    renameOpen = false;
  }

  function targetUnit(t) {
    return t.unit || globalUnit;
  }

  function targetShownWeight(t) {
    const u = targetUnit(t);
    return t.weight != null ? t.weight : toDisplay(t.kg || 0, u);
  }

  function updateTargetWeight(t, raw) {
    const u = targetUnit(t);
    const val = Math.max(0, round(parseFloat(String(raw).replace(',', '.')) || 0, 2));
    t.unit = u;
    t.weight = val;
    t.kg = fromDisplay(val, u);
  }

  function toggleTargetUnit(t) {
    const nextU = targetUnit(t) === 'kg' ? 'lb' : 'kg';
    const curVal = Number(targetShownWeight(t)) || 0;
    t.unit = nextU;
    t.weight = curVal;
    t.kg = fromDisplay(curVal, nextU);
  }

  function lastHint(exerciseId, type) {
    const last = lastPerformance(exerciseId);
    const s = last?.sets.filter((x) => !x.warmup).at(-1);
    if (!s) return 'New · uses target below';
    if (type === 'weight') return `Auto-fills last: ${fmtSetWeight(s, globalUnit)} × ${s.reps}`;
    if (type === 'bodyweight') return `Auto-fills last: ${s.reps} reps`;
    if (type === 'time') return `Auto-fills last: ${fmtClock(s.sec)}`;
    return `Auto-fills last: ${distToDisplay(s.km, globalUnit)} ${distLabel(globalUnit)}`;
  }
</script>

<div class="page">
  <div class="subheader">
    <button class="icon-btn" onclick={() => back(program ? `programs/${program.id}` : 'programs')} aria-label="Back">
      <Icon name="chevronLeft" />
    </button>
    <span class="grow ellipsis muted small">{program?.name || 'Program'}</span>
    {#if day}
      <button class="icon-btn" onclick={openRename} aria-label="Rename day"><Icon name="edit" size={18} /></button>
      {#if day.exercises.length}
        <button class="btn primary sm" onclick={launch}>
          <Icon name="play" size={14} /> Start
        </button>
      {/if}
    {/if}
  </div>

  {#if !day}
    <div class="card empty">
      <p>Training day not found.</p>
      <button class="btn" onclick={() => go('programs')}>Back to Programs</button>
    </div>
  {:else}
    <div class="row between">
      <h1>{day.name}</h1>
      <button class="btn sm" onclick={openAdd}>
        <Icon name="plus" size={15} /> Add exercise
      </button>
    </div>

    {#if day.exercises.length === 0}
      <div class="card empty">
        <p>Pick exercises from the library or add your own custom movements.</p>
        <button class="btn primary" onclick={openAdd}>
          <Icon name="plus" size={16} /> Add exercise
        </button>
      </div>
    {:else}
      <div class="ex-list">
        {#each day.exercises as t, idx (t.uid)}
          {@const ex = getExercise(t.exerciseId)}
          {@const tUnit = targetUnit(t)}
          <div class="ex-card">
            <div class="row between">
              <div class="grow ellipsis">
                <h3 class="ellipsis">{ex.name}</h3>
                <div class="muted small ellipsis">{ex.muscle} · {lastHint(t.exerciseId, ex.type)}</div>
              </div>
              <div class="row" style="gap: 1px">
                <button class="icon-btn mini" disabled={idx === 0} onclick={() => moveItem(day.exercises, idx, -1)} aria-label="Move up">
                  <Icon name="up" size={15} />
                </button>
                <button class="icon-btn mini" disabled={idx === day.exercises.length - 1} onclick={() => moveItem(day.exercises, idx, 1)} aria-label="Move down">
                  <Icon name="down" size={15} />
                </button>
                <button class="icon-btn mini" onclick={() => openSwap(idx)} aria-label="Swap exercise">
                  <Icon name="swap" size={15} />
                </button>
                <button class="icon-btn mini" onclick={() => removeEx(idx)} aria-label="Remove exercise">
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </div>

            <div class="targets">
              <label class="mini-field">
                <span>Sets</span>
                <input class="mini-in num" type="number" min="1" max="20" inputmode="numeric" bind:value={t.sets} />
              </label>

              {#if ex.type === 'weight'}
                <label class="mini-field">
                  <span>Reps</span>
                  <input class="mini-in num" type="number" min="1" max="200" inputmode="numeric" bind:value={t.reps} />
                </label>
                <div class="mini-field weight-target">
                  <span>Target</span>
                  <div class="w-wrap">
                    <input
                      class="mini-in num"
                      type="number"
                      step="any"
                      inputmode="decimal"
                      aria-label="Target weight"
                      value={targetShownWeight(t)}
                      onchange={(e) => updateTargetWeight(t, e.currentTarget.value)}
                    />
                    <button class="u-btn" type="button" onclick={() => toggleTargetUnit(t)}>{tUnit}</button>
                  </div>
                </div>
              {:else if ex.type === 'bodyweight'}
                <label class="mini-field">
                  <span>Reps</span>
                  <input class="mini-in num" type="number" min="1" max="500" inputmode="numeric" bind:value={t.reps} />
                </label>
              {:else if ex.type === 'time'}
                <label class="mini-field">
                  <span>Sec</span>
                  <input class="mini-in num" type="number" min="5" step="5" inputmode="numeric" bind:value={t.reps} />
                </label>
              {:else if ex.type === 'distance'}
                <label class="mini-field">
                  <span>{distLabel(globalUnit)}</span>
                  <input
                    class="mini-in num"
                    type="number"
                    step="0.1"
                    inputmode="decimal"
                    value={distToDisplay(t.km || 1, globalUnit)}
                    onchange={(e) => (t.km = distFromDisplay(e.currentTarget.value, globalUnit))}
                  />
                </label>
                <label class="mini-field">
                  <span>Sec</span>
                  <input class="mini-in num" type="number" min="10" step="15" inputmode="numeric" bind:value={t.sec} />
                </label>
              {/if}

              <label class="mini-field">
                <span>Rest (s)</span>
                <input class="mini-in num" type="number" min="5" max="900" step="15" inputmode="numeric" bind:value={t.restSec} />
              </label>
            </div>
          </div>
        {/each}
      </div>

      <button class="btn block" onclick={openAdd}>
        <Icon name="plus" size={16} /> Add Exercise
      </button>
    {/if}
  {/if}
</div>

<ExercisePicker
  open={pickerOpen}
  title={swapIdx >= 0 ? 'Swap exercise' : 'Add exercise'}
  onclose={() => (pickerOpen = false)}
  onpick={handlePick}
/>

<Sheet open={renameOpen} title="Rename day" onclose={() => (renameOpen = false)}>
  <form class="stack" onsubmit={saveRename}>
    <label class="field">
      <span>Day name</span>
      <input class="input" bind:value={dayNameInput} />
    </label>
    <button class="btn primary block" type="submit">Save</button>
  </form>
</Sheet>

<style>
  .ex-list { display: flex; flex-direction: column; gap: 8px; }
  .ex-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 11px 12px;
    display: flex; flex-direction: column; gap: 8px;
  }
  .mini { width: 30px; height: 30px; }

  .targets {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
    gap: 6px;
  }
  .weight-target { grid-column: span 1; min-width: 96px; }
  .mini-field { display: flex; flex-direction: column; gap: 3px; }
  .mini-field > span { font-size: 10.5px; font-weight: 700; color: var(--text-3); text-transform: uppercase; letter-spacing: .04em; }

  .mini-in {
    width: 100%; height: 34px; padding: 0 8px;
    background: var(--surface-2); border: 1px solid var(--border);
    border-radius: 8px; text-align: center;
    font-size: 14px; font-weight: 700;
    appearance: textfield;
  }
  .mini-in::-webkit-outer-spin-button, .mini-in::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
  .mini-in:focus { border-color: var(--accent); }

  .w-wrap {
    display: flex; align-items: center;
    background: var(--surface-2); border: 1px solid var(--border);
    border-radius: 8px; height: 34px; overflow: hidden;
  }
  .w-wrap:focus-within { border-color: var(--accent); }
  .w-wrap .mini-in { border: 0; background: transparent; height: 32px; padding: 0 4px; }
  .u-btn {
    height: 24px; padding: 0 6px; margin-right: 4px;
    border-radius: 5px; background: var(--surface-3);
    font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: var(--text-2);
  }
</style>
