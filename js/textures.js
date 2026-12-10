import { PAGE_CANVAS, COLORS, IMAGE_INDEX } from './config.js';

const { WIDTH: W, HEIGHT: H } = PAGE_CANVAS;

// Cover finish. Numbers are part of the approved look; change only with a visual check.
const COVER_TOOTH = { DARK_SPECKS: 6000, DARK_ALPHA: 0.05, LIGHT_SPECKS: 3000, LIGHT_ALPHA: 0.04 };
const COVER_VIGNETTE = { CENTER_Y: 0.4, INNER_R: 250, OUTER_R: 950 };
const COVER_HINGE = { INSET: 95, HALF_WIDTH: 14 };
const SPINE_SHADE_SHARE = 0.19;

/** Canvas painter -> THREE.CanvasTexture with mipmaps and max anisotropy so it stays sharp far away. */
export function toTexture(renderer, paint, mirrored) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  if (mirrored) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = -1;
    texture.offset.x = 1;
  }
  return texture;
}

/** 1x1 cream texture shown until real pages are painted. Shared, so it costs one upload. */
export function createPlaceholderTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = COLORS.CREAM;
  ctx.fillRect(0, 0, 1, 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  return texture;
}

/** Dark gradient along the binding. `side` is the edge the spine sits on: 'l' or 'r'. */
function paintSpineShade(ctx, side) {
  const fromX = side === 'l' ? 0 : W;
  const toX = side === 'l' ? W * SPINE_SHADE_SHARE : W * (1 - SPINE_SHADE_SHARE);
  const grad = ctx.createLinearGradient(fromX, 0, toX, 0);
  grad.addColorStop(0, 'rgba(0,0,0,.3)');
  grad.addColorStop(0.3, 'rgba(0,0,0,.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function paintSpecks(ctx, count, rgb, maxAlpha) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${rgb},${Math.random() * maxAlpha})`;
    ctx.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1);
  }
}

/** Fine tooth so the printed cover does not look like plastic. */
function paintCoverTooth(ctx) {
  paintSpecks(ctx, COVER_TOOTH.DARK_SPECKS, '0,0,0', COVER_TOOTH.DARK_ALPHA);
  paintSpecks(ctx, COVER_TOOTH.LIGHT_SPECKS, '255,255,255', COVER_TOOTH.LIGHT_ALPHA);
}

function paintVignette(ctx) {
  const { CENTER_Y, INNER_R, OUTER_R } = COVER_VIGNETTE;
  const vignette = ctx.createRadialGradient(W / 2, H * CENTER_Y, INNER_R, W / 2, H / 2, OUTER_R);
  vignette.addColorStop(0, 'rgba(255,255,255,.07)');
  vignette.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

/** Pressed hinge groove of a hardcover, next to the spine. */
function paintHinge(ctx, side) {
  const { INSET, HALF_WIDTH } = COVER_HINGE;
  const x = side === 'l' ? INSET : W - INSET;
  const edge = ctx.createLinearGradient(x - HALF_WIDTH, 0, x + HALF_WIDTH, 0);
  edge.addColorStop(0, 'rgba(0,0,0,.45)');
  edge.addColorStop(0.5, 'rgba(255,255,255,.14)');
  edge.addColorStop(1, 'rgba(0,0,0,.3)');
  ctx.fillStyle = edge;
  ctx.fillRect(x - HALF_WIDTH, 0, HALF_WIDTH * 2, H);
}

/** Cover stretched edge to edge, then tooth, vignette and hinge on top. */
export function coverPainter(images, isBack) {
  return (ctx) => {
    ctx.drawImage(images[isBack ? IMAGE_INDEX.COVER_BACK : IMAGE_INDEX.COVER_FRONT], 0, 0, W, H);
    paintCoverTooth(ctx);
    paintVignette(ctx);
    paintHinge(ctx, isBack ? 'r' : 'l');
  };
}

/**
 * Inner page fitted with `contain` on a cream sheet.
 * `align` 'top' pins the art to the top edge, 'center' centers it vertically.
 */
export function pagePainter(images, imageIdx, side, align = 'center') {
  return (ctx) => {
    ctx.fillStyle = COLORS.CREAM;
    ctx.fillRect(0, 0, W, H);
    const img = images[imageIdx];
    const scale = Math.min(W / img.width, H / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const y = align === 'top' ? 0 : (H - h) / 2;
    ctx.drawImage(img, (W - w) / 2, y, w, h);
    paintSpineShade(ctx, side);
  };
}

/** Load every image, decoded off the main thread before it is drawn. */
export function loadImages(files) {
  return Promise.all(
    files.map(async (src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      try {
        await img.decode();
      } catch {
        throw new Error('Failed to load ' + src);
      }
      return img;
    }),
  );
}
