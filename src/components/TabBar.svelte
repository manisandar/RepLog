<script>
  import Icon from './Icon.svelte';
  import { go } from '../lib/router.svelte.js';
  import { db } from '../lib/db.svelte.js';

  let { active } = $props();

  const tabs = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'workout', label: 'Workout', icon: 'dumbbell' },
    { id: 'programs', label: 'Programs', icon: 'list' },
    { id: 'progress', label: 'Progress', icon: 'chart' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];
</script>

<nav class="tabbar" aria-label="Main">
  {#each tabs as t (t.id)}
    <button class="tab" class:on={active === t.id} aria-current={active === t.id ? 'page' : undefined} onclick={() => go(t.id)}>
      <span class="ico">
        <Icon name={t.icon} size={24} stroke={active === t.id ? 2.4 : 1.9} />
        {#if t.id === 'workout' && db.active}<span class="live-dot" aria-label="Workout in progress"></span>{/if}
      </span>
      <span class="lbl">{t.label}</span>
    </button>
  {/each}
</nav>

<style>
  .tabbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
    display: flex; justify-content: center;
    padding-bottom: var(--safe-bottom);
    background: color-mix(in oklab, var(--bg) 82%, transparent);
    backdrop-filter: blur(18px) saturate(1.4);
    -webkit-backdrop-filter: blur(18px) saturate(1.4);
    border-top: 1px solid var(--border);
  }
  .tab {
    flex: 1; max-width: 112px; height: var(--tabbar-h);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
    color: var(--text-3); font-size: 11px; font-weight: 600;
    transition: color .15s;
  }
  .tab.on { color: var(--accent-ink); }
  .tab:active .ico { transform: scale(.9); }
  .ico { position: relative; display: grid; transition: transform .12s var(--ease); }
  .live-dot {
    position: absolute; top: -2px; right: -4px; width: 9px; height: 9px; border-radius: 50%;
    background: var(--danger); border: 2px solid var(--bg);
    animation: pulse 1.6s infinite;
  }
  @keyframes pulse { 50% { transform: scale(1.25); } }
</style>
