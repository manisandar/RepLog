<script>
  import {
    db, activeProgram, nextDay, startWorkout, startEmptyWorkout,
    addProgram, getExercise, weekStats, WIDGETS, moveItem
  } from '../lib/db.svelte.js';
  import { programFromTemplate } from '../lib/templates.js';
  import { go } from '../lib/router.svelte.js';
  import { toast } from '../lib/ui.svelte.js';
  import {
    fmtWeight, fmtDuration, unitLabel, toDisplay, fromDisplay, fmtDate, uid, round
  } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import Sheet from '../components/Sheet.svelte';
  import TemplateGallery from '../components/TemplateGallery.svelte';
  import LineChart from '../components/LineChart.svelte';

  const unit = $derived(db.settings.unit);
  const program = $derived(activeProgram());
  const upcoming = $derived(nextDay(program));
  const stats = $derived(weekStats());

  let customizeOpen = $state(false);
  let bwSheetOpen = $state(false);
  let bwInput = $state('');

  const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const greeting = $derived.by(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  });

  function beginNext() {
    if (!program || !upcoming) return;
    startWorkout(program.id, upcoming.id);
    go('workout');
  }

  function beginEmpty() {
    startEmptyWorkout();
    go('workout');
  }

  function pickTemplate(tpl) {
    const p = addProgram(programFromTemplate(tpl), true);
    toast(`Added “${p.name}”`);
  }

  function createBlank() {
    const dayId = uid('d_');
    const p = addProgram({ id: uid('p_'), name: 'My Program', days: [{ id: dayId, name: 'Day 1', exercises: [] }] }, true);
    go(`programs/${p.id}/${dayId}`);
  }

  // Bodyweight helpers
  const sortedBw = $derived([...db.bodyweight].sort((a, b) => a.date - b.date));
  const latestBw = $derived(sortedBw.at(-1));
  const bwDelta = $derived.by(() => {
    if (sortedBw.length < 2) return null;
    const diffKg = sortedBw.at(-1).kg - sortedBw.at(-2).kg;
    const v = round(toDisplay(Math.abs(diffKg), unit), 1);
    if (v === 0) return '0';
    return (diffKg > 0 ? '+' : '−') + v + ' ' + unitLabel(unit);
  });
  const bwPoints = $derived(
    sortedBw.slice(-20).map((e) => ({
      x: e.date,
      y: toDisplay(e.kg, unit),
      label: fmtDate(e.date, { month: 'short', day: 'numeric' })
    }))
  );

  function openBwSheet() {
    bwInput = latestBw ? String(toDisplay(latestBw.kg, unit)) : '';
    bwSheetOpen = true;
  }

  function saveBw() {
    const kg = fromDisplay(bwInput, unit);
    if (!kg || kg <= 0) return;
    db.bodyweight.push({ id: uid('bw_'), date: Date.now(), kg });
    bwSheetOpen = false;
    toast('Body weight logged');
  }

  function deleteBw(id) {
    db.bodyweight = db.bodyweight.filter((x) => x.id !== id);
  }

  const backupOverdue = $derived.by(() => {
    if (db.history.length < 5) return false;
    if (!db.meta.lastBackup) return true;
    return Date.now() - db.meta.lastBackup > 14 * 86400000;
  });
