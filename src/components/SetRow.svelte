<script>
  import { db, stepForUnit } from '../lib/db.svelte.js';
  import { haptic } from '../lib/ui.svelte.js';
  import {
    distLabel, toDisplay, fromDisplay, distToDisplay, distFromDisplay, fmtClock, parseClock, round
  } from '../lib/units.js';
  import Icon from './Icon.svelte';

  let { set, index, workingNumber, type, prevSet = null, ontoggle, ondelete } = $props();

  const globalUnit = $derived(db.settings.unit);
  const setUnit = $derived(set.unit || globalUnit);
  const step = $derived(stepForUnit(setUnit));

  // Ensure weight field stays initialized cleanly
  const shownWeight = $derived(
    set.weight != null ? set.weight : toDisplay(set.kg || 0, setUnit)
  );

  // Swipe-left to delete set (delete layer only mounts while actively swiped so it never bleeds through)
  let dx = $state(0);
  let startX = 0;
  let startY = 0;
  let swiping = false;
  let lockedAxis = '';

  function onPointerDown(e) {
    if (e.target.closest('input, button')) return;
    startX = e.clientX;
    startY = e.clientY;
    swiping = true;
    lockedAxis = '';
  }

  function onPointerMove(e) {
    if (!swiping) return;
    const mx = e.clientX - startX;
    const my = e.clientY - startY;
    if (!lockedAxis) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      lockedAxis = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
    }
    if (lockedAxis !== 'x') return;
    dx = Math.max(-104, Math.min(0, mx));
  }

  function onPointerUp() {
    if (!swiping) return;
    swiping = false;
    if (dx <= -84) {
      haptic(15);
      dx = 0;
      ondelete?.();
    } else if (dx <= -40) {
      dx = -64;
    } else {
      dx = 0;
    }
  }

  function toggleWarmup() {
    set.warmup = !set.warmup;
    haptic(8);
  }

  function setWeightVal(raw) {
    const val = Math.max(0, round(parseFloat(String(raw).replace(',', '.')) || 0, 2));
    set.unit = setUnit;
    set.weight = val;
    set.kg = fromDisplay(val, setUnit);
  }

  function toggleUnit() {
    const nextUnit = setUnit === 'kg' ? 'lb' : 'kg';
    const currentNum = Number(shownWeight) || 0;
    set.unit = nextUnit;
    set.weight = currentNum;
    set.kg = fromDisplay(currentNum, nextUnit);
    haptic(8);
  }

  function bumpWeight(dir) {
    const cur = Number(shownWeight) || 0;
    setWeightVal(Math.max(0, round(cur + dir * step, 2)));
  }

  function bumpReps(dir) {
    set.reps = Math.max(0, (Number(set.reps) || 0) + dir);
  }

  function bumpSec(dir) {
    set.sec = Math.max(5, (Number(set.sec) || 0) + dir * 15);
  }

  const prevLabel = $derived.by(() => {
    if (!prevSet) return '—';
    if (type === 'bodyweight') return `${prevSet.reps || 0} reps`;
    if (type === 'time') return fmtClock(prevSet.sec || 0);
    return '—';
  });
</script>

<div class="swipe-wrap">
  {#if dx < -2}
    <button class="delete-reveal" type="button" onclick={() => { dx = 0; ondelete?.(); }} aria-label="Delete set">
      <Icon name="trash" size={17} />
    </button>
  {/if}

  <div
    class="set-row"
    class:single={type === 'bodyweight' || type === 'time'}
    class:weight-mode={type === 'weight'}
    class:done={set.done}
    class:warmup={set.warmup}
    role="group"
    aria-label="Set {index + 1}"
    style={dx ? `transform: translateX(${dx}px)` : undefined}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
  >
    <button
      class="set-num num"
      class:is-warm={set.warmup}
      type="button"
      onclick={toggleWarmup}
      title="Tap to toggle warm-up"
      aria-label={set.warmup ? 'Warm-up set (tap for working set)' : `Set ${workingNumber} (tap for warm-up)`}
    >
      {set.warmup ? 'W' : workingNumber}
    </button>

    {#if type === 'weight'}
      <div class="box weight-box">
        <button class="step" type="button" onclick={() => bumpWeight(-1)} aria-label="Decrease weight">−</button>
        <input
          class="val num"
          type="number"
          step="any"
          inputmode="decimal"
          aria-label="Weight in {setUnit}"
          value={shownWeight}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => setWeightVal(e.currentTarget.value)}
        />
        <button
          class="unit-pill"
          class:is-lb={setUnit === 'lb'}
          type="button"
          onclick={toggleUnit}
          title="Switch between kg and lb for this set"
          aria-label="Unit {setUnit}, tap to switch"
        >{setUnit}</button>
        <button class="step" type="button" onclick={() => bumpWeight(1)} aria-label="Increase weight">+</button>
      </div>

      <div class="box">
        <button class="step" type="button" onclick={() => bumpReps(-1)} aria-label="Decrease reps">−</button>
        <input
          class="val num"
          type="number"
          step="1"
          inputmode="numeric"
          aria-label="Reps"
          value={set.reps}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => (set.reps = Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
        />
        <button class="step" type="button" onclick={() => bumpReps(1)} aria-label="Increase reps">+</button>
      </div>

    {:else if type === 'bodyweight'}
      <div class="prev-col muted small num">{prevLabel}</div>
      <div class="box">
        <button class="step" type="button" onclick={() => bumpReps(-1)} aria-label="Decrease reps">−</button>
        <input
          class="val num"
          type="number"
          step="1"
          inputmode="numeric"
          aria-label="Reps"
          value={set.reps}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => (set.reps = Math.max(0, parseInt(e.currentTarget.value, 10) || 0))}
        />
        <button class="step" type="button" onclick={() => bumpReps(1)} aria-label="Increase reps">+</button>
      </div>

    {:else if type === 'time'}
      <div class="prev-col muted small num">{prevLabel}</div>
      <div class="box">
        <button class="step" type="button" onclick={() => bumpSec(-1)} aria-label="Minus 15 seconds">−</button>
        <input
          class="val num"
          type="text"
          inputmode="numeric"
          aria-label="Duration"
          value={fmtClock(set.sec)}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => (set.sec = Math.max(0, parseClock(e.currentTarget.value)))}
        />
        <button class="step" type="button" onclick={() => bumpSec(1)} aria-label="Plus 15 seconds">+</button>
      </div>

    {:else if type === 'distance'}
      <div class="box">
        <input
          class="val num"
          type="number"
          step="0.05"
          inputmode="decimal"
          aria-label="Distance in {distLabel(globalUnit)}"
          value={distToDisplay(set.km, globalUnit)}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => (set.km = distFromDisplay(e.currentTarget.value, globalUnit))}
        />
      </div>
      <div class="box">
        <input
          class="val num"
          type="text"
          inputmode="numeric"
          aria-label="Duration"
          value={fmtClock(set.sec)}
          onfocus={(e) => e.currentTarget.select()}
          onchange={(e) => (set.sec = Math.max(0, parseClock(e.currentTarget.value)))}
        />
      </div>
    {/if}

    <button
      class="check"
      class:on={set.done}
      type="button"
      onclick={() => { haptic(12); ontoggle?.(); }}
      aria-label={set.done ? 'Mark set incomplete' : 'Complete set'}
    >
      <Icon name="check" size={18} stroke={3} />
    </button>
  </div>
