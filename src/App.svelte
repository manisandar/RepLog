<script>
  import { db, ACCENTS } from './lib/db.svelte.js';
  import { route } from './lib/router.svelte.js';
  import { unlockAudio } from './lib/clock.svelte.js';
  import TabBar from './components/TabBar.svelte';
  import MiniBar from './components/MiniBar.svelte';
  import Toasts from './components/Toasts.svelte';
  import ConfirmDialog from './components/ConfirmDialog.svelte';
  import Onboarding from './views/Onboarding.svelte';
  import Home from './views/Home.svelte';
  import Workout from './views/Workout.svelte';
  import Programs from './views/Programs.svelte';
  import ProgramDetail from './views/ProgramDetail.svelte';
  import DayEditor from './views/DayEditor.svelte';
  import Progress from './views/Progress.svelte';
  import ExerciseDetail from './views/ExerciseDetail.svelte';
  import Settings from './views/Settings.svelte';

  // Theme + accent
  let systemLight = $state(matchMedia('(prefers-color-scheme: light)').matches);
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => (systemLight = e.matches));

  const theme = $derived(db.settings.theme === 'system' ? (systemLight ? 'light' : 'dark') : db.settings.theme);

  $effect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const accent = ACCENTS.find((a) => a.id === db.settings.accent) || ACCENTS[0];
    root.style.setProperty('--accent', accent.color);
    root.style.setProperty('--on-accent', accent.on || '#FFFFFF');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F5F5F3' : '#0E0E11');
  });

  const showOnboarding = $derived(!db.meta.onboarded && db.programs.length === 0 && db.history.length === 0);
  const tab = $derived(route.parts[0]);
  const a = $derived(route.parts[0]);
  const b = $derived(route.parts[1]);
  const c = $derived(route.parts[2]);

  // Scroll to top on page change
  $effect(() => {
    route.parts.join('/');
    window.scrollTo({ top: 0 });
  });
</script>

<svelte:window onpointerdown={unlockAudio} />

{#if showOnboarding}
  <Onboarding />
{:else}
  <main>
    {#if a === 'workout'}
      <Workout />
    {:else if a === 'programs' && b && c}
      {#key c}<DayEditor programId={b} dayId={c} />{/key}
    {:else if a === 'programs' && b}
      {#key b}<ProgramDetail programId={b} />{/key}
    {:else if a === 'programs'}
      <Programs />
    {:else if a === 'progress' && b === 'exercise' && c}
      {#key c}<ExerciseDetail exerciseId={c} />{/key}
    {:else if a === 'progress'}
      <Progress />
    {:else if a === 'settings'}
      <Settings />
    {:else}
      <Home />
    {/if}
  </main>

  {#if db.active && tab !== 'workout'}
    <MiniBar />
  {/if}
  <TabBar active={tab} />
{/if}

<Toasts />
<ConfirmDialog />
