import { BOOK, ZOOM, GESTURE, CAMERA } from './config.js';
import { clamp, resolveSwipe } from './math.js';

export function createState() {
  return {
    page: 0,
    target: 0,
    velocity: 0,
    zoom: 1,
    zoomTarget: 1,
    panX: 0,
    panZ: 0,
    panTargetX: 0,
    panTargetZ: 0,
    yaw: 0,
    pitch: 0,
    yawTarget: 0,
    pitchTarget: 0,
    camDist: CAMERA.INITIAL_DISTANCE,
    dragging: false,
  };
}

export function resetView(state) {
  state.zoomTarget = 1;
  state.panTargetX = 0;
  state.panTargetZ = 0;
}

export function goPage(state, delta) {
  const current = Math.round(state.target);
  const next = clamp(current + delta, 0, BOOK.LEAF_COUNT);
  // Every spread change reframes so covers and pages fit; old zoom is not carried over.
  if (next !== current) resetView(state);
  state.target = next;
}

export function setZoom(state, value) {
  state.zoomTarget = clamp(value, ZOOM.MIN, ZOOM.MAX);
}

/** Keep the zoomed view over the book. Pan room grows with zoom. */
export function clampPan(state) {
  const limit = Math.max(0, state.zoomTarget - 1) * BOOK.PAGE_WIDTH * GESTURE.PAN_LIMIT_PER_ZOOM;
  state.panTargetX = clamp(state.panTargetX, -limit, limit);
  state.panTargetZ = clamp(state.panTargetZ, -limit, limit);
}

export function zoomBy(state, factor) {
  setZoom(state, state.zoomTarget * factor);
  clampPan(state);
}

function isViewMoved(state) {
  return (
    Math.abs(state.zoomTarget - 1) > ZOOM.RESET_EPSILON || state.panTargetX !== 0 || state.panTargetZ !== 0
  );
}

