<script>
  import { TEMPLATES } from '../lib/templates.js';
  import Icon from './Icon.svelte';

  let { onpick, showBlank = false, onblank } = $props();
</script>

<div class="tpl-list">
  {#each TEMPLATES as tpl (tpl.id)}
    <button class="tpl-row" type="button" onclick={() => onpick?.(tpl)}>
      <div class="grow">
        <div class="row">
          <strong>{tpl.name}</strong>
          <span class="badge">{tpl.level}</span>
        </div>
        <div class="muted small">{tpl.days.map((d) => d.name).join(' · ')}</div>
      </div>
      <span class="add-pill"><Icon name="plus" size={14} /> Use</span>
    </button>
  {/each}

  {#if showBlank}
    <button class="tpl-row blank" type="button" onclick={() => onblank?.()}>
      <div class="grow">
        <strong>Custom empty program</strong>
        <div class="muted small">Build your own split from scratch</div>
      </div>
      <Icon name="chevronRight" size={17} />
    </button>
  {/if}
</div>

<style>
  .tpl-list { display: flex; flex-direction: column; gap: 8px; }
  .tpl-row {
    display: flex; align-items: center; gap: 10px;
    width: 100%; text-align: left;
    padding: 11px 13px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    transition: transform .12s var(--ease), border-color .12s, background .12s;
  }
  .tpl-row:active { transform: scale(.988); background: var(--surface-2); }
  .tpl-row.blank { border-style: dashed; background: transparent; }
  .add-pill {
    display: inline-flex; align-items: center; gap: 3px;
    padding: 5px 10px; border-radius: 8px;
    background: var(--surface-2); color: var(--text);
    font-size: 12.5px; font-weight: 700; flex-shrink: 0;
  }
</style>
