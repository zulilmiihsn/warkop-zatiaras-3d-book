import { FLAT, IMAGE_FILES, PAGE_CANVAS } from './config.js';
import { clamp, easeOutCubic, resolveSwipe, smoothstep } from './math.js';

const LAST = FLAT.ORDER.length - 1;

function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Transform, opacity and shade for one sheet given the viewer position. Pure, so it is testable. */
export function sheetStyle(position, index) {
  const turn = clamp(position - index, 0, 1);
  if (turn >= 1) return { hidden: true };
  const eased = smoothstep(turn);
  return {
    hidden: false,
    rotation: eased === 0 ? 0 : -eased * FLAT.MAX_ROTATION_DEG,
    opacity: turn > FLAT.FADE_START ? 1 - (turn - FLAT.FADE_START) / (1 - FLAT.FADE_START) : 1,
    shade: eased * FLAT.MAX_SHADE,
  };
}

function requestFullscreen(el) {
  const request = el.requestFullscreen ?? el.webkitRequestFullscreen;
  // iPhone Safari has no element fullscreen; the flat view still fills the viewport.
  return request
    ? Promise.resolve(request.call(el, { navigationUI: 'hide' })).catch(() => {})
    : Promise.resolve();
}

function exitFullscreen() {
  const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
  if (fullscreenElement() && exit) Promise.resolve(exit.call(document)).catch(() => {});
}

function fullscreenElement() {
  return document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
}

function createSheet(imageIdx, index) {
  const el = document.createElement('div');
  el.className = 'fp';
  el.style.zIndex = String(FLAT.ORDER.length - index);
  const img = document.createElement('img');
  img.decoding = 'async';
  img.src = IMAGE_FILES[imageIdx];
  img.alt = `Halaman ${index + 1}`;
  img.draggable = false;
  const fit = FLAT.COVER_FIT[imageIdx];
  if (fit) {
    el.style.background = fit.bg;
    img.style.transform = `translateX(${fit.shiftPct}%)`;
  }
  const shade = document.createElement('i');
  el.append(img, shade);
  return { el, shade };
}

/**
 * Fullscreen flat viewer: one image per page, a page-turn only while swiping.
 * `onToggle(active)` lets the caller pause the 3D render loop.
 */
export function attachFlatViewer({ root, button, onToggle = () => {} }) {
  const sheetBox = root.querySelector('.sheet');
  root.style.setProperty('--page-w', String(PAGE_CANVAS.WIDTH));
  root.style.setProperty('--page-h', String(PAGE_CANVAS.HEIGHT));
  const sheets = FLAT.ORDER.map((imageIdx, i) => createSheet(imageIdx, i));
  sheetBox.append(...sheets.map((s) => s.el));

  let active = false;
  let position = 0;
  let frame = 0;
  let drag = null;

  function render() {
    sheets.forEach(({ el, shade }, i) => {
      const style = sheetStyle(position, i);
      el.hidden = style.hidden;
      if (style.hidden) return;
      el.style.transform = style.rotation === 0 ? '' : `rotateY(${style.rotation}deg)`;
      el.style.opacity = String(style.opacity);
      shade.style.opacity = String(style.shade);
    });
  }

  function animateTo(target) {
    cancelAnimationFrame(frame);
    const from = position;
    const distance = Math.abs(target - from);
    if (prefersReducedMotion() || distance === 0) {
      position = target;
      render();
      return;
    }
    const start = performance.now();
    const duration = Math.max(FLAT.MIN_FLIP_MS, FLAT.FLIP_MS * Math.min(1, distance + 0.2));
    const step = (now) => {
      const t = clamp((now - start) / duration, 0, 1);
      position = from + (target - from) * easeOutCubic(t);
      render();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  const go = (delta) => animateTo(clamp(Math.round(position) + delta, 0, LAST));

  root.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    cancelAnimationFrame(frame);
    root.setPointerCapture(e.pointerId);
    root.classList.add('drag');
    drag = { x: e.clientX, from: position, lastX: e.clientX, lastT: performance.now(), velocity: 0 };
  });

  root.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const width = sheetBox.getBoundingClientRect().width || innerWidth;
    position = clamp(drag.from - (e.clientX - drag.x) / (width * FLAT.DRAG_SHARE), 0, LAST);
    const now = performance.now();
    drag.velocity = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
    drag.lastX = e.clientX;
    drag.lastT = now;
    render();
  });

  function release() {
    if (!drag) return;
    root.classList.remove('drag');
    const start = Math.round(drag.from);
    const target = resolveSwipe({
      start,
      moved: position - start,
      velocity: drag.velocity,
      minDistance: FLAT.COMMIT_DISTANCE,
      minVelocity: FLAT.COMMIT_VELOCITY,
      max: LAST,
    });
    drag = null;
    animateTo(target);
  }
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);

  function setActive(next) {
    if (next === active) return;
    active = next;
    document.body.classList.toggle('flat-on', active);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? 'Keluar layar penuh' : 'Layar penuh');
    if (active) {
      cancelAnimationFrame(frame);
      position = 0;
      render();
      requestFullscreen(document.documentElement);
    } else {
      cancelAnimationFrame(frame);
      drag = null;
      root.classList.remove('drag');
      exitFullscreen();
    }
    onToggle(active);
  }

  const keyActions = { ArrowRight: () => go(1), ArrowLeft: () => go(-1), Escape: () => setActive(false) };
  addEventListener('keydown', (e) => {
    if (active) keyActions[e.key]?.();
  });

  const onFullscreenChange = () => {
    if (!fullscreenElement()) setActive(false);
  };
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);

  button.addEventListener('click', () => setActive(!active));

  return { isActive: () => active };
}
