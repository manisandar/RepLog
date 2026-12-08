<script>
  import {
    db, ACCENTS, WIDGETS, setUnit, exportJSON, exportCSV, importJSON, resetAll, moveItem
  } from '../lib/db.svelte.js';
  import { storage } from '../lib/storage.js';
  import { requestNotifications } from '../lib/clock.svelte.js';
  import { toast, confirmDialog } from '../lib/ui.svelte.js';
  import { fmtDate } from '../lib/units.js';
  import Icon from '../components/Icon.svelte';

  const unit = $derived(db.settings.unit);
  let fileInput;

  async function toggleNotify() {
    if (db.settings.notify) {
      db.settings.notify = false;
      return;
    }
    const perm = await requestNotifications();
    if (perm === 'granted') {
      db.settings.notify = true;
      toast('Rest notifications enabled');
    } else if (perm === 'unsupported') {
      toast('Notifications are not supported in this browser');
    } else {
      toast('Notification permission was blocked');
    }
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportJSON() {
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(exportJSON(), `RepLog-Backup-${date}.json`, 'application/json');
    toast('Backup downloaded');
  }

  function handleExportCSV() {
    const date = new Date().toISOString().slice(0, 10);
    downloadFile(exportCSV(), `RepLog-Workouts-${date}.csv`, 'text/csv');
    toast('CSV exported');
  }

  function handleImportFile(e) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const ok = await confirmDialog({
        title: 'Restore from backup?',
        message: 'This will replace current programs and history on this device with the backup file.',
        confirmLabel: 'Restore'
      });
      if (!ok) return;
      const res = importJSON(String(reader.result || ''));
      if (res.ok) toast(`Restored ${res.workouts} workouts & ${res.programs} programs`);
      else toast(res.error);
    };
    reader.readAsText(file);
  }

  async function handleResetAll() {
    const ok = await confirmDialog({
      title: 'Erase all RepLog data?',
      message: 'Export a JSON backup first if you want to keep your workouts. This cannot be undone.',
      confirmLabel: 'Erase everything',
      danger: true
    });
    if (ok) {
      resetAll();
      toast('All local data cleared');
    }
  }

  const usedKB = $derived(Math.max(1, Math.round(storage.usage() / 1024)));
</script>

