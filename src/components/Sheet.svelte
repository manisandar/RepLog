<script>
  import { fade, fly } from 'svelte/transition';
  import Icon from './Icon.svelte';

  let { open = false, title = '', onclose, children, footer, full = false } = $props();

  $effect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  });
</script>

<svelte:window onkeydown={(e) => { if (open && e.key === 'Escape') onclose?.(); }} />

{#if open}
  <div class="overlay" transition:fade={{ duration: 180 }} onclick={() => onclose?.()} role="presentation"></div>
  <div class="sheet" class:full role="dialog" aria-modal="true" aria-label={title} transition:fly={{ y: 400, duration: 260, opacity: 1 }}>
    <div class="handle"></div>
    {#if title}
      <header>
        <h2>{title}</h2>
        <button class="icon-btn" onclick={() => onclose?.()} aria-label="Close"><Icon name="x" /></button>
      </header>
    {/if}
    <div class="body">{@render children?.()}</div>
    {#if footer}<div class="footer">{@render footer()}</div>{/if}
  </div>
{/if}

<style>
  .overlay { position: fixed; inset: 0; z-index: 60; background: var(--overlay); }
  .sheet {
    position: fixed; z-index: 61; left: 50%; bottom: 0; transform: translateX(-50%);
    width: min(560px, 100%); max-height: 88dvh;
    display: flex; flex-direction: column;
    background: var(--surface); border-radius: 24px 24px 0 0;
    padding-bottom: var(--safe-bottom);
    box-shadow: var(--shadow);
  }
  .sheet.full { height: 88dvh; }
  .handle { width: 38px; height: 5px; border-radius: 9px; background: var(--surface-3); margin: 8px auto 0; flex-shrink: 0; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 6px 8px 4px 20px; flex-shrink: 0; }
  .body { overflow-y: auto; padding: 8px 20px 20px; display: flex; flex-direction: column; gap: 14px; flex: 1; overscroll-behavior: contain; }
  .footer { padding: 12px 20px 16px; border-top: 1px solid var(--border); flex-shrink: 0; }
</style>
