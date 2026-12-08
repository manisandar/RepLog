<script>
  import {
    db, getExercise, workoutSets, workoutDurationSec, weekStats, recentWeeks, allExercises, exerciseBests
  } from '../lib/db.svelte.js';
  import { go } from '../lib/router.svelte.js';
  import { toast, confirmDialog } from '../lib/ui.svelte.js';
  import {
    distLabel, fmtSetWeight, fmtWeight, fmtClock, fmtDuration, fmtDateTime, fmtDate, distToDisplay
  } from '../lib/units.js';
  import { normalizeName } from '../lib/exercises.js';
  import Icon from '../components/Icon.svelte';

  const unit = $derived(db.settings.unit);
  const stats = $derived(weekStats());
  const weeks = $derived(recentWeeks(12));

  let tab = $state('feed'); // 'feed' | 'exercises'
  let selectedWeekIdx = $state(11); // default to current week (index 11)
  let exQuery = $state('');

  const activeWeek = $derived(weeks[selectedWeekIdx] || weeks.at(-1));
  const maxWeekWorkouts = $derived(Math.max(db.settings.weeklyGoal || 3, ...weeks.map((w) => w.workouts), 1));

  async function deleteEntry(h) {
    const ok = await confirmDialog({
      title: 'Delete activity?',
      message: `${h.name} (${fmtDate(h.endedAt)}) will be removed.`,
      confirmLabel: 'Delete',
      danger: true
    });
    if (ok) {
      db.history = db.history.filter((x) => x.id !== h.id);
      toast('Activity deleted');
    }
  }

  // Summarize an exercise's sets concisely for an activity card
  function summarizeSets(sets, type) {
    const working = sets.filter((s) => !s.warmup);
    const list = working.length ? working : sets;
    if (!list.length) return '';
    if (type === 'weight') {
      const top = list.reduce((b, c) => ((c.kg || 0) >= (b.kg || 0) ? c : b), list[0]);
      return `${list.length} sets · best ${fmtSetWeight(top, unit)} × ${top.reps}`;
    }
    if (type === 'bodyweight') {
      const topReps = Math.max(...list.map((s) => s.reps || 0));
      return `${list.length} sets · best ${topReps} reps`;
    }
    if (type === 'time') {
      const topSec = Math.max(...list.map((s) => s.sec || 0));
      return `${list.length} sets · best ${fmtClock(topSec)}`;
    }
    const totalKm = list.reduce((a, s) => a + (s.km || 0), 0);
    return `${distToDisplay(totalKm, unit)} ${distLabel(unit)}`;
  }

  const loggedExercises = $derived.by(() => {
    const counts = new Map();
    const lastTs = new Map();
    for (const h of db.history) {
      for (const e of h.exercises) {
        counts.set(e.exerciseId, (counts.get(e.exerciseId) || 0) + 1);
        if (!lastTs.has(e.exerciseId)) lastTs.set(e.exerciseId, h.endedAt);
      }
    }
    const q = normalizeName(exQuery);
    let list = allExercises().map((ex) => ({
      ...ex,
      sessions: counts.get(ex.id) || 0,
      lastAt: lastTs.get(ex.id) || 0
    }));
    if (q) {
      list = list.filter((e) => normalizeName(e.name).includes(q) || normalizeName(e.muscle).includes(q));
    } else {
      const withData = list.filter((e) => e.sessions > 0);
      if (withData.length) list = withData;
    }
    return list.sort((a, b) => b.sessions - a.sessions || b.lastAt - a.lastAt || a.name.localeCompare(b.name));
  });
