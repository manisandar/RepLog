<script>
  import { db } from '../lib/db.svelte.js';
  import { clock } from '../lib/clock.svelte.js';
  import { go } from '../lib/router.svelte.js';
  import { fmtClock } from '../lib/units.js';
  import Icon from './Icon.svelte';

  const rest = $derived(db.active?.rest);
  const remaining = $derived(rest ? Math.ceil((rest.endsAt - clock.now) / 1000) : 0);
  const elapsed = $derived(db.active ? (clock.now - db.active.startedAt) / 1000 : 0);
</script>

{#if db.active}
  <button class="minibar" onclick={() => go('workout')} aria-label="Return to workout">
    <span class="dot"></span>
    <span class="grow ellipsis"><strong>{db.active.name}</strong> <span class="muted num">· {fmtClock(elapsed)}</span></span>
    {#if rest}
      <span class="rest num" class:over={remaining <= 0}>
        <Icon name="timer" size={16} />
        {remaining > 0 ? fmtClock(remaining) : 'Rest over'}
      </span>
    {/if}
    <Icon name="chevronUp" size={18} />
  </button>
{/if}

<style>
  .minibar {
    position: fixed; z-index: 39; left: 50%; transform: translateX(-50%);
    bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 10px);
    width: min(528px, calc(100% - 24px));
    display: flex; align-items: center; gap: 10px;
    padding: 0 14px; height: 52px; border-radius: 16px;
    background: var(--surface-3); color: var(--text); box-shadow: var(--shadow);
    font-size: 15px; text-align: left;
    animation: rise .3s var(--ease);
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--danger); flex-shrink: 0; }
  .rest { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 99px; background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: 14px; }
  .rest.over { background: var(--danger); color: #fff; }
  @keyframes rise { from { opacity: 0; transform: translate(-50%, 12px); } }
</style>