function midpoint(points) {
  const [a, b] = points.values();
  return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** Pointer, wheel, keyboard and toolbar input for the 3D book. */
export function attachControls({ stageEl, state, ui, isEnabled = () => true }) {
  const points = new Map();
  let mode = null;
  let lastTap = 0;
  const drag = { startX: 0, startY: 0, startPage: 0, lastX: 0, lastT: 0, velocityX: 0, moved: false };
  const pan = { x: 0, z: 0 };
  const pinch = { d: 1, zoom: 1, mid: null };

  // World units per screen pixel at the current camera distance.
  const worldPerPixel = () => (2 * state.camDist * CAMERA.FIT_CONSTANT) / innerHeight;

  function panFrom(dx, dy) {
    const u = worldPerPixel();
    state.panTargetX = pan.x - dx * u;
    state.panTargetZ = pan.z - dy * u * GESTURE.PAN_DEPTH_GAIN;
    clampPan(state);
  }

  function beginDrag(x, y, moved) {
    mode = 'drag';
    drag.startX = drag.lastX = x;
    drag.startY = y;
    drag.startPage = Math.round(state.target);
    drag.moved = moved;
    drag.lastT = performance.now();
    drag.velocityX = 0;
    pan.x = state.panTargetX;
    pan.z = state.panTargetZ;
  }

  function beginPinch() {
    const m = midpoint(points);
    mode = 'pinch';
    pinch.d = m.d;
    pinch.zoom = state.zoomTarget;
    pinch.mid = m;
    pan.x = state.panTargetX;
    pan.z = state.panTargetZ;
    state.dragging = false;
  }

  function settleDrag() {
    state.target = resolveSwipe({
      start: drag.startPage,
      moved: state.target - drag.startPage,
      velocity: drag.velocityX,
      minDistance: GESTURE.COMMIT_DISTANCE,
      minVelocity: GESTURE.COMMIT_VELOCITY,
      max: BOOK.LEAF_COUNT,
    });
    if (state.target !== drag.startPage) resetView(state);
    state.dragging = false;
  }

  function handleTap(e, pointerType) {
    if (pointerType === 'mouse') {
      goPage(state, e.clientX > innerWidth / 2 ? 1 : -1);
      return;
    }
    const now = performance.now();
    // Double tap never zooms on its own; it only returns home after a zoom or pan.
    if (now - lastTap < GESTURE.DOUBLE_TAP_MS && isViewMoved(state)) resetView(state);
    lastTap = now;
  }

  stageEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stageEl.setPointerCapture(e.pointerId);
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    if (points.size === 2) beginPinch();
    else if (points.size === 1) {
      beginDrag(e.clientX, e.clientY, false);
      stageEl.classList.add('drag');
    }
  });

  stageEl.addEventListener('pointermove', (e) => {
    const p = points.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') {
        state.yawTarget = (e.clientX / innerWidth - 0.5) * GESTURE.PARALLAX_YAW;
        state.pitchTarget = -(e.clientY / innerHeight - 0.5) * GESTURE.PARALLAX_PITCH;
      }
      return;
    }
    p.x = e.clientX;
    p.y = e.clientY;

    if (mode === 'pinch' && points.size >= 2) {
      const m = midpoint(points);
      setZoom(state, pinch.zoom * (m.d / pinch.d));
      panFrom(m.x - pinch.mid.x, m.y - pinch.mid.y);
      return;
    }
    if (mode !== 'drag') return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > GESTURE.TAP_SLOP_PX || Math.abs(dy) > GESTURE.TAP_SLOP_PX) drag.moved = true;
    if (state.zoomTarget > GESTURE.PAN_ZOOM_THRESHOLD) {
      panFrom(dx, dy);
      return;
    }
    const now = performance.now();
    drag.velocityX = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
    drag.lastX = e.clientX;
    drag.lastT = now;
    state.dragging = true;
    state.target = clamp(drag.startPage - dx / (innerWidth * GESTURE.PAGE_DRAG_SHARE), 0, BOOK.LEAF_COUNT);
  });

  function endPointer(e) {
    const p = points.get(e.pointerId);
    if (!p) return;
    points.delete(e.pointerId);

    if (mode === 'pinch') {
      if (points.size === 1) {
        // One finger left after a pinch: continue as a pan/drag from where it is.
        const [rest] = points.values();
        beginDrag(rest.x, rest.y, true);
      } else if (points.size === 0) {
        mode = null;
      }
      return;
    }
    if (mode !== 'drag' || points.size !== 0) return;

    stageEl.classList.remove('drag');
    if (state.dragging) settleDrag();
    else if (!drag.moved) handleTap(e, p.type);
    mode = null;
  }

  stageEl.addEventListener('pointerup', endPointer);
  stageEl.addEventListener('pointercancel', endPointer);
  stageEl.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomBy(state, Math.exp(-e.deltaY * (e.ctrlKey ? GESTURE.WHEEL_PINCH_GAIN : GESTURE.WHEEL_GAIN)));
    },
    { passive: false },
  );
  stageEl.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    state.yawTarget = 0;
    state.pitchTarget = 0;
  });

  ui.prev.addEventListener('click', () => goPage(state, -1));
  ui.next.addEventListener('click', () => goPage(state, 1));
  ui.zoomIn.addEventListener('click', () => zoomBy(state, ZOOM.STEP));
  ui.zoomOut.addEventListener('click', () => zoomBy(state, 1 / ZOOM.STEP));
  ui.reset.addEventListener('click', () => resetView(state));

  const keyActions = {
    ArrowRight: () => goPage(state, 1),
    ArrowLeft: () => goPage(state, -1),
    '+': () => zoomBy(state, ZOOM.KEY_STEP),
    '=': () => zoomBy(state, ZOOM.KEY_STEP),
    '-': () => zoomBy(state, 1 / ZOOM.KEY_STEP),
    0: () => resetView(state),
  };
  addEventListener('keydown', (e) => {
    if (!isEnabled()) return;
    keyActions[e.key]?.();
  });
}