</script>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">You</div>
      <h1>Progress</h1>
    </div>
    {#if stats.streak > 0}
      <span class="badge"><Icon name="flame" size={14} /> {stats.streak}w streak</span>
    {/if}
  </header>

  <!-- Strava-style Weekly Snapshot & 12-Week Bar Chart -->
  <section class="card weekly-panel stack">
    <div class="row between">
      <span class="tiny accent">
        {activeWeek?.isCurrent ? 'This Week' : `Week of ${activeWeek?.label}`}
      </span>
      <span class="faint small num">Goal: {db.settings.weeklyGoal}/wk</span>
    </div>

    <div class="hero-metrics">
      <div>
        <span class="m-lbl">Workouts</span>
        <strong class="m-val num">{activeWeek?.workouts || 0}</strong>
      </div>
      <div>
        <span class="m-lbl">Time</span>
        <strong class="m-val num">{activeWeek?.workouts ? fmtDuration(activeWeek.durationSec) : '0m'}</strong>
      </div>
      <div>
        <span class="m-lbl">Sets</span>
        <strong class="m-val num">{activeWeek?.sets || 0}</strong>
      </div>
    </div>

    <div class="weeks-chart" role="group" aria-label="Last 12 weeks activity">
      <div
        class="goal-line"
        style="bottom: {Math.min(100, ((db.settings.weeklyGoal || 3) / maxWeekWorkouts) * 100)}%"
        aria-hidden="true"
      ></div>
      {#each weeks as w, idx (w.start)}
        {@const pct = w.workouts ? Math.max(14, (w.workouts / maxWeekWorkouts) * 100) : 6}
        <button
          class="wk-col"
          class:picked={selectedWeekIdx === idx}
          class:empty-wk={w.workouts === 0}
          type="button"
          onclick={() => (selectedWeekIdx = idx)}
          aria-label="Week of {w.label}: {w.workouts} workouts"
        >
          <span class="wk-bar-wrap">
            <span class="wk-bar" style="height: {pct}%"></span>
          </span>
          <span class="wk-dot"></span>
        </button>
      {/each}
    </div>
    <div class="row between faint" style="font-size: 11px">
      <span>12 weeks ago</span>
      <span>Tap a week to inspect</span>
      <span>Now</span>
    </div>
  </section>

  <!-- Strava-style Underline Tabs -->
  <div class="underline-tabs" role="tablist">
    <button role="tab" aria-selected={tab === 'feed'} class:on={tab === 'feed'} onclick={() => (tab = 'feed')}>
      Activities ({db.history.length})
    </button>
    <button role="tab" aria-selected={tab === 'exercises'} class:on={tab === 'exercises'} onclick={() => (tab = 'exercises')}>
      Exercises
    </button>
  </div>

  {#if tab === 'feed'}
    {#if db.history.length === 0}
      <div class="card empty">
        <p>Your completed workouts will appear here like an activity feed.</p>
        <button class="btn primary" onclick={() => go('workout')}>Start a workout</button>
      </div>
    {:else}
      <div class="feed-list">
        {#each db.history as h (h.id)}
          <article class="card activity-card">
            <div class="act-header row between">
              <div class="row grow ellipsis">
                <span class="sport-badge"><Icon name="dumbbell" size={17} /></span>
                <div class="grow ellipsis">
                  <h3 class="ellipsis">{h.name}</h3>
                  <div class="muted small">{fmtDateTime(h.endedAt)}</div>
                </div>
              </div>
              {#if h.prCount}
                <span class="badge"><Icon name="trophy" size={12} /> {h.prCount} PR{h.prCount > 1 ? 's' : ''}</span>
              {/if}
              <button class="icon-btn mini" onclick={() => deleteEntry(h)} aria-label="Delete workout">
                <Icon name="trash" size={16} />
              </button>
            </div>

            <div class="act-stats">
              <div>
                <span>Time</span>
                <strong class="num">{fmtDuration(workoutDurationSec(h))}</strong>
              </div>
              <div>
                <span>Exercises</span>
                <strong class="num">{h.exercises.length}</strong>
              </div>
              <div>
                <span>Sets</span>
                <strong class="num">{workoutSets(h)}</strong>
              </div>
            </div>

            <ul class="act-lifts">
              {#each h.exercises as e}
                {@const ex = getExercise(e.exerciseId)}
                <li>
                  <button class="lift-row" type="button" onclick={() => go(`progress/exercise/${ex.id}`)}>
                    <span class="lift-name ellipsis">{ex.name}</span>
                    <span class="lift-summary muted num">{summarizeSets(e.sets, ex.type)}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </article>
        {/each}
      </div>
    {/if}

  {:else}
    <search class="search card tight row">
      <Icon name="search" size={17} />
      <input class="grow" type="search" placeholder="Search exercises…" bind:value={exQuery} autocorrect="off" spellcheck="false" />
    </search>

    <div class="list">
      {#each loggedExercises.slice(0, 60) as ex (ex.id)}
        {@const best = ex.sessions ? exerciseBests(ex.id) : null}
        <button class="list-row" onclick={() => go(`progress/exercise/${ex.id}`)}>
          <div class="label">
            <strong>{ex.name}</strong>
            <small>
              {ex.muscle} · {ex.sessions ? `${ex.sessions} session${ex.sessions === 1 ? '' : 's'}` : 'No history yet'}
            </small>
          </div>
          {#if best && best.kg > 0}
            <span class="badge neutral num">
              {best.bestSet ? fmtSetWeight(best.bestSet, unit) : fmtWeight(best.kg, unit)}
            </span>
          {/if}
          <Icon name="chevronRight" size={17} />
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .weekly-panel { gap: 12px; }

  .hero-metrics {
    display: grid; grid-template-columns: repeat(3, 1fr);
  }
  .hero-metrics > div { display: flex; flex-direction: column; gap: 1px; }
  .hero-metrics > div + div { border-left: 1px solid var(--border); padding-left: 12px; }
  .m-lbl { font-size: 11.5px; color: var(--text-2); font-weight: 600; }
  .m-val { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; }

  .weeks-chart {
    position: relative;
    height: 82px;
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: 5px;
    align-items: end;
    padding-top: 8px;
  }
  .goal-line {
    position: absolute; left: 0; right: 0;
    border-top: 1px dashed var(--border-strong);
    pointer-events: none;
  }
  .wk-col {
    height: 100%;
    display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 5px;
    padding: 0 2px;
  }
  .wk-bar-wrap {
    width: 100%; flex: 1;
    display: flex; align-items: flex-end; justify-content: center;
  }
  .wk-bar {
    width: 100%; max-width: 14px;
    border-radius: 4px 4px 2px 2px;
    background: color-mix(in oklab, var(--accent) 38%, var(--surface-3));
    transition: height .2s var(--ease), background .15s;
  }
  .wk-col.empty-wk .wk-bar { background: var(--surface-2); }
  .wk-col.picked .wk-bar { background: var(--accent); }
  .wk-dot {
    width: 5px; height: 5px; border-radius: 50%;
    background: transparent;
  }
  .wk-col.picked .wk-dot { background: var(--accent); }

  .feed-list { display: flex; flex-direction: column; gap: 12px; }
  .activity-card { display: flex; flex-direction: column; gap: 12px; padding: 14px; }

  .sport-badge {
    width: 36px; height: 36px; border-radius: 50%;
    background: var(--accent-soft); color: var(--accent-ink);
    display: grid; place-items: center; flex-shrink: 0;
  }
  .mini { width: 32px; height: 32px; }

  .act-stats {
    display: grid; grid-template-columns: repeat(3, 1fr);
    padding: 10px 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
  }
  .act-stats > div { display: flex; flex-direction: column; gap: 1px; }
  .act-stats > div + div { border-left: 1px solid var(--border); padding-left: 12px; }
  .act-stats span { font-size: 11px; color: var(--text-2); font-weight: 600; }
  .act-stats strong { font-size: 17px; font-weight: 800; }

  .act-lifts { list-style: none; display: flex; flex-direction: column; gap: 5px; }
  .lift-row {
    width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
    text-align: left; padding: 2px 0; font-size: 13.5px;
  }
  .lift-row:active { opacity: .7; }
  .lift-name { font-weight: 650; }
  .lift-summary { font-size: 12.5px; flex-shrink: 0; }

  .search input { background: transparent; min-height: 28px; font-size: 15px; }
</style>
