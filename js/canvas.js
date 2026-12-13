// SVG canvas: rendering, tools, selection and direct manipulation.

import { makeElement, findElement, layerOf, elementTransform, FILTER_DEFS } from './doc.js';
import { rectPath, ellipsePath, poly, starPath, polygonPath, linePath, smooth } from './generators.js';

const NS = 'http://www.w3.org/2000/svg';

function node(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  return el;
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const SHAPE_LABELS = {
  rect: 'Rectángulo',
  ellipse: 'Elipse',
  triangle: 'Triángulo',
  polygon: 'Polígono',
  star: 'Estrella',
  rhombus: 'Rombo',
  line: 'Línea',
};

export class CanvasView {
  constructor(svg, options = {}) {
    this.svg = svg;
    this.stage = options.stage;
    this.doc = null;
    this.tool = 'select';
    this.style = {
      fill: '#E4472B',
      stroke: 'none',
      strokeWidth: 2,
      dash: '',
      linecap: 'round',
      linejoin: 'round',
      opacity: 1,
      fx: 'normal',
    };
    this.selectionId = null;
    this.zoom = 1;
    this.grid = true;
    this.snap = false;
    this.gridSize = 20;
    this.drag = null;
    this.creating = null;
    this.pen = null;
    this.overlay = null;
    this.onCommit = options.onCommit || (() => {});
    this.onSelect = options.onSelect || (() => {});
    this.onHint = options.onHint || (() => {});
    this.onTextCreated = options.onTextCreated || (() => {});
    this.bind();
  }

  bind() {
    this.svg.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));
    this.svg.addEventListener('dblclick', (event) => this.onDoubleClick(event));
    document.addEventListener('keydown', (event) => this.onKey(event));
  }

  setDoc(doc) {
    this.doc = doc;
    this.selectionId = null;
    this.pen = null;
    this.render();
    this.onSelect(null);
  }

  setTool(tool) {
    if (this.pen && tool !== 'pen') this.finishPen();
    this.tool = tool;
    const cursors = {
      select: 'default',
      hand: 'grab',
      zoom: 'zoom-in',
      pen: 'crosshair',
      brush: 'crosshair',
      text: 'text',
      eraser: 'cell',
      eyedropper: 'copy',
    };
    this.svg.style.cursor = cursors[tool] || 'crosshair';
    this.onHint(tool);
  }

  setZoom(zoom) {
    this.zoom = clamp(zoom, 0.1, 4);
    if (this.doc) this.render();
  }

  fit() {
    if (!this.doc || !this.stage) return;
    const vw = Math.max(240, this.stage.clientWidth - 96);
    const vh = Math.max(240, this.stage.clientHeight - 96);
    const zoom = Math.min(vw / this.doc.width, vh / this.doc.height, 1.5);
    this.setZoom(zoom);
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  render() {
    if (!this.doc) return;
    const doc = this.doc;
    const svg = this.svg;
    svg.setAttribute('viewBox', `0 0 ${doc.width} ${doc.height}`);
    svg.setAttribute('width', doc.width);
    svg.setAttribute('height', doc.height);
    svg.style.width = `${Math.round(doc.width * this.zoom)}px`;
    svg.style.height = `${Math.round(doc.height * this.zoom)}px`;
    svg.innerHTML = '';

    const defs = node('defs');
    defs.innerHTML =
      FILTER_DEFS +
      `<pattern id="gmp-grid" width="${this.gridSize}" height="${this.gridSize}" patternUnits="userSpaceOnUse">
        <path d="M ${this.gridSize} 0 L 0 0 0 ${this.gridSize}" fill="none" stroke="#1F1D1A" stroke-opacity="0.09" stroke-width="1"/>
      </pattern>`;
    svg.appendChild(defs);

    svg.appendChild(node('rect', { x: 0, y: 0, width: doc.width, height: doc.height, fill: doc.background }));
    if (this.grid) {
      svg.appendChild(node('rect', {
        x: 0, y: 0, width: doc.width, height: doc.height,
        fill: 'url(#gmp-grid)', 'pointer-events': 'none',
      }));
    }

    doc.layers.forEach((layer) => {
      const group = node('g', { 'data-layer': layer.id });
      if (!layer.visible) group.setAttribute('display', 'none');
      layer.elements.forEach((el) => group.appendChild(this.nodeFor(el)));
      svg.appendChild(group);
    });

    this.overlay = node('g', { id: 'gmp-overlay', 'pointer-events': 'none' });
    svg.appendChild(this.overlay);
    this.drawOverlay();
  }

  nodeFor(el) {
    let elNode;
    if (el.type === 'text') {
      elNode = node('text', {
        x: el.x || 0,
        y: el.y || 0,
        'font-size': el.fontSize || 28,
        'font-family': el.fontFamily || 'Fraunces, Georgia, serif',
        'data-el-id': el.id,
      });
      elNode.textContent = el.text || '';
    } else {
      elNode = node('path', { d: el.d || '', 'data-el-id': el.id });
    }
    this.applyStyle(elNode, el);
    const transform = elementTransform(el);
    if (transform) elNode.setAttribute('transform', transform);
    return elNode;
  }

  applyStyle(elNode, el) {
    const wire = el.fx === 'wireframe';
    elNode.setAttribute('fill', wire ? 'none' : el.fill || 'none');
    const stroke = el.stroke && el.stroke !== 'none' ? el.stroke : wire ? '#E4472B' : null;
    if (stroke) {
      elNode.setAttribute('stroke', stroke);
      elNode.setAttribute('stroke-width', el.strokeWidth || 1);
      if (el.dash) elNode.setAttribute('stroke-dasharray', el.dash);
      elNode.setAttribute('stroke-linecap', el.linecap || 'round');
      elNode.setAttribute('stroke-linejoin', el.linejoin || 'round');
    } else {
      elNode.removeAttribute('stroke');
    }
    if (el.opacity !== 1) elNode.setAttribute('opacity', el.opacity);
    if (el.fx && el.fx !== 'normal') elNode.setAttribute('filter', `url(#fx-${el.fx})`);
  }

  measure(el) {
    const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
    if (!elNode) return;
    try {
      const bb = elNode.getBBox();
      el.bbox = { x: bb.x, y: bb.y, w: bb.width, h: bb.height };
      el.cx = bb.x + bb.width / 2;
      el.cy = bb.y + bb.height / 2;
    } catch {
      /* not rendered yet */
    }
  }

  ensureBBox(el) {
    if (!el.bbox) this.measure(el);
    return el.bbox || { x: 0, y: 0, w: 0, h: 0 };
  }

  get selected() {
    return this.doc && this.selectionId ? findElement(this.doc, this.selectionId) : null;
  }

  select(id) {
    this.selectionId = id;
    this.drawOverlay();
    this.onSelect(this.selected);
  }

  selectionBounds() {
    const el = this.selected;
    if (!el) return null;
    const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
    if (!elNode) return null;
    const bb = elNode.getBBox();
    const matrix = elNode.getCTM();
    const corners = [
      [bb.x, bb.y],
      [bb.x + bb.width, bb.y],
      [bb.x + bb.width, bb.y + bb.height],
      [bb.x, bb.y + bb.height],
    ].map(([x, y]) => {
      const p = this.svg.createSVGPoint();
      p.x = x;
      p.y = y;
      return p.matrixTransform(matrix);
    });
    const xs = corners.map((p) => p.x);
    const ys = corners.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }

  drawOverlay() {
    if (!this.overlay) return;
    this.overlay.innerHTML = '';
    const bounds = this.selectionBounds();
    if (!bounds) return;
    const s = 1 / this.zoom;
    const { x, y, w, h } = bounds;
    this.overlay.appendChild(node('rect', {
      x, y, width: w, height: h,
      fill: 'none', stroke: '#E4472B', 'stroke-width': 1.2 * s,
      'stroke-dasharray': `${4 * s} ${3 * s}`,
    }));
    const handles = [
      ['nw', x, y],
      ['ne', x + w, y],
      ['se', x + w, y + h],
      ['sw', x, y + h],
    ];
    handles.forEach(([id, hx, hy]) => {
      this.overlay.appendChild(node('circle', {
        cx: hx, cy: hy, r: 4.5 * s,
        fill: '#FBFAF7', stroke: '#E4472B', 'stroke-width': 1.5 * s,
        'data-handle': id, 'pointer-events': 'all', style: 'cursor:nwse-resize',
      }));
    });
    this.overlay.appendChild(node('line', {
      x1: x + w / 2, y1: y - 22 * s, x2: x + w / 2, y2: y,
      stroke: '#E4472B', 'stroke-width': 1 * s,
    }));
    this.overlay.appendChild(node('circle', {
      cx: x + w / 2, cy: y - 22 * s, r: 4.5 * s,
      fill: '#E4472B', stroke: '#FBFAF7', 'stroke-width': 1.5 * s,
      'data-handle': 'rotate', 'pointer-events': 'all', style: 'cursor:grab',
    }));
  }

  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------

  toUser(event) {
    const p = this.svg.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    return p.matrixTransform(this.svg.getScreenCTM().inverse());
  }

  activeLayer() {
    return this.doc.layers[this.doc.activeLayer] || this.doc.layers[0];
  }

  shapeD(kind, x1, y1, x2, y2) {
    const x = Math.min(x1, x2);
    const y = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    switch (kind) {
      case 'rect': return rectPath(x, y, w, h);
      case 'ellipse': return ellipsePath(x + w / 2, y + h / 2, w / 2, h / 2);
      case 'triangle': return poly([[x + w / 2, y], [x + w, y + h], [x, y + h]]);
      case 'rhombus': return poly([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]]);
      case 'star': return starPath(x + w / 2, y + h / 2, Math.max(w, h) / 2, Math.max(w, h) / 4, 5);
      case 'polygon': return polygonPath(x + w / 2, y + h / 2, Math.max(w, h) / 2, 6);
      case 'line': return linePath(x1, y1, x2, y2);
      default: return '';
    }
  }

  strokeStyle() {
    return {
      stroke: this.style.stroke === 'none' ? this.style.fill : this.style.stroke,
      strokeWidth: this.style.strokeWidth,
      dash: this.style.dash,
      linecap: this.style.linecap,
      linejoin: this.style.linejoin,
    };
  }

  // -------------------------------------------------------------------------
  // Pointer handling
  // -------------------------------------------------------------------------

  onPointerDown(event) {
    if (!this.doc || event.button !== 0) return;
    const point = this.toUser(event);
    const target = event.target;
    const tool = this.tool;

    if (tool === 'select') {
      const handle = target.getAttribute && target.getAttribute('data-handle');
      if (handle && this.selected) {
        event.preventDefault();
        this.startTransform(handle, point);
        return;
      }
      const hit = target.closest ? target.closest('[data-el-id]') : null;
      if (hit) {
        event.preventDefault();
        const id = hit.getAttribute('data-el-id');
        if (id !== this.selectionId) this.select(id);
        const el = this.selected;
        if (el) {
          this.drag = {
            type: 'move',
            el,
            start: point,
            tx: el.tx || 0,
            ty: el.ty || 0,
          };
        }
      } else {
        this.select(null);
      }
      return;
    }

    if (tool === 'pen') {
      event.preventDefault();
      this.addPenPoint(point);
      return;
    }

    if (tool === 'brush') {
      event.preventDefault();
      this.startBrush(point);
      return;
    }

    if (tool === 'text') {
      event.preventDefault();
      this.addText(point);
      return;
    }

    if (SHAPE_LABELS[tool]) {
      event.preventDefault();
      this.startShape(tool, point);
      return;
    }

    if (tool === 'eraser') {
      const hit = target.closest ? target.closest('[data-el-id]') : null;
      if (hit) {
        this.deleteElement(hit.getAttribute('data-el-id'));
      }
      return;
    }

    if (tool === 'eyedropper') {
      const hit = target.closest ? target.closest('[data-el-id]') : null;
      if (hit) {
        const el = findElement(this.doc, hit.getAttribute('data-el-id'));
        if (el) {
          this.style.fill = el.fill !== 'none' ? el.fill : this.style.fill;
          this.onSelect(this.selected);
          this.onCommit('pick');
        }
      }
      return;
    }

    if (tool === 'hand' && this.stage) {
      event.preventDefault();
      this.drag = {
        type: 'pan',
        x: event.clientX,
        y: event.clientY,
        left: this.stage.scrollLeft,
        top: this.stage.scrollTop,
      };
      this.svg.style.cursor = 'grabbing';
      return;
    }

    if (tool === 'zoom') {
      this.setZoom(this.zoom * (event.altKey ? 0.8 : 1.25));
      this.onCommit('zoom');
    }
  }

  onPointerMove(event) {
    if (!this.doc) return;
    const point = this.toUser(event);

    if (this.drag) {
      const { drag } = this;
      if (drag.type === 'move') {
        let tx = drag.tx + (point.x - drag.start.x);
        let ty = drag.ty + (point.y - drag.start.y);
        if (this.snap) {
          const bb = this.ensureBBox(drag.el);
          const snappedX = Math.round((bb.x + tx) / this.gridSize) * this.gridSize;
          const snappedY = Math.round((bb.y + ty) / this.gridSize) * this.gridSize;
          tx += snappedX - (bb.x + tx);
          ty += snappedY - (bb.y + ty);
        }
        drag.el.tx = tx;
        drag.el.ty = ty;
        this.updateNodeTransform(drag.el);
        this.drawOverlay();
      } else if (drag.type === 'scale') {
        const dist = Math.hypot(point.x - drag.center.x, point.y - drag.center.y);
        const factor = clamp(dist / (drag.startDist || 1), 0.05, 20);
        drag.el.sx = clamp(drag.sx * factor, 0.05, 20);
        drag.el.sy = clamp(drag.sy * factor, 0.05, 20);
        this.updateNodeTransform(drag.el);
        this.drawOverlay();
      } else if (drag.type === 'rotate') {
        const angle = Math.atan2(point.y - drag.center.y, point.x - drag.center.x);
        let deg = drag.rotation + ((angle - drag.startAngle) * 180) / Math.PI;
        if (event.shiftKey) deg = Math.round(deg / 15) * 15;
        drag.el.rotation = Math.round(deg * 10) / 10;
        this.updateNodeTransform(drag.el);
        this.drawOverlay();
      } else if (drag.type === 'pan' && this.stage) {
        this.stage.scrollLeft = drag.left - (event.clientX - drag.x);
        this.stage.scrollTop = drag.top - (event.clientY - drag.y);
      }
      return;
    }

    if (this.creating) {
      const { el, start, kind } = this.creating;
      el.d = this.shapeD(kind, start.x, start.y, point.x, point.y);
      const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
      if (elNode) elNode.setAttribute('d', el.d);
      return;
    }

    if (this.creatingBrush) {
      const { el, points } = this.creatingBrush;
      const last = points[points.length - 1];
      if (Math.hypot(point.x - last[0], point.y - last[1]) > 1.5) {
        points.push([point.x, point.y]);
        el.d = smooth(points);
        const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
        if (elNode) elNode.setAttribute('d', el.d);
      }
    }
  }

  onPointerUp() {
    if (this.drag) {
      const type = this.drag.type;
      this.drag = null;
      if (this.tool === 'hand') this.svg.style.cursor = 'grab';
      if (type !== 'pan' && type !== 'zoom') this.onCommit(type);
      return;
    }

    if (this.creating) {
      const { el, kind, start } = this.creating;
      this.creating = null;
      this.measure(el);
      const bb = el.bbox || { w: 0, h: 0 };
      const empty = kind === 'line' ? bb.w < 2 && bb.h < 2 : bb.w < 2 || bb.h < 2;
      if (empty) {
        const size = 160;
        el.d = this.shapeD(kind, start.x, start.y, start.x + size, start.y + (kind === 'line' ? 0 : size));
        this.render();
        this.measure(el);
      }
      this.select(el.id);
      this.onCommit('create');
      return;
    }

    if (this.creatingBrush) {
      const { el } = this.creatingBrush;
      this.creatingBrush = null;
      this.measure(el);
      this.select(el.id);
      this.onCommit('create');
    }
  }

  onDoubleClick() {
    if (this.pen) this.finishPen();
  }

  onKey(event) {
    if (!this.doc) return;
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (['input', 'textarea', 'select'].includes(tag)) return;
    if (event.key === 'Enter' && this.pen) this.finishPen();
    if (event.key === 'Escape' && this.pen) this.cancelPen();
  }

  startTransform(handle, point) {
    const el = this.selected;
    const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
    if (!elNode) return;
    const bb = elNode.getBBox();
    const centerLocal = { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 };
    const p = this.svg.createSVGPoint();
    p.x = centerLocal.x;
    p.y = centerLocal.y;
    const center = p.matrixTransform(elNode.getCTM());
    if (handle === 'rotate') {
      this.drag = {
        type: 'rotate',
        el,
        center,
        rotation: el.rotation || 0,
        startAngle: Math.atan2(point.y - center.y, point.x - center.x),
      };
    } else {
      this.drag = {
        type: 'scale',
        el,
        center,
        startDist: Math.max(1, Math.hypot(point.x - center.x, point.y - center.y)),
        sx: el.sx || 1,
        sy: el.sy || 1,
      };
    }
  }

  updateNodeTransform(el) {
    const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
    if (!elNode) return;
    const transform = elementTransform(el);
    if (transform) elNode.setAttribute('transform', transform);
    else elNode.removeAttribute('transform');
  }

  // -------------------------------------------------------------------------
  // Element creation
  // -------------------------------------------------------------------------

  addElement(partial, { select = true, commit = true } = {}) {
    const el = makeElement(partial);
    this.activeLayer().elements.push(el);
    this.render();
    this.measure(el);
    if (select) this.select(el.id);
    if (commit) this.onCommit('add');
    return el;
  }

  startShape(kind, start) {
    const isLine = kind === 'line';
    const strokeOnly = isLine;
    const base = makeElement({
      name: SHAPE_LABELS[kind] || 'Forma',
      d: this.shapeD(kind, start.x, start.y, start.x + 1, start.y + 1),
      fill: strokeOnly ? 'none' : this.style.fill,
      stroke: strokeOnly ? this.strokeStyle().stroke : this.style.stroke,
      strokeWidth: this.style.strokeWidth,
      dash: this.style.dash,
      linecap: this.style.linecap,
      linejoin: this.style.linejoin,
      opacity: this.style.opacity,
      fx: this.style.fx,
    });
    this.activeLayer().elements.push(base);
    this.render();
    this.measure(base);
    this.creating = { el: base, start, kind };
    this.select(base.id);
  }

  addText(point) {
    const el = makeElement({
      type: 'text',
      name: 'Texto',
      text: 'Texto',
      x: point.x,
      y: point.y,
      fontSize: 32,
      fill: this.style.fill === 'none' ? '#1F1D1A' : this.style.fill,
      stroke: 'none',
      opacity: this.style.opacity,
    });
    this.activeLayer().elements.push(el);
    this.render();
    this.measure(el);
    this.select(el.id);
    this.onCommit('create');
    this.onTextCreated(el);
  }

  startBrush(point) {
    const el = makeElement({
      name: 'Pincel',
      d: `M ${point.x} ${point.y}`,
      fill: 'none',
      stroke: this.strokeStyle().stroke,
      strokeWidth: Math.max(2, this.style.strokeWidth),
      dash: this.style.dash,
      linecap: 'round',
      linejoin: 'round',
      opacity: this.style.opacity,
      fx: this.style.fx,
    });
    this.activeLayer().elements.push(el);
    this.render();
    this.creatingBrush = { el, points: [[point.x, point.y]] };
  }

  addPenPoint(point) {
    if (!this.pen) {
      const el = makeElement({
        name: 'Trazado Bézier',
        d: `M ${point.x} ${point.y}`,
        fill: 'none',
        stroke: this.strokeStyle().stroke,
        strokeWidth: this.style.strokeWidth,
        linecap: 'round',
        linejoin: 'round',
        opacity: this.style.opacity,
        fx: this.style.fx,
      });
      this.activeLayer().elements.push(el);
      this.render();
      this.pen = { el, points: [[point.x, point.y]] };
      this.onHint('pen');
      return;
    }
    this.pen.points.push([point.x, point.y]);
    this.updatePenPath();
  }

  updatePenPath() {
    if (!this.pen) return;
    const { el, points } = this.pen;
    el.d = points.length < 3 ? poly(points, false) : smooth(points);
    const elNode = this.svg.querySelector(`[data-el-id="${el.id}"]`);
    if (elNode) elNode.setAttribute('d', el.d);
  }

  finishPen() {
    if (!this.pen) return;
    const { el, points } = this.pen;
    this.pen = null;
    if (points.length < 2) {
      this.deleteElement(el.id, { commit: false });
      return;
    }
    this.render();
    this.measure(el);
    this.select(el.id);
    this.onCommit('create');
    this.onHint('select');
  }

  cancelPen() {
    if (!this.pen) return;
    const { el } = this.pen;
    this.pen = null;
    this.deleteElement(el.id, { commit: false });
  }

  // -------------------------------------------------------------------------
  // Editing
  // -------------------------------------------------------------------------

  deleteElement(id, { commit = true } = {}) {
    const layer = layerOf(this.doc, id);
    if (!layer) return;
    layer.elements = layer.elements.filter((el) => el.id !== id);
    if (this.selectionId === id) this.selectionId = null;
    this.render();
    this.onSelect(this.selected);
    if (commit) this.onCommit('delete');
  }

  deleteSelected() {
    if (this.selectionId) this.deleteElement(this.selectionId);
  }

  duplicateSelected() {
    const el = this.selected;
    if (!el) return;
    const clone = JSON.parse(JSON.stringify(el));
    delete clone.id;
    delete clone.bbox;
    const copy = makeElement({
      ...clone,
      name: `${el.name} copia`,
      tx: (el.tx || 0) + 20,
      ty: (el.ty || 0) + 20,
    });
    this.activeLayer().elements.push(copy);
    this.render();
    this.measure(copy);
    this.select(copy.id);
    this.onCommit('duplicate');
  }

  updateStyle(patch, commit = true) {
    const el = this.selected;
    if (el) {
      Object.assign(el, patch);
      this.render();
      if (commit) this.onCommit('style');
    } else {
      Object.assign(this.style, patch);
      this.onSelect(null);
    }
  }

  commit() {
    this.onCommit('style');
  }

  setActiveLayer(index) {
    this.doc.activeLayer = clamp(index, 0, this.doc.layers.length - 1);
    this.render();
  }

  toggleLayer(index) {
    const layer = this.doc.layers[index];
    if (!layer) return;
    layer.visible = !layer.visible;
    this.render();
    this.onCommit('layer');
  }

  addLayer() {
    const layer = { id: `l${Date.now()}`, name: `Capa ${this.doc.layers.length + 1}`, visible: true, elements: [] };
    this.doc.layers.splice(this.doc.layers.length - 1, 0, layer);
    this.doc.activeLayer = this.doc.layers.indexOf(layer);
    this.render();
    this.onCommit('layer');
  }

  selectLayerElement(index) {
    const el = this.activeLayer().elements[index];
    if (el) this.select(el.id);
  }
}
