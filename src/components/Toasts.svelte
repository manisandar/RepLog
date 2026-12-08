<script>
  import { ui, dismissToast } from '../lib/ui.svelte.js';
  import { fly } from 'svelte/transition';
</script>

<div class="toasts" aria-live="polite">
  {#each ui.toasts as t (t.id)}
    <div class="toast" transition:fly={{ y: 20, duration: 200 }}>
      <span class="grow">{t.message}</span>
      {#if t.action}
        <button class="act" onclick={() => { t.onAction?.(); dismissToast(t.id); }}>{t.action}</button>
      {/if}
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed; z-index: 90; left: 50%; transform: translateX(-50%);
    top: calc(var(--safe-top) + 12px);
    width: min(520px, calc(100% - 24px));
    display: flex; flex-direction: column; gap: 8px; pointer-events: none;
  }
  .toast {
    pointer-events: auto; display: flex; align-items: center; gap: 12px;
    padding: 12px 16px; border-radius: 14px;
    background: var(--text); color: var(--bg); font-weight: 600; font-size: 15px;
    box-shadow: var(--shadow);
  }
  .act { color: var(--accent); font-weight: 800; padding: 4px 6px; filter: brightness(.85); }
  :global([data-theme='light']) .act { filter: none; }
</style>
