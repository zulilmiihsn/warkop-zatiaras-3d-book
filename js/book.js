import { BOOK, EMBOSS, IMAGE_INDEX } from './config.js';
import { toTexture, coverPainter, pagePainter, createPlaceholderTexture } from './textures.js';

/** [front, back] painter per leaf. Back faces are seen mirrored, hence the flag in `paintLeaf`. */
function buildSpreads(images) {
  return [
    [coverPainter(images, false), pagePainter(images, IMAGE_INDEX.INNER_0, 'r')],
    [
      pagePainter(images, IMAGE_INDEX.PHOTO_1, 'l', 'top'),
      pagePainter(images, IMAGE_INDEX.PHOTO_2, 'r', 'top'),
    ],
    [
      pagePainter(images, IMAGE_INDEX.PHOTO_3, 'l', 'top'),
      pagePainter(images, IMAGE_INDEX.PHOTO_4, 'r', 'top'),
    ],
    [pagePainter(images, IMAGE_INDEX.INNER_LAST, 'l'), coverPainter(images, true)],
  ];
}

// Laminated cover gets a clearcoat sheen; inner paper stays matte.
const COVER_FINISH = { roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.25, bumpScale: EMBOSS.COVER };
const PAPER_FINISH = { roughness: 0.9, bumpScale: EMBOSS.PAGE };

function paperMaterial(texture, isCover, side) {
  const common = { map: texture, bumpMap: texture, metalness: 0, side };
  return isCover
    ? new THREE.MeshPhysicalMaterial({ ...common, ...COVER_FINISH })
    : new THREE.MeshStandardMaterial({ ...common, ...PAPER_FINISH });
}

function createLeaf(index, isCover, placeholder) {
  // Hardcover overhang: the cover is slightly larger so inner pages hide inside it.
  const width = isCover ? BOOK.PAGE_WIDTH + BOOK.COVER_EXTRA_W : BOOK.PAGE_WIDTH;
  const height = isCover ? BOOK.PAGE_HEIGHT + BOOK.COVER_EXTRA_H : BOOK.PAGE_HEIGHT;
  const geo = new THREE.PlaneGeometry(width, height, BOOK.SEGMENTS, 1);
  geo.translate(width / 2, 0, 0);

  const front = new THREE.Mesh(geo, paperMaterial(placeholder, isCover, THREE.FrontSide));
  const back = new THREE.Mesh(geo, paperMaterial(placeholder, isCover, THREE.BackSide));
  front.material.shadowSide = THREE.DoubleSide;
  // Both faces cast and receive so folds read between pages. Curling moves vertices, so skip culling.
  for (const mesh of [front, back]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  }

  const pivot = new THREE.Group();
  pivot.add(front, back);
  // Same stiffness everywhere so cover and inner edges blend instead of snapping.
  return { pivot, front, back, geo, index, progress: -1, width, height, stiffness: BOOK.PAGE_STIFFNESS };
}

/** Build the leaves immediately with a shared cream placeholder; real art arrives via `paintBook`. */
export function createBook(bookGroup) {
  const placeholder = createPlaceholderTexture();
  const leaves = Array.from({ length: BOOK.LEAF_COUNT }, (_, i) =>
    createLeaf(i, i === 0 || i === BOOK.LEAF_COUNT - 1, placeholder),
  );
  leaves.forEach((leaf) => bookGroup.add(leaf.pivot));
  return { leaves, placeholder };
}

function setTexture(mesh, texture) {
  mesh.material.map = texture;
  mesh.material.bumpMap = texture;
  mesh.material.needsUpdate = true;
}

/** Swap placeholders for painted pages without rebuilding geometry. */
export function paintBook(renderer, { leaves, placeholder }, images) {
  const spreads = buildSpreads(images);
  leaves.forEach((leaf, i) => {
    const [frontPainter, backPainter] = spreads[i];
    setTexture(leaf.front, toTexture(renderer, frontPainter, false));
    // The back face must be mirrored or its text reads backwards.
    setTexture(leaf.back, toTexture(renderer, backPainter, true));
  });
  placeholder.dispose();
}

/** Curl a leaf along its width. `progress` 0..1 is the turn, `amount` the extra bend. */
export function bendLeaf(leaf, progress, amount) {
  const step = leaf.width / BOOK.SEGMENTS;
  const baseAngle = Math.PI * progress;
  const pos = leaf.geo.attributes.position;
  const top = leaf.height / 2;
  let x = 0;
  let z = 0;
  for (let c = 0; c <= BOOK.SEGMENTS; c++) {
    if (c > 0) {
      const theta = baseAngle - amount * ((c - 0.5) / BOOK.SEGMENTS) ** 1.3;
      x += Math.cos(theta) * step;
      z += Math.sin(theta) * step;
    }
    pos.setXYZ(c, x, top, z);
    pos.setXYZ(BOOK.SEGMENTS + 1 + c, x, -top, z);
  }
  pos.needsUpdate = true;
  leaf.geo.computeVertexNormals();
}
