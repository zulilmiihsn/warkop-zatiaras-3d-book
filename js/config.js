/* Central tuning. Every tunable number lives here; modules only read it. */

export const BOOK = {
  LEAF_COUNT: 4,
  PAGE_WIDTH: 2.83,
  PAGE_HEIGHT: 4,
  SEGMENTS: 40,
  STACK_GAP: 0.014,
  COVER_EXTRA_W: 0.03,
  COVER_EXTRA_H: 0.05,
  PAGE_STIFFNESS: 1,
};

/** Every page texture shares one canvas size, matching the source artwork ratio. */
export const PAGE_CANVAS = { WIDTH: 1536, HEIGHT: 2200 };

export const COLORS = { CREAM: '#fdeed7' };

export const IMAGE_FILES = [
  'assets/img-0.jpg',
  'assets/img-1.jpg',
  'assets/img-2.jpg',
  'assets/img-3.jpg',
  'assets/img-4.jpg',
  'assets/img-5.jpg',
  'assets/img-6.jpg',
  'assets/img-7.jpg',
];

export const IMAGE_INDEX = {
  INNER_0: 0,
  PHOTO_1: 1,
  PHOTO_2: 2,
  PHOTO_3: 3,
  PHOTO_4: 4,
  COVER_FRONT: 5,
  COVER_BACK: 6,
  INNER_LAST: 7,
};

export const PHYSICS = {
  SPRING: 70,
  DAMPING: 13,
  MAX_DT: 0.033,
  SMOOTH_ZOOM: 0.18,
  SMOOTH_PAN: 0.25,
  SMOOTH_ANGLE: 0.06,
  /** Curl strength follows page velocity: base + gain * clamp(v / VELOCITY_SCALE). */
  CURL_BASE: 0.5,
  CURL_GAIN: 0.7,
  CURL_VELOCITY_SCALE: 3,
};

export const CAMERA = {
  FOV: 35,
  NEAR: 0.1,
  FAR: 200,
  PITCH_BASE: 1.25,
  FIT_CONSTANT: 0.3153,
  FIT_SPAN: 7,
  /** Closed book needs this share of FIT_SPAN; opening adds the rest. */
  CLOSED_SPAN: 0.52,
  INITIAL_DISTANCE: 8,
};

export const ZOOM = { MIN: 1, MAX: 3.2, STEP: 1.25, KEY_STEP: 1.2, RESET_EPSILON: 0.05 };

export const GESTURE = {
  TAP_SLOP_PX: 5,
  DOUBLE_TAP_MS: 320,
  /** Above this zoom a one-finger drag pans instead of turning pages. */
  PAN_ZOOM_THRESHOLD: 1.15,
  /** Horizontal drag across this share of the viewport equals one page. */
  PAGE_DRAG_SHARE: 0.3,
  COMMIT_DISTANCE: 0.25,
  COMMIT_VELOCITY: 0.45,
  /** Screen y maps to world z with extra gain because the camera looks down at an angle. */
  PAN_DEPTH_GAIN: 1.5,
  PAN_LIMIT_PER_ZOOM: 1.6,
  WHEEL_GAIN: 0.0015,
  WHEEL_PINCH_GAIN: 0.01,
  PARALLAX_YAW: 0.16,
  PARALLAX_PITCH: 0.1,
};

export const LIGHTS = { HEMI: 0.6, KEY: 0.55 };

// Subtle emboss from ink. Kept small so it reads premium, not plastic.
export const EMBOSS = { COVER: 0.03, PAGE: 0.008 };

export const PERF = {
  LOW_FPS: 50,
  HIGH_FPS: 58,
  WINDOW_MS: 1500,
  COOLDOWN_MS: 2500,
  // Index 0 = full quality. The floor stays sharp from a distance.
  STEPS: [
    { PIXEL_CAP: 2, SHADOW: 2048 },
    { PIXEL_CAP: 1.75, SHADOW: 2048 },
    { PIXEL_CAP: 1.5, SHADOW: 1024 },
    { PIXEL_CAP: 1.25, SHADOW: 1024 },
    { PIXEL_CAP: 1.25, SHADOW: 512 },
  ],
};

export const FLAT = {
  /** Page order in flat fullscreen (omits the inner logo filler page before the back cover). */
  ORDER: [
    IMAGE_INDEX.COVER_FRONT,
    IMAGE_INDEX.INNER_0,
    IMAGE_INDEX.PHOTO_1,
    IMAGE_INDEX.PHOTO_2,
    IMAGE_INDEX.PHOTO_3,
    IMAGE_INDEX.PHOTO_4,
    IMAGE_INDEX.COVER_BACK,
  ],
  /** Cover art is offset for the 3D spine; re-center it in flat fullscreen with matching edge gradient. */
  COVER_FIT: {
    [IMAGE_INDEX.COVER_FRONT]: {
      shiftPct: -4.59,
      bg: 'linear-gradient(#be3731, #b4302b 25%, #ac2d27 50%, #a72a24 75%, #9e241f)',
    },
    [IMAGE_INDEX.COVER_BACK]: {
      shiftPct: 4.52,
      bg: 'linear-gradient(#ae312b, #a92e29 25%, #a32924 50%, #9b2420 75%, #951f1d)',
    },
  },
  /** Peak rotation of a turning sheet, past 90deg so it visibly lands. */
  MAX_ROTATION_DEG: 105,
  FLIP_MS: 380,
  MIN_FLIP_MS: 120,
  /** Dragging this share of the page width turns one page. */
  DRAG_SHARE: 0.85,
  COMMIT_DISTANCE: 0.25,
  COMMIT_VELOCITY: 0.4,
  /** Turning sheet starts fading after this progress so the next page shows through. */
  FADE_START: 0.7,
  MAX_SHADE: 0.55,
};

export const UI = { SWIPE_HINT_MS: 2100, BRIGHTNESS_IDLE_MS: 1500 };
