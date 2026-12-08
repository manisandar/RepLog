<script>
  import { db, getExercise, exerciseBests, e1rm } from '../lib/db.svelte.js';
  import { back } from '../lib/router.svelte.js';
  import {
    unitLabel, distLabel, fmtSetWeight, fmtWeight, fmtClock, fmtDate, toDisplay, distToDisplay, round
  } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';
  import LineChart from '../components/LineChart.svelte';

  let { exerciseId } = $props();

  const unit = $derived(db.settings.unit);
  const ex = $derived(getExercise(exerciseId));
  const best = $derived(exerciseBests(exerciseId));

  let metric = $state('top'); // 'top' | 'e1rm'

  const sessions = $derived.by(() => {
    const out = [];
    for (const h of [...db.history].reverse()) {
      const found = h.exercises.find((e) => e.exerciseId === exerciseId);
      if (!found || !found.sets.length) continue;
      const working = found.sets.filter((s) => !s.warmup);
      const pool = working.length ? working : found.sets;
      const topKg = Math.max(0, ...pool.map((s) => s.kg || 0));
      const topE1rm = Math.max(0, ...pool.map((s) => e1rm(s.kg, s.reps)));
      const topReps = Math.max(0, ...pool.map((s) => s.reps || 0));
      const topSec = Math.max(0, ...pool.map((s) => s.sec || 0));
      const topKm = Math.max(0, ...pool.map((s) => s.km || 0));
      out.push({
        id: h.id,
        date: h.endedAt,
        workoutName: h.name,
        sets: found.sets,
        topKg,
        topE1rm,
        topReps,
        topSec,
        topKm
      });
    }
    return out;
  });

  const points = $derived.by(() => {
    return sessions.map((s) => {
      let y = 0;
      if (ex.type === 'weight') {
        const kg = metric === 'e1rm' ? s.topE1rm : s.topKg;
        y = round(toDisplay(kg, unit), 1);
      } else if (ex.type === 'bodyweight') {
        y = s.topReps;
      } else if (ex.type === 'time') {
        y = s.topSec;
      } else {
        y = distToDisplay(s.topKm, unit);
      }
      return {
        x: s.date,
        y,
        label: fmtDate(s.date, { month: 'short', day: 'numeric' })
      };
    });
  });

  function formatChartValue(y) {
    if (ex.type === 'weight') return `${y} ${unitLabel(unit)}`;
    if (ex.type === 'bodyweight') return `${y} reps`;
    if (ex.type === 'time') return fmtClock(y);
    return `${y} ${distLabel(unit)}`;
  }

  function formatSet(s) {
    if (ex.type === 'weight') return `${fmtSetWeight(s, unit)} × ${s.reps}`;
    if (ex.type === 'bodyweight') return `${s.reps} reps`;
    if (ex.type === 'time') return fmtClock(s.sec);
    return `${distToDisplay(s.km, unit)} ${distLabel(unit)} in ${fmtClock(s.sec)}`;
  }
</script>

<div class="page">
  <div class="subheader">
    <button class="icon-btn" onclick={() => back('progress')} aria-label="Back">
      <Icon name="chevronLeft" />
    </button>
    <span class="grow ellipsis muted small">{ex.muscle} · {ex.equipment}</span>
  </div>

  <h1>{ex.name}</h1>

  {#if sessions.length === 0}
    <div class="card empty">
      <p>No logged sets for {ex.name} yet.</p>
    </div>
  {:else}
    <div class="card stack">
      {#if ex.type === 'weight'}
        <div class="strava-strip">
          <div>
            <span>Best Lift</span>
            <strong class="accent num">
              {best.bestSet ? fmtSetWeight(best.bestSet, unit) : fmtWeight(best.kg, unit)}
            </strong>
          </div>
          <div>
            <span>Est. 1RM</span>
            <strong class="num">{fmtWeight(best.e1rm, unit)}</strong>
          </div>
          <div>
            <span>Sessions</span>
            <strong class="num">{sessions.length}</strong>
          </div>
        </div>
      {:else if ex.type === 'bodyweight'}
        <div class="strava-strip two-col">
          <div>
            <span>Best Set</span>
            <strong class="accent num">{best.reps} reps</strong>
          </div>
          <div>
            <span>Sessions</span>
            <strong class="num">{sessions.length}</strong>
          </div>
        </div>
      {:else if ex.type === 'time'}
        <div class="strava-strip two-col">
          <div>
            <span>Longest Time</span>
            <strong class="accent num">{fmtClock(best.sec)}</strong>
          </div>
          <div>
            <span>Sessions</span>
            <strong class="num">{sessions.length}</strong>
          </div>
        </div>
      {:else}
        <div class="strava-strip two-col">
          <div>
            <span>Best Distance</span>
            <strong class="accent num">{distToDisplay(best.km, unit)} {distLabel(unit)}</strong>
          </div>
          <div>
            <span>Sessions</span>
            <strong class="num">{sessions.length}</strong>
          </div>
        </div>
      {/if}

      {#if points.length >= 2}
        {#if ex.type === 'weight'}
          <div class="segmented">
            <button class:on={metric === 'top'} onclick={() => (metric = 'top')}>Top weight ({unitLabel(unit)})</button>
            <button class:on={metric === 'e1rm'} onclick={() => (metric = 'e1rm')}>Est. 1RM ({unitLabel(unit)})</button>
          </div>
        {/if}
        <LineChart {points} height={160} format={formatChartValue} />
      {/if}
    </div>

    <div class="section-title">History ({sessions.length})</div>
    <div class="stack">
      {#each [...sessions].reverse() as s (s.id)}
        <div class="card tight stack">
          <div class="row between">
            <strong>{fmtDate(s.date, { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
            <span class="muted small">{s.workoutName}</span>
          </div>
          <div class="set-chips">
            {#each s.sets as set, idx}
              <span class="badge neutral num">
                {set.warmup ? 'W' : idx + 1}: {formatSet(set)}
              </span>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .strava-strip {
    display: grid; grid-template-columns: repeat(3, 1fr);
  }
  .strava-strip.two-col { grid-template-columns: 1fr 1fr; }
  .strava-strip > div { display: flex; flex-direction: column; gap: 2px; }
  .strava-strip > div + div { border-left: 1px solid var(--border); padding-left: 12px; }
  .strava-strip span { font-size: 11px; color: var(--text-2); font-weight: 600; }
  .strava-strip strong { font-size: 18px; font-weight: 800; }
  .set-chips { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