</div>

<style>
  .swipe-wrap { position: relative; overflow: hidden; border-radius: 10px; }
  .delete-reveal {
    position: absolute; right: 0; top: 0; bottom: 0; width: 64px;
    background: var(--danger); color: #fff;
    display: grid; place-items: center; border-radius: 10px;
  }

  .set-row {
    position: relative; z-index: 1;
    display: grid;
    grid-template-columns: 30px 1fr 1fr 36px;
    align-items: center;
    gap: 6px;
    padding: 4px 5px;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid transparent;
    touch-action: pan-y;
    transition: background .15s, border-color .15s;
  }
  .set-row.weight-mode {
    grid-template-columns: 30px minmax(0, 1.38fr) minmax(0, 0.92fr) 36px;
  }
  .set-row.single {
    grid-template-columns: 30px 1fr 132px 36px;
  }
  .set-row.done {
    background: color-mix(in oklab, var(--success) 13%, var(--surface));
    border-color: color-mix(in oklab, var(--success) 32%, transparent);
  }

  .set-num {
    width: 30px; height: 34px; border-radius: 8px;
    background: var(--surface-2); color: var(--text-2);
    font-weight: 800; font-size: 12.5px;
  }
  .set-row.done .set-num {
    background: color-mix(in oklab, var(--success) 20%, var(--surface));
    color: var(--success);
  }
  .set-num.is-warm {
    background: color-mix(in oklab, var(--warn) 20%, var(--surface)) !important;
    color: var(--warn) !important;
  }

  .prev-col {
    padding-left: 6px;
    font-size: 12.5px;
  }

  .box {
    display: flex; align-items: center;
    background: var(--surface-2);
    border: 1px solid var(--border);
    border-radius: 9px;
    height: 36px; overflow: hidden;
  }
  .box:focus-within { border-color: var(--accent); }
  .set-row.done .box {
    background: color-mix(in oklab, var(--surface) 78%, transparent);
    border-color: color-mix(in oklab, var(--success) 24%, var(--border));
  }

  .step {
    width: 26px; height: 36px; flex-shrink: 0;
    color: var(--text-2); font-size: 16px; font-weight: 700;
    display: grid; place-items: center;
  }
  .step:active { background: var(--surface-3); color: var(--text); }

  .val {
    width: 100%; min-width: 0; height: 36px;
    text-align: center; background: transparent;
    font-weight: 750; font-size: 15px;
    padding: 0 2px;
    appearance: textfield;
  }
  .val::-webkit-outer-spin-button, .val::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }

  .unit-pill {
    height: 22px; padding: 0 5px; margin-right: 1px;
    border-radius: 5px;
    background: var(--surface-3);
    color: var(--text-2);
    font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .02em;
    flex-shrink: 0;
    transition: background .12s, color .12s;
  }
  .unit-pill.is-lb {
    background: color-mix(in oklab, var(--accent) 22%, var(--surface-2));
    color: var(--accent-ink);
  }
  .unit-pill:active { transform: scale(.94); }

  .check {
    width: 36px; height: 34px; border-radius: 9px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text-3);
    display: grid; place-items: center;
    transition: background .14s, color .14s, border-color .14s, transform .12s var(--ease);
  }
  .check.on {
    background: var(--success);
    border-color: transparent;
    color: #FFFFFF;
  }
  .check:active { transform: scale(.92); }
</style>
