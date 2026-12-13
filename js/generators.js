// Geometric generators for GentMasterPro.
// Every generator returns plain geometry (path data) so the canvas can turn it
// into an editable element without knowing where it came from.

export const TAU = Math.PI * 2;

export const r2 = (n) => Math.round(n * 100) / 100;

export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function poly(points, close = true) {
  if (!points.length) return '';
  return 'M ' + points.map((p) => `${r2(p[0])} ${r2(p[1])}`).join(' L ') + (close ? ' Z' : '');
}

export function smooth(points, close = false) {
  if (points.length < 2) return '';
  const pts = close ? [...points, points[0]] : points;
  let d = `M ${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || (close ? pts[pts.length - 2] : pts[i]);
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || (close ? pts[1] : p2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${r2(c1x)} ${r2(c1y)} ${r2(c2x)} ${r2(c2y)} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  if (close) d += ' Z';
  return d;
}

export function rectPath(x, y, w, h, r = 0) {
  const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  if (!rr) {
    return `M ${r2(x)} ${r2(y)} H ${r2(x + w)} V ${r2(y + h)} H ${r2(x)} Z`;
  }
  return [
    `M ${r2(x + rr)} ${r2(y)}`,
    `H ${r2(x + w - rr)}`,
    `A ${r2(rr)} ${r2(rr)} 0 0 1 ${r2(x + w)} ${r2(y + rr)}`,
    `V ${r2(y + h - rr)}`,
    `A ${r2(rr)} ${r2(rr)} 0 0 1 ${r2(x + w - rr)} ${r2(y + h)}`,
    `H ${r2(x + rr)}`,
    `A ${r2(rr)} ${r2(rr)} 0 0 1 ${r2(x)} ${r2(y + h - rr)}`,
    `V ${r2(y + rr)}`,
    `A ${r2(rr)} ${r2(rr)} 0 0 1 ${r2(x + rr)} ${r2(y)}`,
    'Z',
  ].join(' ');
}

export function ellipsePath(cx, cy, rx, ry) {
  const x = Math.max(Math.abs(rx), 0.01);
  const y = Math.max(Math.abs(ry), 0.01);
  return `M ${r2(cx - x)} ${r2(cy)} A ${r2(x)} ${r2(y)} 0 1 0 ${r2(cx + x)} ${r2(cy)} A ${r2(x)} ${r2(y)} 0 1 0 ${r2(cx - x)} ${r2(cy)} Z`;
}

export function polygonPoints(cx, cy, radius, sides, rotation = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * TAU) / sides;
    pts.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  return pts;
}

export function polygonPath(cx, cy, radius, sides, rotation = -Math.PI / 2) {
  return poly(polygonPoints(cx, cy, radius, sides, rotation));
}

export function starPath(cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? inner : outer;
    const a = rotation + (i * Math.PI) / points;
    pts.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  return poly(pts);
}

export function linePath(x1, y1, x2, y2) {
  return `M ${r2(x1)} ${r2(y1)} L ${r2(x2)} ${r2(y2)}`;
}

export function spiralPath(cx, cy, radius, turns = 3.5) {
  const steps = 240;
  const total = turns * TAU;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * total;
    const r = (radius * i) / steps;
    pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return smooth(pts);
}

export function wavePath(cx, cy, width, amplitude, cycles = 3) {
  const steps = 120;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([cx - width / 2 + width * t, cy + Math.sin(t * cycles * TAU) * amplitude]);
  }
  return smooth(pts);
}

export function zigzagPath(cx, cy, width, height, teeth = 8) {
  const pts = [];
  for (let i = 0; i <= teeth; i++) {
    const x = cx - width / 2 + (width * i) / teeth;
    const y = cy + (i % 2 ? height / 2 : -height / 2);
    pts.push([x, y]);
  }
  return poly(pts, false);
}

export function dotGridPath(cx, cy, cols, rows, gap, radius) {
  let d = '';
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = cx + (i - (cols - 1) / 2) * gap;
      const y = cy + (j - (rows - 1) / 2) * gap;
      d += `M ${r2(x - radius)} ${r2(y)} a ${r2(radius)} ${r2(radius)} 0 1 0 ${r2(radius * 2)} 0 a ${r2(radius)} ${r2(radius)} 0 1 0 ${r2(-radius * 2)} 0 `;
    }
  }
  return d;
}

export function webPath(cx, cy, radius, count = 10, seed = 7) {
  const rand = rng(seed);
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU + rand() * 0.3;
    const r = radius * (0.55 + rand() * 0.45);
    nodes.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  let d = '';
  nodes.forEach((n, i) => {
    const distances = nodes
      .map((m, j) => ({ j, dist: Math.hypot(m[0] - n[0], m[1] - n[1]) }))
      .filter((x) => x.j !== i)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 2);
    distances.forEach(({ j }) => {
      d += `M ${r2(n[0])} ${r2(n[1])} L ${r2(nodes[j][0])} ${r2(nodes[j][1])} `;
    });
  });
  return d;
}

export function quadPath(cx, cy, width, seed = 3) {
  const rand = rng(seed);
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    pts.push([
      cx - width / 2 + (width * i) / 6,
      cy + (rand() - 0.5) * width * 0.45,
    ]);
  }
  return smooth(pts);
}

export function lissajousPath(cx, cy, radius, a = 3, b = 2, delta = Math.PI / 2) {
  const steps = 500;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    pts.push([
      cx + Math.sin(a * t + delta) * radius,
      cy + Math.sin(b * t) * radius,
    ]);
  }
  return smooth(pts);
}

export function rosePath(cx, cy, radius, n = 5, d = 3) {
  const steps = 900;
  const k = n / d;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU * d;
    const r = Math.abs(Math.cos(k * t)) * radius;
    pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return smooth(pts, true);
}

export function mandalaPath(cx, cy, radius, petals = 12, rings = 3) {
  let d = '';
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    const tipX = cx + Math.cos(a) * radius;
    const tipY = cy + Math.sin(a) * radius;
    const leftX = cx + Math.cos(a - 0.22) * radius * 0.42;
    const leftY = cy + Math.sin(a - 0.22) * radius * 0.42;
    const rightX = cx + Math.cos(a + 0.22) * radius * 0.42;
    const rightY = cy + Math.sin(a + 0.22) * radius * 0.42;
    d += `M ${r2(cx)} ${r2(cy)} C ${r2(leftX)} ${r2(leftY)} ${r2(tipX)} ${r2(tipY)} ${r2(rightX)} ${r2(rightY)} Z `;
  }
  for (let k = 1; k <= rings; k++) {
    const rr = (radius * k) / (rings + 0.6);
    d += `M ${r2(cx - rr)} ${r2(cy)} a ${r2(rr)} ${r2(rr)} 0 1 0 ${r2(rr * 2)} 0 a ${r2(rr)} ${r2(rr)} 0 1 0 ${r2(-rr * 2)} 0 `;
  }
  return d;
}

export function treePath(x, y, length, depth = 7, seed = 5) {
  const rand = rng(seed);
  let d = '';
  const branch = (bx, by, len, angle, level) => {
    if (level <= 0 || len < 3) return;
    const x2 = bx + Math.cos(angle) * len;
    const y2 = by + Math.sin(angle) * len;
    d += `M ${r2(bx)} ${r2(by)} L ${r2(x2)} ${r2(y2)} `;
    const spread = 0.32 + rand() * 0.38;
    branch(x2, y2, len * 0.72, angle - spread, level - 1);
    branch(x2, y2, len * 0.72, angle + spread, level - 1);
  };
  branch(x, y, length, -Math.PI / 2, depth);
  return d;
}

export function hypercubePath(cx, cy, size, dim = 4) {
  const n = 1 << dim;
  const angle = 0.62;
  const verts = [];
  for (let i = 0; i < n; i++) {
    const v = [];
    for (let k = 0; k < dim; k++) v.push((i >> k) & 1 ? 1 : -1);
    verts.push(v);
  }
  const projected = verts.map((v) => {
    const a = [...v];
    for (let k = 0; k < dim - 1; k++) {
      const th = angle * (k + 1) * 0.7;
      const x = a[k];
      const y = a[k + 1];
      a[k] = x * Math.cos(th) - y * Math.sin(th);
      a[k + 1] = x * Math.sin(th) + y * Math.cos(th);
    }
    const w = 2.5 - (a[dim - 1] || 0) * 0.35;
    return [cx + (a[0] / w) * size, cy + (a[1] / w) * size];
  });
  let d = '';
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < dim; k++) {
      const j = i ^ (1 << k);
      if (j > i) {
        d += `M ${r2(projected[i][0])} ${r2(projected[i][1])} L ${r2(projected[j][0])} ${r2(projected[j][1])} `;
      }
    }
  }
  return d;
}

export function cubePath(cx, cy, size) {
  return hypercubePath(cx, cy, size, 3);
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const TEMPLATES = [
  { id: 'a4p', label: 'A4 Portrait', w: 794, h: 1123 },
  { id: 'a4l', label: 'A4 Landscape', w: 1123, h: 794 },
  { id: 'banner', label: 'Web Banner', w: 1920, h: 600 },
  { id: 'icon', label: 'Icon Grid', w: 512, h: 512 },
  { id: 'logo', label: 'Logo Canvas', w: 800, h: 600 },
  { id: 'mobile', label: 'Mobile UI', w: 390, h: 844 },
];

const center = (w, h) => [w / 2, h / 2];
const unit = (w, h) => Math.min(w, h);

// ---------------------------------------------------------------------------
// Generator catalogue (drawer)
// ---------------------------------------------------------------------------

export const GENERATORS = [
  {
    id: 'spiral', tab: 'design', label: 'Espiral',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Espiral', d: spiralPath(cx, cy, unit(w, h) * 0.32, 3.5), fill: 'none', stroke: '#E4472B', strokeWidth: 2.5 };
    },
  },
  {
    id: 'wave', tab: 'design', label: 'Wave',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Onda', d: wavePath(cx, cy, w * 0.66, h * 0.12, 3), fill: 'none', stroke: '#E4472B', strokeWidth: 2.5 };
    },
  },
  {
    id: 'zigzag', tab: 'design', label: 'Zigzag',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Zigzag', d: zigzagPath(cx, cy, w * 0.62, h * 0.3, 9), fill: 'none', stroke: '#1F1D1A', strokeWidth: 2.5 };
    },
  },
  {
    id: 'dots', tab: 'design', label: 'Dot Grid',
    build(w, h) {
      const [cx, cy] = center(w, h);
      const gap = unit(w, h) * 0.062;
      return { name: 'Malla de puntos', d: dotGridPath(cx, cy, 13, 10, gap, gap * 0.18), fill: '#1F1D1A', stroke: 'none' };
    },
  },
  {
    id: 'web', tab: 'design', label: 'Web Nodos',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Red de nodos', d: webPath(cx, cy, unit(w, h) * 0.32, 11, 9), fill: 'none', stroke: '#E4472B', strokeWidth: 1.6 };
    },
  },
  {
    id: 'quad', tab: 'design', label: 'Curva Quad',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Curva cuadrática', d: quadPath(cx, cy, w * 0.62, 4), fill: 'none', stroke: '#1F1D1A', strokeWidth: 2.5 };
    },
  },
  {
    id: 'lissajous', tab: 'design', label: 'Lissajous',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Curva Lissajous', d: lissajousPath(cx, cy, unit(w, h) * 0.3, 3, 2, Math.PI / 2), fill: 'none', stroke: '#E4472B', strokeWidth: 2.2 };
    },
  },
  {
    id: 'rose', tab: 'design', label: 'Rosa',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Curva rosa', d: rosePath(cx, cy, unit(w, h) * 0.33, 5, 3), fill: '#E4472B', stroke: '#1F1D1A', strokeWidth: 1, opacity: 0.92 };
    },
  },
  {
    id: 'mandala', tab: 'design', label: 'Mandala',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Mandala', d: mandalaPath(cx, cy, unit(w, h) * 0.34, 14, 3), fill: '#E4472B', stroke: '#1F1D1A', strokeWidth: 1, opacity: 0.9 };
    },
  },
  {
    id: 'tree', tab: 'design', label: 'Árbol fractal',
    build(w, h) {
      const [cx, cy] = center(w, h);
      return { name: 'Árbol fractal', d: treePath(cx, cy + h * 0.28, unit(w, h) * 0.24, 7, 6), fill: 'none', stroke: '#1F1D1A', strokeWidth: 1.6 };
    },
  },
  ...[3, 4, 5, 6, 7].map((dim) => ({
    id: 'nd' + dim,
    tab: 'nd',
    label: dim === 3 ? 'Cubo 3D' : `Proyección ${dim}D`,
    build(w, h) {
      const [cx, cy] = center(w, h);
      return {
        name: dim === 3 ? 'Cubo 3D' : `Hipercubo ${dim}D`,
        d: hypercubePath(cx, cy, unit(w, h) * (dim === 3 ? 0.28 : 0.3), dim),
        fill: 'none',
        stroke: '#E4472B',
        strokeWidth: 1.6,
        fx: dim >= 4 ? 'neon' : 'normal',
      };
    },
  })),
];

// ---------------------------------------------------------------------------
// Prompt-driven vector generation ("IA Generativa")
// ---------------------------------------------------------------------------

export function generateFromPrompt(prompt, w = 800, h = 600) {
  const p = String(prompt || '').toLowerCase();
  const [cx, cy] = center(w, h);
  const base = unit(w, h) * 0.28;
  const accent = '#E4472B';
  const ink = '#1F1D1A';
  const parts = [];

  if (/ne[oó]n|cyber|glitch|hologram/.test(p)) {
    parts.push({ name: 'Hexágono neón', d: polygonPath(cx, cy, base, 6), fill: 'none', stroke: accent, strokeWidth: 3, fx: 'neon' });
    parts.push({ name: 'Núcleo', d: polygonPath(cx, cy, base * 0.62, 6, Math.PI / 6), fill: 'none', stroke: ink, strokeWidth: 1.5 });
    parts.push({ name: 'Nodo', d: ellipsePath(cx, cy, base * 0.18, base * 0.18), fill: accent });
  } else if (/mandala|geometr|sim[eé]tr|floral/.test(p)) {
    parts.push({ name: 'Mandala', d: mandalaPath(cx, cy, base * 1.1, 12, 3), fill: accent, stroke: ink, strokeWidth: 1, opacity: 0.92 });
  } else if (/3d|futur|cu[aá]ntic|hyper/.test(p)) {
    parts.push({ name: 'Hipercubo', d: hypercubePath(cx, cy, base * 1.2, 4), fill: 'none', stroke: accent, strokeWidth: 1.6, fx: 'neon' });
    parts.push({ name: 'Base', d: ellipsePath(cx, cy + base * 1.3, base * 0.9, base * 0.18), fill: ink, opacity: 0.14 });
  } else if (/grid|cuadr|patr[oó]n|t[eé]cnic/.test(p)) {
    parts.push({ name: 'Trama', d: dotGridPath(cx, cy, 9, 7, base * 0.28, base * 0.05), fill: ink });
    parts.push({ name: 'Marco', d: rectPath(cx - base * 1.25, cy - base * 0.92, base * 2.5, base * 1.84), fill: 'none', stroke: accent, strokeWidth: 2 });
  } else if (/logo|minimal|marca/.test(p)) {
    parts.push({ name: 'Círculo', d: ellipsePath(cx, cy, base, base), fill: 'none', stroke: ink, strokeWidth: 3 });
    parts.push({ name: 'Rosa', d: rosePath(cx, cy, base * 0.92, 5, 2), fill: accent, opacity: 0.92 });
  } else {
    const rand = rng([...p].reduce((a, c) => a + c.charCodeAt(0), 7) || 3);
    parts.push({ name: 'Forma generada', d: rosePath(cx, cy, base * 1.05, 4 + Math.floor(rand() * 4), 3), fill: accent, opacity: 0.9 });
    parts.push({ name: 'Curva', d: lissajousPath(cx, cy, base * 0.75, 3, 2, Math.PI / 2), fill: 'none', stroke: ink, strokeWidth: 1.6 });
  }
  return parts;
}
