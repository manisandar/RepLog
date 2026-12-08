<script>
  import { db, addProgram, setUnit } from '../lib/db.svelte.js';
  import { recommendTemplate, programFromTemplate } from '../lib/templates.js';
  import { go } from '../lib/router.svelte.js';
  import Icon from '../components/Icon.svelte';

  let step = $state(0);
  let unit = $state(db.settings.unit || 'kg');
  let experience = $state('intermediate'); // 'beginner' | 'intermediate'
  let equipment = $state('gym'); // 'gym' | 'none'
  let daysPerWeek = $state(3);

  const recommended = $derived(recommendTemplate({ experience, daysPerWeek, equipment }));

  function skip() {
    setUnit(unit);
    db.meta.onboarded = true;
    go('home');
  }

  function finishWithTemplate() {
    setUnit(unit);
    db.settings.weeklyGoal = daysPerWeek;
    if (recommended) {
      addProgram(programFromTemplate(recommended), true);
    }
    db.meta.onboarded = true;
    go('home');
  }
</script>

<div class="onboard">
  <header class="row between">
    <div class="brand row">
      <span class="logo"><Icon name="dumbbell" size={20} /></span>
      <strong>RepLog</strong>
    </div>
    <button class="btn ghost sm" onclick={skip}>Skip</button>
  </header>

  {#if step === 0}
    <section class="hero stack">
      <h1>Fast, zero-friction gym logging.</h1>
      <p class="muted">Offline-first, remembers your weights automatically, and stays out of your way between sets. No account required.</p>

      <div class="card stack">
        <div class="field">
          <span>Preferred weight unit</span>
          <div class="segmented">
            <button class:on={unit === 'kg'} onclick={() => (unit = 'kg')}>Kilograms (kg)</button>
            <button class:on={unit === 'lb'} onclick={() => (unit = 'lb')}>Pounds (lb)</button>
          </div>
        </div>
      </div>

      <div class="stack" style="margin-top: auto">
        <button class="btn primary lg block" onclick={() => (step = 1)}>
          Build my starter program
          <Icon name="chevronRight" size={18} />
        </button>
        <button class="btn block" onclick={skip}>Start empty / browse templates</button>
      </div>
    </section>
  {:else}
    <section class="quiz stack">
      <div>
        <span class="tiny accent">Quick setup</span>
        <h2>Tell us how you train</h2>
      </div>

      <div class="card stack">
        <div class="field">
          <span>Experience</span>
          <div class="segmented">
            <button class:on={experience === 'beginner'} onclick={() => (experience = 'beginner')}>Beginner</button>
            <button class:on={experience === 'intermediate'} onclick={() => (experience = 'intermediate')}>Intermediate+</button>
          </div>
        </div>

        <div class="field">
          <span>Equipment</span>
          <div class="segmented">
            <button class:on={equipment === 'gym'} onclick={() => (equipment = 'gym')}>Full gym</button>
            <button class:on={equipment === 'none'} onclick={() => (equipment = 'none')}>Bodyweight only</button>
          </div>
        </div>

        <div class="field">
          <span>Days per week</span>
          <div class="segmented">
            {#each [2, 3, 4, 5, 6] as d}
              <button class:on={daysPerWeek === d} onclick={() => (daysPerWeek = d)}>{d}</button>
            {/each}
          </div>
        </div>
      </div>

      {#if recommended}
        <div class="card rec stack">
          <div class="row between">
            <span class="tiny accent">Recommended starter</span>
            <span class="badge">{recommended.days.length} day{recommended.days.length > 1 ? 's' : ''}</span>
          </div>
          <h3>{recommended.name}</h3>
          <p class="muted small">{recommended.description}</p>
          <p class="faint small">Days: {recommended.days.map((d) => d.name).join(' · ')}</p>
        </div>
      {/if}

      <div class="two" style="margin-top: auto">
        <button class="btn lg" onclick={() => (step = 0)}>Back</button>
        <button class="btn primary lg" onclick={finishWithTemplate}>Use program</button>
      </div>
    </section>
  {/if}
</div>

<style>
  .onboard {
    min-height: 100dvh;
    max-width: 520px;
    margin: 0 auto;
    padding: calc(var(--safe-top) + 16px) 20px calc(var(--safe-bottom) + 24px);
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .logo {
    width: 34px; height: 34px; border-radius: 10px;
    background: var(--accent); color: var(--on-accent);
    display: grid; place-items: center;
  }
  .hero, .quiz { flex: 1; }
  .hero h1 { font-size: 34px; margin-top: 12px; }
  .rec { border-color: color-mix(in oklab, var(--accent) 40%, var(--border)); }
  .two { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; }
</style>
