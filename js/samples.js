// Demo documents shown on the start screen when the browser has no files yet.

import { createDoc, makeElement } from './doc.js';
import {
  ellipsePath, polygonPath, starPath, rectPath, poly, rosePath,
  hypercubePath, smooth, linePath,
} from './generators.js';

export const SAMPLE_FILES = [
  { key: 'logo_cyber_v3', name: 'logo_cyber_v3.svg', date: '2026-05-10', size: 49152 },
  { key: 'ui_icons_set', name: 'ui_icons_set.svg', date: '2026-05-09', size: 126976 },
  { key: 'spaceship_design', name: 'spaceship_design.svg', date: '2026-05-07', size: 319488 },
];

const ACCENT = '#E4472B';
const INK = '#1F1D1A';

function logoCyber() {
  const doc = createDoc({ name: 'logo_cyber_v3.svg', width: 800, height: 600 });
  const layer = doc.layers[0];
  const cx = 400;
  const cy = 286;
  layer.elements.push(
    makeElement({
      name: 'Hexágono neón',
      d: polygonPath(cx, cy, 168, 6),
      fill: 'none',
      stroke: ACCENT,
      strokeWidth: 4,
      fx: 'neon',
    }),
    makeElement({
      name: 'Hexágono interior',
      d: polygonPath(cx, cy, 118, 6, Math.PI / 6),
      fill: 'none',
      stroke: INK,
      strokeWidth: 1.4,
    }),
    makeElement({
      name: 'Núcleo',
      d: polygonPath(cx, cy, 58, 6),
      fill: ACCENT,
      opacity: 0.9,
    }),
    makeElement({
      name: 'Aro',
      d: ellipsePath(cx, cy, 208, 208),
      fill: 'none',
      stroke: INK,
      strokeWidth: 1,
      dash: '2 6',
      opacity: 0.6,
    }),
    makeElement({
      type: 'text',
      name: 'Wordmark',
      text: 'GENTMASTER',
      x: 400,
      y: 520,
      fontSize: 46,
      fill: INK,
    })
  );
  return doc;
}

function uiIcons() {
  const doc = createDoc({ name: 'ui_icons_set.svg', width: 800, height: 600 });
  const layer = doc.layers[1];
  const startX = 190;
  const startY = 160;
  const gap = 140;
  const icons = [
    ellipsePath(0, 0, 34, 34),
    rectPath(-34, -34, 68, 68, 12),
    starPath(0, 0, 40, 18, 5),
    polygonPath(0, 0, 38, 6),
    poly([[-36, 24], [0, -34], [36, 24]]),
    smooth([[-40, 20], [-12, -26], [14, 18], [40, -20]]),
    hypercubePath(0, 0, 34, 3),
    rosePath(0, 0, 38, 4, 2),
    poly([[-34, -34], [34, -34], [34, 34], [-34, 34]], true),
  ];
  icons.forEach((d, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col * gap;
    const y = startY + row * gap;
    layer.elements.push(
      makeElement({
        name: `Icono ${i + 1}`,
        d,
        fill: 'none',
        stroke: i === 4 ? ACCENT : INK,
        strokeWidth: 2.4,
        tx: x,
        ty: y,
      })
    );
  });
  layer.elements.push(
    makeElement({
      type: 'text',
      name: 'Título',
      text: 'UI ICONS · SET 01',
      x: 190,
      y: 540,
      fontSize: 28,
      fill: INK,
    })
  );
  return doc;
}

function spaceship() {
  const doc = createDoc({ name: 'spaceship_design.svg', width: 800, height: 600 });
  const layer = doc.layers[1];
  const cx = 400;
  const cy = 300;
  layer.elements.push(
    makeElement({
      name: 'Fuselaje',
      d: poly([[cx, cy - 190], [cx + 74, cy + 60], [cx, cy + 130], [cx - 74, cy + 60]]),
      fill: INK,
      opacity: 0.95,
    }),
    makeElement({
      name: 'Ala izquierda',
      d: poly([[cx - 60, cy - 10], [cx - 240, cy + 110], [cx - 60, cy + 90]]),
      fill: ACCENT,
      opacity: 0.92,
    }),
    makeElement({
      name: 'Ala derecha',
      d: poly([[cx + 60, cy - 10], [cx + 240, cy + 110], [cx + 60, cy + 90]]),
      fill: ACCENT,
      opacity: 0.92,
    }),
    makeElement({
      name: 'Cabina',
      d: ellipsePath(cx, cy - 46, 30, 58),
      fill: '#FBFAF7',
      stroke: ACCENT,
      strokeWidth: 3,
    }),
    makeElement({
      name: 'Propulsor',
      d: poly([[cx - 34, cy + 120], [cx + 34, cy + 120], [cx, cy + 208]]),
      fill: ACCENT,
      fx: 'neon',
    }),
    makeElement({
      name: 'Órbita',
      d: ellipsePath(cx, cy + 30, 300, 70),
      fill: 'none',
      stroke: INK,
      strokeWidth: 1,
      dash: '3 8',
      opacity: 0.5,
    }),
    makeElement({
      name: 'Estrella',
      d: linePath(cx + 260, cy - 170, cx + 290, cy - 170),
      fill: 'none',
      stroke: ACCENT,
      strokeWidth: 2,
      opacity: 0.7,
    })
  );
  return doc;
}

export function buildSample(key) {
  if (key === 'ui_icons_set') return uiIcons();
  if (key === 'spaceship_design') return spaceship();
  return logoCyber();
}
