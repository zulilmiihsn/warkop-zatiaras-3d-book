/** Small pure helpers shared by every module. */

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Hermite ease 0..1 with zero slope at both ends. */
export function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

/**
 * Decide which whole page a released drag settles on.
 * `moved` is signed progress in pages, `velocity` is signed px/ms in screen space
 * where a negative velocity means the finger moved toward the next page.
 */
export function resolveSwipe({ start, moved, velocity, minDistance, minVelocity, max }) {
  let target = start;
  if (Math.abs(moved) > minDistance) target = start + Math.sign(moved);
  else if (Math.abs(velocity) > minVelocity) target = start - Math.sign(velocity);
  return clamp(Math.round(target), 0, max);
}
