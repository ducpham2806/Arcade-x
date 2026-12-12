import { Engine } from '../../src/games/snake-legend/src/core';
import { Renderer } from '../../src/games/snake-legend/src/render';
import { STORY_LEVELS } from '../../src/games/snake-legend/src/story-data';

const canvas = document.querySelector('canvas')!;
const button = document.querySelector('button')!;
const status = document.querySelector('[role=status]')!;
const output = document.querySelector('pre')!;
const scenes = ['Màn 1-1', 'Boss 1-10', 'Dash 1-1'] as const;
const nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
const round = (n: number) => Math.round(n * 100) / 100;
function percentile(values: number[], fraction: number) {
  const sorted = [...values].sort((a, b) => a - b);
  return round(sorted[Math.ceil(sorted.length * fraction) - 1]);
}

async function sample(renderer: Renderer, scene: typeof scenes[number], signal: AbortSignal) {
  const engine = new Engine(STORY_LEVELS[scene === 'Boss 1-10' ? 9 : 0]);
  const boss = engine.encounters;
  renderer.zoom = boss ? .5 : .8;
  if (boss) {
    // Keep the whole rig visible on a short landscape canvas.
    const dx = boss.boss.center.x - engine.pos.x;
    const dy = boss.boss.center.y + 4.5 - engine.pos.y;
    for (const point of new Set([engine.pos, ...engine.previous, ...engine.body])) {
      point.x += dx;
      point.y += dy;
    }
    boss.shot = { from: { ...boss.boss.center }, to: { x: 33, y: 44 } };
  }
  function draw(tick: number) {
    engine.tick = tick;
    engine.dashing = scene === 'Dash 1-1' && tick % 30 < 20;
    if (boss) {
      boss.state = tick % 60 < 30 ? 'telegraph' : 'attack';
      boss.timer = 30 - tick % 30;
    }
    renderer.draw(engine, 1);
  }
  draw(0);
  await Promise.all(Object.values(renderer.images).map(image => image.decode()));
  const start = await nextFrame();
  const intervals: number[] = [], costs: number[] = [];
  let previous = 0;
  let elapsed = 0;
  // Warm up for one second. Each interval ends on the frame after its measured draw.
  while (elapsed < 4000) {
    const now = await nextFrame();
    signal.throwIfAborted();
    if (previous) {
      intervals.push(now - previous);
      elapsed += now - previous;
      if (elapsed >= 4000) break;
    }
    const before = performance.now();
    draw(Math.floor((now - start) * .06));
    if (now - start >= 1000) {
      costs.push(performance.now() - before);
      previous = now;
    }
  }
  return {
    scene, frames: intervals.length, elapsedMs: round(elapsed),
    callbacksPerSecond: round(intervals.length * 1000 / elapsed),
    intervalMedianMs: percentile(intervals, .5), intervalP95Ms: percentile(intervals, .95),
    drawCallP95Ms: percentile(costs, .95),
    gapsOver50Ms: intervals.filter(ms => ms > 50).length,
  };
}

button.onclick = async () => {
  button.disabled = true;
  output.textContent = '';
  const run = new AbortController();
  const cancel = () => run.abort();
  const renderer = new Renderer(canvas);
  renderer.masterArt = true;
  try {
    document.addEventListener('visibilitychange', cancel, { signal: run.signal });
    window.addEventListener('resize', cancel, { signal: run.signal });
    const results = [];
    for (const scene of scenes) {
      status.textContent = 'Đang đo · ' + scene;
      results.push(await sample(renderer, scene, run.signal));
    }
    output.textContent = JSON.stringify({
      browser: navigator.userAgent, viewport: [innerWidth, innerHeight],
      canvasPixels: [canvas.width, canvas.height], dpr: renderer.dpr,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, results,
    }, null, 2);
    status.textContent = 'Đã đo đủ ba cảnh.';
  } catch (error) {
    status.textContent = run.signal.aborted
      ? 'Trang bị ẩn hoặc đổi kích thước. Hãy đo lại.'
      : 'Không đo được. ' + String(error);
  } finally {
    run.abort();
    renderer.destroy();
    button.disabled = false;
  }
};
