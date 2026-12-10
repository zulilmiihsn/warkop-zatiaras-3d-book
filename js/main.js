import { BOOK, CAMERA, IMAGE_FILES, LIGHTS, PHYSICS, UI } from './config.js';
import { clamp, smoothstep } from './math.js';
import { loadImages } from './textures.js';
import { createStage, fitStage } from './scene.js';
import { createBook, bendLeaf, paintBook } from './book.js';
import { createState, attachControls } from './controls.js';
import { createPerfMonitor, resetPerf, updatePerf } from './perf.js';
import { attachFlatViewer } from './flat.js';

const stageEl = document.getElementById('stage');
const brightnessEl = document.getElementById('br');
const brightBox = document.getElementById('bright');

/** Brief swipe cue on touch devices when the book opens. */
function showSwipeHint() {
  const swipeEl = document.getElementById('swipe');
  if (!swipeEl) return;
  const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (!isTouch) {
    swipeEl.remove();
    return;
  }
  swipeEl.classList.add('show');
  setTimeout(() => swipeEl.remove(), UI.SWIPE_HINT_MS);
}

/** Brightness control wakes on touch/focus and dims back to idle shortly after. */
function attachBrightness(hemi, key) {
  brightnessEl.addEventListener('input', () => {
    const scale = Number(brightnessEl.value);
    hemi.intensity = LIGHTS.HEMI * scale;
    key.intensity = LIGHTS.KEY * scale;
  });

  let idleTimer = 0;
  function wake() {
    brightBox.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => brightBox.classList.add('idle'), UI.BRIGHTNESS_IDLE_MS);
  }
  for (const event of ['pointerdown', 'pointerenter', 'input', 'focusin', 'touchstart']) {
    brightBox.addEventListener(event, wake, { passive: true });
  }
  brightBox.classList.add('idle');
}

const state = createState();
const { renderer, scene, camera, hemi, key, bookGroup } = createStage(stageEl);
fitStage(renderer, camera);
addEventListener('resize', () => fitStage(renderer, camera));
attachBrightness(hemi, key);

const book = createBook(bookGroup);
const perf = createPerfMonitor();
let lastFrame = performance.now();
let rafId = 0;

function updateLeaves() {
  const lastIndex = BOOK.LEAF_COUNT - 1;
  const curlVelocity = clamp(state.velocity / PHYSICS.CURL_VELOCITY_SCALE, -1, 1);

  for (const leaf of book.leaves) {
    const progress = clamp(state.page - leaf.index, 0, 1);
    if ((progress > 0 && progress < 1) || progress !== leaf.progress) {
      leaf.progress = progress;
      const eased = smoothstep(progress);
      const fromBack = lastIndex - leaf.index;
      leaf.pivot.position.z = fromBack * BOOK.STACK_GAP + (leaf.index - fromBack) * BOOK.STACK_GAP * eased;
      const curl =
        leaf.stiffness *
        Math.sin(Math.PI * progress) *
        (PHYSICS.CURL_BASE + PHYSICS.CURL_GAIN * curlVelocity);
      bendLeaf(leaf, progress, curl);
    }
  }
}

function updateCamera() {
  const shift =
    state.page <= 1
      ? -0.5 * (1 - state.page)
      : state.page >= BOOK.LEAF_COUNT - 1
        ? 0.5 * (state.page - (BOOK.LEAF_COUNT - 1))
        : 0;
  bookGroup.position.x = shift * BOOK.PAGE_WIDTH;

  state.zoom += (state.zoomTarget - state.zoom) * PHYSICS.SMOOTH_ZOOM;
  state.panX += (state.panTargetX - state.panX) * PHYSICS.SMOOTH_PAN;
  state.panZ += (state.panTargetZ - state.panZ) * PHYSICS.SMOOTH_PAN;
  state.yaw += (state.yawTarget - state.yaw) * PHYSICS.SMOOTH_ANGLE;
  state.pitch += (state.pitchTarget - state.pitch) * PHYSICS.SMOOTH_ANGLE;

  const openness = clamp(Math.min(state.page, BOOK.LEAF_COUNT - state.page), 0, 1);
  const aspect = innerWidth / innerHeight;
  const tilt = CAMERA.PITCH_BASE + state.pitch;
  const span = CAMERA.FIT_SPAN * (CAMERA.CLOSED_SPAN + (1 - CAMERA.CLOSED_SPAN) * openness);
  state.camDist =
    Math.max(
      span / (2 * CAMERA.FIT_CONSTANT * aspect),
      (BOOK.PAGE_HEIGHT * Math.sin(tilt) + 1) / (2 * CAMERA.FIT_CONSTANT),
    ) / state.zoom;

  camera.position.set(
    state.panX + state.camDist * Math.sin(state.yaw) * Math.cos(tilt),
    state.camDist * Math.sin(tilt),
    state.panZ + state.camDist * Math.cos(state.yaw) * Math.cos(tilt),
  );
  camera.lookAt(state.panX, 0, state.panZ);
}

function tick(now) {
  updatePerf(perf, renderer, key, now);
  const dt = Math.min(PHYSICS.MAX_DT, (now - lastFrame) / 1000);
  lastFrame = now;

  state.velocity += ((state.target - state.page) * PHYSICS.SPRING - state.velocity * PHYSICS.DAMPING) * dt;
  state.page += state.velocity * dt;
  if (state.page < 0 || state.page > BOOK.LEAF_COUNT) {
    state.page = clamp(state.page, 0, BOOK.LEAF_COUNT);
    state.velocity = 0;
  }

  updateLeaves();
  updateCamera();
  renderer.render(scene, camera);
  rafId = requestAnimationFrame(tick);
}

function syncLoop() {
  const shouldRun = !flat.isActive() && !document.hidden;
  if (shouldRun && !rafId) {
    fitStage(renderer, camera);
    lastFrame = performance.now();
    resetPerf(perf, lastFrame);
    rafId = requestAnimationFrame(tick);
  } else if (!shouldRun && rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

const flat = attachFlatViewer({
  root: document.getElementById('flat'),
  button: document.getElementById('fs'),
  onToggle: syncLoop,
});

attachControls({
  stageEl,
  state,
  isEnabled: () => !flat.isActive(),
  ui: {
    prev: document.getElementById('prev'),
    next: document.getElementById('next'),
    zoomIn: document.getElementById('zi'),
    zoomOut: document.getElementById('zo'),
    reset: document.getElementById('rs'),
  },
});

document.addEventListener('visibilitychange', syncLoop);
syncLoop();
showSwipeHint();

loadImages(IMAGE_FILES)
  .then((images) => {
    paintBook(renderer, book, images);
    if (!rafId) renderer.render(scene, camera);
  })
  .catch((err) => {
    console.error(err);
    document.title = 'Gagal memuat gambar';
  });