</script>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">{greeting}</div>
      <h1>RepLog</h1>
    </div>
    <button class="icon-btn" onclick={() => (customizeOpen = true)} aria-label="Customize Home widgets" title="Customize widgets">
      <Icon name="sparkle" size={20} />
    </button>
  </header>

  {#if backupOverdue}
    <button class="card tight backup-nudge clickable row between" onclick={() => go('settings')}>
      <div class="grow">
        <strong class="small">Back up your workouts</strong>
        <div class="muted small">Data stays offline on this device. Export a JSON copy in Settings.</div>
      </div>
      <Icon name="chevronRight" size={18} />
    </button>
  {/if}

  {#if db.programs.length === 0}
    <section class="stack">
      <div class="card stack">
        <span class="tiny accent">Get started</span>
        <h2>Pick a starter program</h2>
        <p class="muted small">Choose a proven template below—you can customize every exercise, set, and day anytime—or start a quick empty workout right now.</p>
        <button class="btn block" onclick={beginEmpty}>
          <Icon name="play" size={16} /> Start quick empty workout
        </button>
      </div>
      <h2 class="section-title">Starter splits</h2>
      <TemplateGallery showBlank onpick={pickTemplate} onblank={createBlank} />
    </section>
  {:else}
    {#each db.settings.homeWidgets as w (w.id)}
      {#if w.visible || w.id === 'next'}
        {#if w.id === 'next'}
          <section class="card next-card stack">
            {#if db.active}
              <div class="row between">
                <span class="badge">Live session</span>
                <span class="muted small">{db.active.exercises.length} exercises</span>
              </div>
              <h2>{db.active.name}</h2>
              <button class="btn primary lg block" onclick={() => go('workout')}>
                <Icon name="play" size={18} /> Resume workout
              </button>
            {:else if program && upcoming}
              <div class="row between">
                <span class="tiny accent">Up next · {program.name}</span>
                <button class="btn ghost sm" onclick={() => go('workout')}>Other day</button>
              </div>
              <h2>{upcoming.name}</h2>
              {#if upcoming.exercises.length}
                <ul class="ex-preview">
                  {#each upcoming.exercises.slice(0, 5) as t (t.uid)}
                    {@const ex = getExercise(t.exerciseId)}
                    <li class="row between small">
                      <span class="ellipsis">{ex.name}</span>
                      <span class="muted num">{t.sets} × {ex.type === 'time' ? `${t.reps}s` : t.reps}</span>
                    </li>
                  {/each}
                  {#if upcoming.exercises.length > 5}
                    <li class="faint small">+{upcoming.exercises.length - 5} more</li>
                  {/if}
                </ul>
                <button class="btn primary lg block" onclick={beginNext}>
                  <Icon name="play" size={18} /> Start {upcoming.name}
                </button>
              {:else}
                <p class="muted small">This day has no exercises yet.</p>
                <div class="two">
                  <button class="btn primary" onclick={() => go(`programs/${program.id}/${upcoming.id}`)}>Add exercises</button>
                  <button class="btn" onclick={beginEmpty}>Quick workout</button>
                </div>
              {/if}
            {:else}
              <h2>Ready to train?</h2>
              <div class="two">
                <button class="btn primary" onclick={beginEmpty}>Quick workout</button>
                <button class="btn" onclick={() => go('programs')}>Open Programs</button>
              </div>
            {/if}
          </section>

        {:else if w.id === 'week'}
          <section class="card stack">
            <div class="row between">
              <div>
                <span class="tiny muted">This week</span>
                <h3 class="num">{stats.count} / {stats.goal} workouts</h3>
              </div>
              <div class="streak badge" title="Consecutive weeks hitting your goal">
                <Icon name="flame" size={15} />
                <span class="num">{stats.streak}w streak</span>
              </div>
            </div>

            <div class="week-dots">
              {#each stats.days as hit, i}
                <div class="day-pill" class:hit>
                  <span class="dot">{#if hit}<Icon name="check" size={14} stroke={3} />{/if}</span>
                  <span class="lbl">{DAY_LABELS[i]}</span>
                </div>
              {/each}
            </div>

            {#if stats.count > 0}
              <div class="muted small num">
                <strong>{fmtDuration(stats.durationSec)}</strong> active · <strong>{stats.sets}</strong> sets logged
              </div>
            {/if}
          </section>

        {:else if w.id === 'bodyweight'}
          <section class="card stack">
            <div class="row between">
              <div>
                <span class="tiny muted">Body weight</span>
                {#if latestBw}
                  <div class="row">
                    <h3 class="num">{fmtWeight(latestBw.kg, unit)}</h3>
                    {#if bwDelta}<span class="badge neutral num">{bwDelta}</span>{/if}
                  </div>
                {:else}
                  <h3>Track your trend</h3>
                {/if}
              </div>
              <button class="btn sm" onclick={openBwSheet}>
                <Icon name="plus" size={16} /> Log
              </button>
            </div>

            {#if bwPoints.length >= 2}
              <LineChart points={bwPoints} height={84} spark />
            {:else if bwPoints.length === 1}
              <p class="muted small">Log one more entry to see your trend line.</p>
            {:else}
              <p class="muted small">Tap Log to record today’s body weight.</p>
            {/if}
          </section>
        {/if}
      {/if}
    {/each}
  {/if}
</div>

<Sheet open={customizeOpen} title="Home widgets" onclose={() => (customizeOpen = false)}>
  <p class="muted small">Reorder or hide cards on your Home screen.</p>
  <div class="list">
    {#each db.settings.homeWidgets as item, idx (item.id)}
      {@const meta = WIDGETS.find((x) => x.id === item.id)}
      {#if meta}
        <div class="list-row">
          <div class="label">
            <strong>{meta.label}</strong>
            {#if meta.locked}<small>Always shown</small>{/if}
          </div>
          <button class="icon-btn" disabled={idx === 0} onclick={() => moveItem(db.settings.homeWidgets, idx, -1)} aria-label="Move up">
            <Icon name="up" size={18} />
          </button>
          <button class="icon-btn" disabled={idx === db.settings.homeWidgets.length - 1} onclick={() => moveItem(db.settings.homeWidgets, idx, 1)} aria-label="Move down">
            <Icon name="down" size={18} />
          </button>
          {#if !meta.locked}
            <button
              class="switch"
              class:on={item.visible}
              role="switch"
              aria-checked={item.visible}
              aria-label="Toggle {meta.label}"
              onclick={() => (item.visible = !item.visible)}
            ></button>
          {/if}
        </div>
      {/if}
    {/each}
  </div>
</Sheet>

<Sheet open={bwSheetOpen} title="Log body weight" onclose={() => (bwSheetOpen = false)}>
  <div class="row" style="align-items: flex-end">
    <label class="field grow">
      <span>Weight ({unitLabel(unit)})</span>
      <input class="input num" type="number" step="0.1" inputmode="decimal" bind:value={bwInput} placeholder={unit === 'lb' ? '165.0' : '75.0'} />
    </label>
    <button class="btn primary" onclick={saveBw}>Save</button>
  </div>

  {#if sortedBw.length}
    <div class="section-title">Recent entries</div>
    <div class="list">
      {#each [...sortedBw].reverse().slice(0, 10) as entry (entry.id)}
        <div class="list-row">
          <span class="label num">{fmtWeight(entry.kg, unit)} <small>{fmtDate(entry.date, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span>
          <button class="icon-btn" onclick={() => deleteBw(entry.id)} aria-label="Delete entry"><Icon name="trash" size={18} /></button>
        </div>
      {/each}
    </div>
  {/if}
</Sheet>

<style>
  .next-card { border-color: color-mix(in oklab, var(--accent) 32%, var(--border)); }
  .ex-preview { list-style: none; display: flex; flex-direction: column; gap: 6px; padding: 6px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
  .week-dots { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
  .day-pill { display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .day-pill .dot {
    width: 34px; height: 34px; border-radius: 50%;
    background: var(--surface-2); color: var(--on-accent);
    display: grid; place-items: center;
  }
  .day-pill.hit .dot { background: var(--accent); }
  .day-pill .lbl { font-size: 11px; font-weight: 700; color: var(--text-3); }
  .day-pill.hit .lbl { color: var(--accent-ink); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .backup-nudge { border-color: color-mix(in oklab, var(--warn) 45%, var(--border)); }
</style>
