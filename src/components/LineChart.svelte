<script>
  // Lightweight SVG line chart. No chart library needed.
  let { points = [], height = 160, format = (v) => v, spark = false } = $props();

  const W = 320;
  const pad = $derived(spark ? { t: 4, r: 4, b: 4, l: 4 } : { t: 16, r: 12, b: 22, l: 12 });

  const geom = $derived.by(() => {
    if (!points.length) return null;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    let minY = Math.min(...ys), maxY = Math.max(...ys);
    if (minY === maxY) { minY -= 1; maxY += 1; }
    const span = maxY - minY;
    minY -= span * 0.1; maxY += span * 0.1;
    const sx = (x) => pad.l + (maxX === minX ? (W - pad.l - pad.r) / 2 : ((x - minX) / (maxX - minX)) * (W - pad.l - pad.r));
    const sy = (y) => pad.t + (1 - (y - minY) / (maxY - minY)) * (height - pad.t - pad.b);
    const pts = points.map((p) => [sx(p.x), sy(p.y)]);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const area = `${line} L${pts.at(-1)[0].toFixed(1)},${height - pad.b} L${pts[0][0].toFixed(1)},${height - pad.b} Z`;
    const maxIdx = ys.indexOf(Math.max(...ys));
    return { pts, line, area, maxIdx, first: points[0], last: points.at(-1) };
  });

  const gid = 'g' + Math.random().toString(36).slice(2, 8);
</script>

{#if geom}
  <svg viewBox="0 0 {W} {height}" width="100%" {height} preserveAspectRatio="none" role="img" aria-label="Progress chart">
    <defs>
      <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="var(--accent)" stop-opacity=".35" />
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path d={geom.area} fill="url(#{gid})" />
    <path d={geom.line} fill="none" stroke="var(--accent)" stroke-width={spark ? 2 : 2.5} stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
    {#if !spark}
      {#each geom.pts as p, i}
        <circle cx={p[0]} cy={p[1]} r={i === geom.maxIdx ? 4.5 : 2.5} fill={i === geom.maxIdx ? 'var(--accent)' : 'var(--surface)'} stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" />
      {/each}
    {/if}
  </svg>
  {#if !spark}
    <div class="labels small faint num">
      <span>{geom.first.label}</span>
      <span>Best: <strong class="accent">{format(points[geom.maxIdx].y)}</strong></span>
      <span>{geom.last.label}</span>
    </div>
  {/if}
{/if}

<style>
  svg { display: block; overflow: visible; }
  .labels { display: flex; justify-content: space-between; margin-top: 4px; }
</style>
