<script>
  import {
    db, activeProgram, nextDay, startWorkout, startEmptyWorkout,
    getExercise, lastPerformance, addLiveExercise, swapLiveExercise,
    moveItem, toggleSet, finishWorkout, startRest
  } from '../lib/db.svelte.js';
  import { clock } from '../lib/clock.svelte.js';
  import { go } from '../lib/router.svelte.js';
  import { toast, confirmDialog } from '../lib/ui.svelte.js';
  import {
    distLabel, fmtSetWeight, fmtWeight, fmtClock, fmtDuration, distToDisplay
  } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import Sheet from '../components/Sheet.svelte';
  import ExercisePicker from '../components/ExercisePicker.svelte';
  import SetRow from '../components/SetRow.svelte';
  import RestBar from '../components/RestBar.svelte';

  const unit = $derived(db.settings.unit);
  const program = $derived(activeProgram());
  const upcoming = $derived(nextDay(program));

  let pickerOpen = $state(false);
  let swapUid = $state('');
  let menuEx = $state(null);
  let summary = $state(null);

  const elapsedSec = $derived(db.active ? Math.max(0, (clock.now - db.active.startedAt) / 1000) : 0);

  const setCounts = $derived.by(() => {
    if (!db.active) return { done: 0, total: 0 };
    let done = 0, total = 0;
    for (const ex of db.active.exercises) {
      for (const s of ex.sets) { total++; if (s.done) done++; }
    }
    return { done, total };
  });

  function openAddExercise() {
    swapUid = '';
    pickerOpen = true;
  }

  function openSwapExercise(liveEx) {
    menuEx = null;
    swapUid = liveEx.uid;
    pickerOpen = true;
  }

  function onPickExercise(exerciseId) {
    if (swapUid) swapLiveExercise(swapUid, exerciseId);
    else addLiveExercise(exerciseId);
    pickerOpen = false;
  }

  function addSet(liveEx) {
    const last = liveEx.sets.at(-1);
    liveEx.sets.push(
      last
        ? { weight: last.weight, unit: last.unit || unit, kg: last.kg, reps: last.reps, sec: last.sec, km: last.km, warmup: false, done: false }
        : { weight: 0, unit, kg: 0, reps: 10, sec: 30, km: 1, warmup: false, done: false }
    );
  }

  function deleteSet(liveEx, idx) {
    const [removed] = liveEx.sets.splice(idx, 1);
    if (!removed) return;
    toast('Set removed', {
      action: 'Undo',
      onAction: () => liveEx.sets.splice(idx, 0, removed)
    });
  }

  function removeLiveEx(idx) {
    if (!db.active) return;
    const [removed] = db.active.exercises.splice(idx, 1);
    menuEx = null;
    if (removed) {
      toast(`Removed ${getExercise(removed.exerciseId).name}`, {
        action: 'Undo',
        onAction: () => db.active?.exercises.splice(idx, 0, removed)
      });
    }
  }

  function lastWorkingSets(exerciseId) {
    return lastPerformance(exerciseId)?.sets.filter((s) => !s.warmup) || [];
  }

  function lastSummaryText(exerciseId, type) {
    const working = lastWorkingSets(exerciseId);
    if (!working.length) return 'New exercise';
    const top = working.reduce((best, cur) => ((cur.kg || 0) >= (best.kg || 0) ? cur : best), working[0]);
    if (type === 'weight') return `Last best: ${fmtSetWeight(top, unit)} × ${top.reps}`;
    if (type === 'bodyweight') return `Last: ${top.reps} reps`;
    if (type === 'time') return `Last: ${fmtClock(top.sec)}`;
    return `Last: ${distToDisplay(top.km, unit)} ${distLabel(unit)} · ${fmtClock(top.sec)}`;
  }

  async function handleFinish() {
    if (!db.active) return;
    if (setCounts.done === 0) {
      const discard = await confirmDialog({
        title: 'No completed sets',
        message: 'Tap ✓ on the sets you finished, or discard this workout.',
        confirmLabel: 'Discard workout',
        cancelLabel: 'Keep logging',
        danger: true
      });
      if (discard) db.active = null;
      return;
    }
    const res = finishWorkout();
    if (res) summary = res;
  }

  async function handleDiscard() {
    const ok = await confirmDialog({
      title: 'Discard workout?',
      message: 'This live session will be deleted without saving.',
      confirmLabel: 'Discard',
      danger: true
    });
    if (ok) {
      db.active = null;
      toast('Workout discarded');
    }
  }

  function workingNumber(sets, idx) {
    let n = 0;
    for (let i = 0; i <= idx; i++) if (!sets[i].warmup) n++;
    return n;
  }
