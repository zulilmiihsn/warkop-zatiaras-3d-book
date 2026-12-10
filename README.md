# Warkop Zatiaras — Buku 3D Interaktif

![ci](https://github.com/zulilmiihsn/warkop-zatiaras-3d-book/actions/workflows/ci.yml/badge.svg)

Buku menu 3D interaktif Warkop Zatiaras, plus mode layar penuh datar dengan efek balik lembar saat di-swipe.

## Struktur

- `index.html` — kerangka DOM + ikon SVG
- `css/main.css` — gaya responsif 3D + mode layar penuh
- `js/config.js` — satu sumber kebenaran untuk semua konstanta & urutan halaman
- `js/math.js` — fungsi murni (`clamp`, `smoothstep`, `easeOutCubic`, `resolveSwipe`)
- `js/textures.js` — cat kanvas ke tekstur + `loadImages` (async decode)
- `js/scene.js` — renderer, lampu, lantai bayangan
- `js/book.js` — geometri 4 daun + lengkung halaman
- `js/controls.js` — input sentuh, mouse, wheel, keyboard, toolbar
- `js/flat.js` — mode layar penuh datar dengan efek balik lembar
- `js/perf.js` — kualitas adaptif saat FPS turun
- `js/main.js` — orkestrasi loop animasi (berhenti otomatis saat tab tersembunyi / mode datar)
- `assets/img-0.jpg` … `img-7.jpg` — halaman menu (`img-5.jpg` cover depan, `img-6.jpg` cover belakang)

## Jalan

```bash
bun install
bun run dev
bun test
bun run lint
bun run format:check
```

Live via GitHub Pages (`pages.yml`).

## Catatan visual

- `three.js` r128 dikunci via CDN agar pencahayaan & bayangan konsisten.
- Rumus kamera, cahaya, bayangan, dan spine shade dipertahankan sama.
