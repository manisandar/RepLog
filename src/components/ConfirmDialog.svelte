<script>
  import { ui, closeConfirm } from '../lib/ui.svelte.js';
  import { fade, scale } from 'svelte/transition';
</script>

<svelte:window onkeydown={(e) => { if (ui.confirm && e.key === 'Escape') closeConfirm(false); }} />

{#if ui.confirm}
  <div class="overlay" transition:fade={{ duration: 150 }} onclick={(e) => { if (e.target === e.currentTarget) closeConfirm(false); }} role="presentation">
    <div class="dialog" role="alertdialog" tabindex="-1" aria-modal="true" aria-labelledby="cd-title" transition:scale={{ start: 0.94, duration: 180 }}>
      <h2 id="cd-title">{ui.confirm.title}</h2>
      {#if ui.confirm.message}<p class="muted">{ui.confirm.message}</p>{/if}
      <div class="actions">
        <button class="btn" onclick={() => closeConfirm(false)}>{ui.confirm.cancelLabel}</button>
        <button class="btn {ui.confirm.danger ? 'danger' : 'primary'}" onclick={() => closeConfirm(true)}>{ui.confirm.confirmLabel}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay { position: fixed; inset: 0; z-index: 80; background: var(--overlay); display: grid; place-items: center; padding: 24px; }
  .dialog { width: min(360px, 100%); background: var(--surface); border-radius: 22px; padding: 22px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow); }
  .dialog h2 { font-size: 19px; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
</style>