</script>

{#if summary}
  <div class="page">
    <div class="card stack summary-card">
      <div class="row between">
        <span class="badge"><Icon name="check" size={13} /> Workout complete</span>
        {#if summary.prs.length}
          <span class="badge"><Icon name="trophy" size={13} /> {summary.prs.length} PR{summary.prs.length > 1 ? 's' : ''}</span>
        {/if}
      </div>
      <h1>{summary.entry.name}</h1>

      <div class="strava-strip">
        <div>
          <span class="tiny muted">Time</span>
          <strong class="num">{fmtDuration(summary.durationSec)}</strong>
        </div>
        <div>
          <span class="tiny muted">Exercises</span>
          <strong class="num">{summary.entry.exercises.length}</strong>
        </div>
        <div>
          <span class="tiny muted">Working Sets</span>
          <strong class="num">{summary.sets}</strong>
        </div>
      </div>

      {#if summary.prs.length}
        <div class="prs stack">
          <div class="row small"><strong>Personal Records</strong></div>
          {#each summary.prs as pr}
            <div class="row between small">
              <span><strong>{pr.name}</strong> <span class="muted">· {pr.kind}</span></span>
              <strong class="accent num">
                {pr.set ? fmtSetWeight(pr.set, unit) : pr.kg ? fmtWeight(pr.kg, unit) : `${pr.reps} reps`}
              </strong>
            </div>
          {/each}
        </div>
      {/if}

      <div class="two">
        <button class="btn" onclick={() => { summary = null; go('progress'); }}>See activity</button>
        <button class="btn primary" onclick={() => { summary = null; go('home'); }}>Done</button>
      </div>
    </div>
  </div>

{:else if !db.active}
  <div class="page">
    <header class="page-header">
      <div>
        <div class="eyebrow">Train</div>
        <h1>Workout</h1>
      </div>
      <button class="btn sm" onclick={startEmptyWorkout}>
        <Icon name="plus" size={15} /> Quick empty
      </button>
    </header>

    {#if program && upcoming}
      <div class="card next-box stack">
        <div class="row between">
          <span class="tiny accent">Up next · {program.name}</span>
          <span class="muted small">{upcoming.exercises.length} exercises</span>
        </div>
        <h2>{upcoming.name}</h2>
        {#if upcoming.exercises.length}
          <p class="muted small ellipsis">
            {upcoming.exercises.map((e) => getExercise(e.exerciseId).name).join(' · ')}
          </p>
          <button class="btn primary lg block" onclick={() => startWorkout(program.id, upcoming.id)}>
            <Icon name="play" size={17} /> Start {upcoming.name}
          </button>
        {:else}
          <button class="btn primary block" onclick={() => go(`programs/${program.id}/${upcoming.id}`)}>
            Add exercises to {upcoming.name}
          </button>
        {/if}
      </div>
    {/if}

    {#if db.programs.length}
      {#each db.programs as p (p.id)}
        <div class="section-title">{p.name}</div>
        <div class="list">
          {#each p.days as d (d.id)}
            <button
              class="list-row"
              onclick={() => (d.exercises.length ? startWorkout(p.id, d.id) : go(`programs/${p.id}/${d.id}`))}
            >
              <div class="label">
                <strong>{d.name}</strong>
                <small class="ellipsis">
                  {d.exercises.length
                    ? d.exercises.map((e) => getExercise(e.exerciseId).name).join(' · ')
                    : 'Tap to add exercises'}
                </small>
              </div>
              <span class="badge neutral">{d.exercises.length}</span>
              <Icon name="play" size={16} />
            </button>
          {/each}
        </div>
      {/each}
    {/if}
  </div>

{:else}
  <div class="page live-page">
    <header class="live-header card tight">
      <div class="row between">
        <div class="grow ellipsis">
          <div class="row">
            <span class="pulse-dot"></span>
            <strong class="ellipsis">{db.active.name}</strong>
          </div>
          <div class="muted small num">
            {fmtClock(elapsedSec)} · {setCounts.done} of {setCounts.total} sets
          </div>
        </div>
        <button class="icon-btn" onclick={() => startRest(db.settings.restDefault, 'Rest')} aria-label="Rest timer">
          <Icon name="timer" size={19} />
        </button>
        <button class="btn primary sm" onclick={handleFinish}>Finish</button>
      </div>
    </header>

    {#if db.active.exercises.length === 0}
      <div class="card empty">
        <p>Add your first exercise to start logging.</p>
        <button class="btn primary" onclick={openAddExercise}>
          <Icon name="plus" size={17} /> Add exercise
        </button>
      </div>
    {:else}
      <div class="stack">
        {#each db.active.exercises as liveEx, exIdx (liveEx.uid)}
          {@const ex = getExercise(liveEx.exerciseId)}
          {@const prevSets = lastWorkingSets(liveEx.exerciseId)}
          <section class="card tight ex-card">
            <div class="row between ex-head">
              <button class="ex-title grow" type="button" onclick={() => go(`progress/exercise/${ex.id}`)}>
                <div class="row">
                  <h3 class="ellipsis">{ex.name}</h3>
                </div>
                <span class="muted small">{ex.muscle} · {lastSummaryText(liveEx.exerciseId, ex.type)}</span>
              </button>
              <button class="icon-btn" type="button" onclick={() => (menuEx = { liveEx, exIdx, ex })} aria-label="Exercise options">
                <Icon name="more" size={19} />
              </button>
            </div>

            <div
              class="col-head"
              class:weight-mode={ex.type === 'weight'}
              class:single={ex.type === 'bodyweight' || ex.type === 'time'}
            >
              <span>Set</span>
              {#if ex.type === 'weight'}
                <span>Weight (kg/lb)</span>
                <span>Reps</span>
              {:else if ex.type === 'bodyweight'}
                <span style="text-align:left;padding-left:6px">Last</span>
                <span>Reps</span>
              {:else if ex.type === 'time'}
                <span style="text-align:left;padding-left:6px">Last</span>
                <span>Time</span>
              {:else if ex.type === 'distance'}
                <span>{distLabel(unit)}</span>
                <span>Time</span>
              {/if}
              <span>✓</span>
            </div>

            <div class="sets-stack">
              {#each liveEx.sets as s, sIdx (sIdx)}
                <SetRow
                  set={s}
                  index={sIdx}
                  workingNumber={workingNumber(liveEx.sets, sIdx)}
                  type={ex.type}
                  prevSet={prevSets[sIdx] || prevSets.at(-1) || null}
                  ontoggle={() => toggleSet(liveEx, sIdx)}
                  ondelete={() => deleteSet(liveEx, sIdx)}
                />
              {/each}
            </div>

            <button class="add-set-btn" type="button" onclick={() => addSet(liveEx)}>
              <Icon name="plus" size={14} /> Add Set
            </button>
          </section>
        {/each}
      </div>

      <button class="btn block" onclick={openAddExercise}>
        <Icon name="plus" size={17} /> Add Exercise
      </button>
    {/if}

    <div class="two">
      <button class="btn danger" onclick={handleDiscard}>Discard</button>
      <button class="btn primary" onclick={handleFinish}>Finish Workout</button>
    </div>
  </div>

  <RestBar />
{/if}

<ExercisePicker
  open={pickerOpen}
  title={swapUid ? 'Swap exercise' : 'Add exercise'}
  onclose={() => (pickerOpen = false)}
  onpick={onPickExercise}
/>

<Sheet open={!!menuEx} title={menuEx?.ex.name || 'Exercise'} onclose={() => (menuEx = null)}>
  {#if menuEx}
    <div class="field">
      <span>Rest timer (seconds)</span>
      <div class="chips">
        {#each [45, 60, 90, 120, 180, 240] as sec}
          <button
            class="chip"
            class:on={menuEx.liveEx.restSec === sec}
            onclick={() => (menuEx.liveEx.restSec = sec)}
          >{sec}s</button>
        {/each}
      </div>
    </div>

    <div class="list">
      <button class="list-row" onclick={() => openSwapExercise(menuEx.liveEx)}>
        <Icon name="swap" size={18} />
        <span class="label">Swap exercise</span>
      </button>
      <button
        class="list-row"
        disabled={menuEx.exIdx === 0}
        onclick={() => { moveItem(db.active.exercises, menuEx.exIdx, -1); menuEx = null; }}
      >
        <Icon name="up" size={18} />
        <span class="label">Move up</span>
      </button>
      <button
        class="list-row"
        disabled={menuEx.exIdx === db.active.exercises.length - 1}
        onclick={() => { moveItem(db.active.exercises, menuEx.exIdx, 1); menuEx = null; }}
      >
        <Icon name="down" size={18} />
        <span class="label">Move down</span>
      </button>
      <button class="list-row danger-text" onclick={() => removeLiveEx(menuEx.exIdx)}>
        <Icon name="trash" size={18} />
        <span class="label">Remove from workout</span>
      </button>
    </div>
  {/if}
</Sheet>

<style>
  .live-page { padding-bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 140px); }
  .live-header {
    position: sticky; top: calc(var(--safe-top) + 6px); z-index: 25;
    background: color-mix(in oklab, var(--surface) 90%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-color: color-mix(in oklab, var(--accent) 40%, var(--border));
  }
  .pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }

  .ex-card { display: flex; flex-direction: column; gap: 8px; }
  .ex-head { gap: 6px; }
  .ex-title { text-align: left; display: flex; flex-direction: column; gap: 1px; min-width: 0; }

  .col-head {
    display: grid;
    grid-template-columns: 30px 1fr 1fr 36px;
    gap: 6px; padding: 2px 5px 0;
    text-align: center; font-weight: 700; text-transform: uppercase;
    font-size: 10.5px; letter-spacing: .04em; color: var(--text-3);
  }
  .col-head.weight-mode {
    grid-template-columns: 30px minmax(0, 1.38fr) minmax(0, 0.92fr) 36px;
  }
  .col-head.single {
    grid-template-columns: 30px 1fr 132px 36px;
  }

  .sets-stack { display: flex; flex-direction: column; gap: 4px; }

  .add-set-btn {
    width: 100%; min-height: 32px; border-radius: 8px;
    background: var(--surface-2); color: var(--text-2);
    font-size: 12.5px; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; gap: 5px;
    margin-top: 2px;
  }
  .add-set-btn:active { background: var(--surface-3); color: var(--text); }

  .next-box { border-color: color-mix(in oklab, var(--accent) 38%, var(--border)); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

  .strava-strip {
    display: grid; grid-template-columns: repeat(3, 1fr);
    padding: 12px 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .strava-strip > div { display: flex; flex-direction: column; gap: 2px; }
  .strava-strip > div + div { border-left: 1px solid var(--border); padding-left: 12px; }
  .strava-strip strong { font-size: 21px; font-weight: 800; }

  .prs { background: var(--accent-soft); border-radius: 12px; padding: 12px; }
</style>