<div class="page">
  <header class="page-header">
    <div>
      <div class="eyebrow">Preferences</div>
      <h1>Settings</h1>
    </div>
  </header>

  <!-- Appearance -->
  <div class="section-title">Appearance</div>
  <div class="card stack">
    <div class="field">
      <span>Theme</span>
      <div class="segmented">
        {#each [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']] as [id, lbl]}
          <button class:on={db.settings.theme === id} onclick={() => (db.settings.theme = id)}>{lbl}</button>
        {/each}
      </div>
    </div>

    <div class="field">
      <span>Brand accent</span>
      <div class="swatches">
        {#each ACCENTS as a (a.id)}
          <button
            class="swatch"
            class:picked={db.settings.accent === a.id}
            style="background: {a.color}; color: {a.on}"
            onclick={() => (db.settings.accent = a.id)}
            aria-label={a.label}
            title={a.label}
          >
            {#if db.settings.accent === a.id}<Icon name="check" size={15} stroke={3} />{/if}
          </button>
        {/each}
      </div>
    </div>
  </div>

  <!-- Units & Stepper Increments -->
  <div class="section-title">Units & increments</div>
  <div class="card stack">
    <div class="field">
      <span>Default unit (you can still switch kg/lb per set anytime)</span>
      <div class="segmented">
        <button class:on={unit === 'kg'} onclick={() => setUnit('kg')}>Metric (kg / km)</button>
        <button class:on={unit === 'lb'} onclick={() => setUnit('lb')}>Imperial (lb / mi)</button>
      </div>
    </div>

    <div class="two">
      <label class="field">
        <span>+/− step for kg</span>
        <input class="input num" type="number" min="0.25" step="0.25" inputmode="decimal" bind:value={db.settings.steps.kg} />
      </label>
      <label class="field">
        <span>+/− step for lb</span>
        <input class="input num" type="number" min="0.5" step="0.5" inputmode="decimal" bind:value={db.settings.steps.lb} />
      </label>
    </div>
  </div>

  <!-- Rest Timer & Goals -->
  <div class="section-title">Rest timer & goal</div>
  <div class="list">
    <div class="list-row">
      <div class="label">
        <strong>Working set rest (sec)</strong>
        <small>Default timer between sets</small>
      </div>
      <input class="input num compact-in" type="number" min="10" max="600" step="15" aria-label="Default rest seconds" bind:value={db.settings.restDefault} />
    </div>

    <div class="list-row">
      <div class="label">
        <strong>Warm-up rest (sec)</strong>
        <small>Shorter rest when set is marked W</small>
      </div>
      <input class="input num compact-in" type="number" min="10" max="600" step="15" aria-label="Warm-up rest seconds" bind:value={db.settings.warmupRest} />
    </div>

    <div class="list-row">
      <div class="label">
        <strong>Weekly workout goal</strong>
        <small>Used for your weekly progress & streak</small>
      </div>
      <select class="input compact-in num" aria-label="Weekly workout goal" bind:value={db.settings.weeklyGoal}>
        {#each [1, 2, 3, 4, 5, 6, 7] as n}<option value={n}>{n} / wk</option>{/each}
      </select>
    </div>

    <div class="list-row">
      <div class="label">
        <strong>Audio chime</strong>
        <small>Sound when rest ends</small>
      </div>
      <button class="switch" class:on={db.settings.sound} role="switch" aria-checked={db.settings.sound} aria-label="Toggle sound" onclick={() => (db.settings.sound = !db.settings.sound)}></button>
    </div>

    <div class="list-row">
      <div class="label">
        <strong>Vibration</strong>
        <small>Haptics on set completion & timer</small>
      </div>
      <button class="switch" class:on={db.settings.vibrate} role="switch" aria-checked={db.settings.vibrate} aria-label="Toggle vibration" onclick={() => (db.settings.vibrate = !db.settings.vibrate)}></button>
    </div>

    <div class="list-row">
      <div class="label">
        <strong>Background notifications</strong>
        <small>Best-effort alert when app is in background</small>
      </div>
      <button class="switch" class:on={db.settings.notify} role="switch" aria-checked={db.settings.notify} aria-label="Toggle notifications" onclick={toggleNotify}></button>
    </div>
  </div>

  <!-- Home Widgets -->
  <div class="section-title">Home widgets</div>
  <div class="list">
    {#each db.settings.homeWidgets as item, idx (item.id)}
      {@const meta = WIDGETS.find((x) => x.id === item.id)}
      {#if meta}
        <div class="list-row">
          <div class="label">
            <strong>{meta.label}</strong>
            {#if meta.locked}<small>Always visible</small>{/if}
          </div>
          <button class="icon-btn" disabled={idx === 0} onclick={() => moveItem(db.settings.homeWidgets, idx, -1)} aria-label="Move up"><Icon name="up" size={17} /></button>
          <button class="icon-btn" disabled={idx === db.settings.homeWidgets.length - 1} onclick={() => moveItem(db.settings.homeWidgets, idx, 1)} aria-label="Move down"><Icon name="down" size={17} /></button>
          {#if !meta.locked}
            <button class="switch" class:on={item.visible} role="switch" aria-checked={item.visible} aria-label="Toggle {meta.label}" onclick={() => (item.visible = !item.visible)}></button>
          {/if}
        </div>
      {/if}
    {/each}
  </div>

  <!-- Data & Backup -->
  <div class="section-title">Offline data & backup</div>
  <div class="card stack">
    <p class="muted small">
      Stored locally on this device ({usedKB} KB used).
      {#if db.meta.lastBackup}
        Last backup: {fmtDate(db.meta.lastBackup, { month: 'short', day: 'numeric', year: 'numeric' })}.
      {/if}
    </p>

    <div class="two">
      <button class="btn" onclick={handleExportJSON}>
        <Icon name="download" size={16} /> Export JSON
      </button>
      <button class="btn" onclick={() => fileInput?.click()}>
        <Icon name="upload" size={16} /> Import JSON
      </button>
      <input bind:this={fileInput} type="file" accept=".json,application/json" class="sr-only" onchange={handleImportFile} />
    </div>

    <button class="btn block" onclick={handleExportCSV}>
      <Icon name="download" size={16} /> Export CSV
    </button>
  </div>

  <button class="btn danger block" onclick={handleResetAll}>
    <Icon name="trash" size={16} /> Erase all data
  </button>
</div>

<style>
  .swatches { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; }
  .swatch {
    aspect-ratio: 1; border-radius: 50%;
    display: grid; place-items: center;
    forced-color-adjust: none;
    transition: transform .15s var(--ease);
  }
  .swatch.picked { outline: 2px solid var(--text); outline-offset: 2px; transform: scale(1.06); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .compact-in { width: 88px; text-align: center; min-height: 36px; padding: 0 8px; }
</style>
