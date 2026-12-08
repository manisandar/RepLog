<script>
  import { db, adjustRest, stopRest } from '../lib/db.svelte.js';
  import { clock } from '../lib/clock.svelte.js';
  import { fmtClock } from '../lib/units.js';
  import Icon from './Icon.svelte';

  const rest = $derived(db.active?.rest);
  const diffSec = $derived(rest ? Math.ceil((rest.endsAt - clock.now) / 1000) : 0);
  const overBy = $derived(diffSec < 0 ? Math.abs(diffSec) : 0);
  const progress = $derived(
    rest && rest.total > 0 ? Math.max(0, Math.min(1, (rest.endsAt - clock.now) / (rest.total * 1000))) : 0
  );
</script>

{#if rest}
  <div class="restbar" class:over={diffSec <= 0} role="status" aria-live="off">
    <div class="bar-track" aria-hidden="true">
      <div class="bar-fill" style="width: {(progress * 100).toFixed(1)}%"></div>
    </div>

    <div class="inner row between">
      <div class="grow ellipsis">
        {#if diffSec > 0}
          <div class="tiny muted ellipsis">{rest.label || 'Rest timer'}</div>
          <div class="time num">{fmtClock(diffSec)}</div>
        {:else}
          <div class="tiny over-lbl">Rest finished</div>
          <div class="over-msg num">
            {overBy > 3 ? `Ended ${fmtClock(overBy)} ago` : 'Ready for next set'}
          </div>
        {/if}
      </div>

      <div class="controls row">
        <button class="pill" onclick={() => adjustRest(-15)} aria-label="Subtract 15 seconds">−15s</button>
        <button class="pill" onclick={() => adjustRest(15)} aria-label="Add 15 seconds">+15s</button>
        <button class="pill dismiss" onclick={stopRest}>{diffSec > 0 ? 'Skip' : 'Done'}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .restbar {
    position: fixed; z-index: 38; left: 50%; transform: translateX(-50%);
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 10px);
    width: min(528px, calc(100% - 24px));
    background: var(--surface-3);
    border: 1px solid color-mix(in oklab, var(--accent) 40%, var(--border));
    border-radius: 18px;
    overflow: hidden;
    box-shadow: var(--shadow);
  }
  .restbar.over { border-color: var(--danger); }
  .bar-track { height: 4px; background: var(--surface-2); }
  .bar-fill { height: 100%; background: var(--accent); transition: width .25s linear; }
  .restbar.over .bar-fill { background: var(--danger); width: 100% !important; }
  .inner { padding: 10px 14px; gap: 10px; }
  .time { font-size: 22px; font-weight: 800; color: var(--accent-ink); line-height: 1.1; }
  .over-lbl { color: var(--danger); }
  .over-msg { font-size: 16px; font-weight: 700; }
  .controls { gap: 6px; flex-shrink: 0; }
  .pill {
    min-height: 36px; padding: 0 11px; border-radius: 10px;
    background: var(--surface-2); color: var(--text);
    font-size: 13px; font-weight: 700;
  }
  .pill.dismiss { background: var(--accent); color: var(--on-accent); }
  .restbar.over .pill.dismiss { background: var(--danger); color: #fff; }
</style>
