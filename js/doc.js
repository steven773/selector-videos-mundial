// Document model, SVG serialization and browser persistence.

import { rectPath, ellipsePath, poly, linePath } from './generators.js';

export const FX_LIST = [
  { id: 'normal', label: 'Normal' },
  { id: 'realista', label: 'Realista' },
  { id: '3d', label: '3D' },
  { id: 'masa', label: 'Masa' },
  { id: 'holograma', label: 'Holograma' },
  { id: 'neon', label: 'Neón' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'prisma', label: 'Prisma' },
];

export const FILTER_DEFS = `
<filter id="fx-neon" x="-60%" y="-60%" width="220%" height="220%">
  <feGaussianBlur stdDeviation="5" result="blur"/>
  <feMerge><feMergeNode in="blur"/><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="fx-masa" x="-40%" y="-40%" width="180%" height="180%">
  <feGaussianBlur stdDeviation="4"/>
</filter>
<filter id="fx-holograma" x="-40%" y="-40%" width="180%" height="180%">
  <feGaussianBlur stdDeviation="1.4" result="b"/>
  <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="fx-glitch" x="-30%" y="-30%" width="160%" height="160%">
  <feOffset dx="3" dy="0" in="SourceGraphic" result="r"/>
  <feOffset dx="-3" dy="0" in="SourceGraphic" result="b"/>
  <feMerge><feMergeNode in="r"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="fx-realista" x="-40%" y="-40%" width="180%" height="200%">
  <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#1F1D1A" flood-opacity="0.28"/>
</filter>
<filter id="fx-3d" x="-40%" y="-40%" width="180%" height="200%">
  <feDropShadow dx="4" dy="4" stdDeviation="2" flood-color="#1F1D1A" flood-opacity="0.45"/>
</filter>
<filter id="fx-prisma" x="-30%" y="-30%" width="160%" height="160%">
  <feColorMatrix type="hueRotate" values="35"/>
  <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#E4472B" flood-opacity="0.4"/>
</filter>`;

const STORAGE = {
  recent: 'gmp.recent.v1',
  docPrefix: 'gmp.doc.',
  autosave: 'gmp.autosave.v1',
};

let seq = 0;

export function newId(prefix = 'e') {
  seq += 1;
  return `${prefix}${seq}${Math.random().toString(36).slice(2, 6)}`;
}

export function createDoc({ name = 'sin-titulo.svg', width = 800, height = 600, background = '#FBFAF7' } = {}) {
  return {
    id: newId('doc'),
    name,
    width,
    height,
    background,
    layers: [
      { id: newId('l'), name: 'Capa 1', visible: true, elements: [] },
      { id: newId('l'), name: 'Capa 2', visible: true, elements: [] },
      { id: newId('l'), name: 'Fondo', visible: true, elements: [] },
    ],
    activeLayer: 0,
  };
}

export function makeElement(partial = {}) {
  return {
    id: newId(),
    type: 'path',
    name: 'Forma',
    d: '',
    tx: 0,
    ty: 0,
    rotation: 0,
    sx: 1,
    sy: 1,
    fill: '#1F1D1A',
    stroke: 'none',
    strokeWidth: 2,
    dash: '',
    linecap: 'round',
    linejoin: 'round',
    opacity: 1,
    fx: 'normal',
    bbox: null,
    cx: 0,
    cy: 0,
    ...partial,
    id: partial.id || newId(),
  };
}

export function allElements(doc) {
  return doc.layers.flatMap((l) => l.elements);
}

export function findElement(doc, id) {
  for (const layer of doc.layers) {
    const found = layer.elements.find((el) => el.id === id);
    if (found) return found;
  }
  return null;
}

export function layerOf(doc, id) {
  return doc.layers.find((layer) => layer.elements.some((el) => el.id === id)) || null;
}

export function elementTransform(el) {
  const parts = [];
  if (el.tx || el.ty) parts.push(`translate(${el.tx || 0} ${el.ty || 0})`);
  if (el.rotation && el.cx != null) parts.push(`rotate(${el.rotation} ${el.cx} ${el.cy})`);
  if ((el.sx !== 1 || el.sy !== 1) && el.cx != null) {
    parts.push(`translate(${el.cx} ${el.cy}) scale(${el.sx} ${el.sy}) translate(${-el.cx} ${-el.cy})`);
  }
  return parts.join(' ');
}

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleAttrs(el) {
  const wire = el.fx === 'wireframe';
  const attrs = [`fill="${esc(wire ? 'none' : el.fill || 'none')}"`];
  const stroke = el.stroke && el.stroke !== 'none' ? el.stroke : wire ? '#E4472B' : null;
  if (stroke) {
    attrs.push(`stroke="${esc(stroke)}"`);
    attrs.push(`stroke-width="${Number(el.strokeWidth) || 1}"`);
    if (el.dash) attrs.push(`stroke-dasharray="${esc(el.dash)}"`);
    attrs.push(`stroke-linecap="${esc(el.linecap || 'round')}"`);
    attrs.push(`stroke-linejoin="${esc(el.linejoin || 'round')}"`);
  }
  if (el.opacity !== 1) attrs.push(`opacity="${Number(el.opacity)}"`);
  if (el.fx && el.fx !== 'normal') attrs.push(`filter="url(#fx-${esc(el.fx)})"`);
  return attrs.join(' ');
}

