import { PERF } from './config.js';

/** Adaptive quality. Step 0 is full visual quality; degrade only on sustained lag. */

export function pickStep(avgFps, current) {
  if (avgFps < PERF.LOW_FPS && current < PERF.STEPS.length - 1) return current + 1;
  if (avgFps >= PERF.HIGH_FPS && current > 0) return current - 1;
  return current;
}

function applyQuality(renderer, keyLight, stepIdx) {
  const step = PERF.STEPS[stepIdx];
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, step.PIXEL_CAP));
  const size = keyLight.shadow.mapSize;
  if (size.x === step.SHADOW) return;
  size.set(step.SHADOW, step.SHADOW);
  // Drop the old map so three.js reallocates it at the new size on the next render.
  keyLight.shadow.map?.dispose();
  keyLight.shadow.map = null;
}

export function createPerfMonitor() {
  return { frames: 0, start: performance.now(), step: 0, lastChange: 0 };
}

/** Restart the FPS window, e.g. after the render loop was paused. */
export function resetPerf(monitor, now) {
  monitor.frames = 0;
  monitor.start = now;
}

export function updatePerf(monitor, renderer, keyLight, now) {
  monitor.frames += 1;
  const elapsed = now - monitor.start;
  if (elapsed < PERF.WINDOW_MS) return;
  const next = pickStep((monitor.frames * 1000) / elapsed, monitor.step);
  if (next !== monitor.step && now - monitor.lastChange >= PERF.COOLDOWN_MS) {
    applyQuality(renderer, keyLight, next);
    monitor.step = next;
    monitor.lastChange = now;
  }
  resetPerf(monitor, now);
}