export function serializeSVG(doc) {
  const body = doc.layers
    .map((layer) => {
      const els = layer.elements
        .map((el) => {
          const transform = elementTransform(el);
          const transformAttr = transform ? ` transform="${transform}"` : '';
          if (el.type === 'text') {
            return `<text x="${el.x || 0}" y="${el.y || 0}" font-family="${esc(el.fontFamily || 'Fraunces, Georgia, serif')}" font-size="${Number(el.fontSize) || 28}" ${styleAttrs(el)}${transformAttr}>${esc(el.text || '')}</text>`;
          }
          return `<path d="${esc(el.d)}" ${styleAttrs(el)}${transformAttr}/>`;
        })
        .join('\n      ');
      return `  <g id="${layer.id}"${layer.visible ? '' : ' display="none"'}>
      ${els}
  </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}">
  <defs>${FILTER_DEFS}
  </defs>
  <rect width="${doc.width}" height="${doc.height}" fill="${doc.background}"/>
${body}
</svg>`;
}

export function downloadSVG(doc) {
  const blob = new Blob([serializeSVG(doc)], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const name = /\.svg$/i.test(doc.name) ? doc.name : `${doc.name || 'diseno'}.svg`;
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ---------------------------------------------------------------------------
// SVG import (paths, basic shapes and text)
// ---------------------------------------------------------------------------

export function parseSVG(text, fallbackName = 'importado.svg') {
  const dom = new DOMParser().parseFromString(text, 'image/svg+xml');
  const svg = dom.querySelector('svg');
  if (!svg) throw new Error('El archivo no es un SVG válido.');

  let width = parseFloat(svg.getAttribute('width')) || 0;
  let height = parseFloat(svg.getAttribute('height')) || 0;
  const box = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  if (box.length === 4 && box[2] > 0 && box[3] > 0) {
    width = box[2];
    height = box[3];
  }
  if (!width || !height) {
    width = 800;
    height = 600;
  }

  const doc = createDoc({
    name: fallbackName.replace(/[^\w.-]+/g, '-'),
    width: Math.round(width),
    height: Math.round(height),
  });
  const layer = doc.layers[0];

  svg.querySelectorAll('path, rect, circle, ellipse, line, polygon, polyline, text').forEach((node) => {
    const tag = node.tagName.toLowerCase();
    const attr = (name, def) => node.getAttribute(name) ?? def;
    const num = (name, def = 0) => {
      const v = parseFloat(node.getAttribute(name));
      return Number.isFinite(v) ? v : def;
    };
    const fill = attr('fill', '#1F1D1A');
    const stroke = attr('stroke', 'none');
    const strokeWidth = num('stroke-width', 1);
    const opacity = num('opacity', 1);

    if (tag === 'text') {
      const content = (node.textContent || '').trim();
      if (!content) return;
      layer.elements.push(
        makeElement({
          type: 'text',
          name: 'Texto',
          text: content,
          x: num('x', 0),
          y: num('y', 24),
          fontSize: num('font-size', 28),
          fill: fill === 'none' ? '#1F1D1A' : fill,
          stroke,
          strokeWidth,
          opacity,
        })
      );
      return;
    }

    let d = '';
    if (tag === 'path') d = node.getAttribute('d') || '';
    if (tag === 'rect') d = rectPath(num('x'), num('y'), num('width'), num('height'), num('rx'));
    if (tag === 'circle') {
      const r = num('r');
      d = ellipsePath(num('cx'), num('cy'), r, r);
    }
    if (tag === 'ellipse') d = ellipsePath(num('cx'), num('cy'), num('rx'), num('ry'));
    if (tag === 'line') d = linePath(num('x1'), num('y1'), num('x2'), num('y2'));
    if (tag === 'polygon' || tag === 'polyline') {
      const points = (node.getAttribute('points') || '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const pairs = [];
      for (let i = 0; i + 1 < points.length; i += 2) pairs.push([points[i], points[i + 1]]);
      if (pairs.length) d = poly(pairs, tag === 'polygon');
    }
    if (!d) return;
    layer.elements.push(
      makeElement({
        name: tag,
        d,
        fill: fill === 'none' ? 'none' : fill,
        stroke,
        strokeWidth,
        opacity,
      })
    );
  });

  return doc;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export function loadRecent() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE.recent) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveRecentDoc(doc) {
  try {
    const json = JSON.stringify(doc);
    localStorage.setItem(STORAGE.docPrefix + doc.id, json);
    const list = loadRecent().filter((item) => item.id !== doc.id);
    list.unshift({
      id: doc.id,
      name: doc.name,
      date: new Date().toISOString(),
      size: json.length,
      stored: true,
    });
    localStorage.setItem(STORAGE.recent, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Storage full or unavailable: the document still lives in memory.
  }
}

export function loadStoredDoc(id) {
  try {
    const json = localStorage.getItem(STORAGE.docPrefix + id);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

export function removeRecent(id) {
  const list = loadRecent().filter((item) => item.id !== id);
  localStorage.setItem(STORAGE.recent, JSON.stringify(list));
  try {
    localStorage.removeItem(STORAGE.docPrefix + id);
  } catch {
    /* ignore */
  }
}

export function autosave(doc) {
  try {
    localStorage.setItem(STORAGE.autosave, JSON.stringify({ doc, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function loadAutosave() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE.autosave) || 'null');
    return raw && raw.doc ? raw : null;
  } catch {
    return null;
  }
}
