// GentMasterPro — application shell: start screen, editor wiring and panels.

import {
  createDoc, makeElement, downloadSVG, parseSVG,
  loadRecent, saveRecentDoc, loadStoredDoc, removeRecent,
  autosave, loadAutosave, FX_LIST,
} from './doc.js';
import { CanvasView } from './canvas.js';
import { TEMPLATES, GENERATORS, generateFromPrompt } from './generators.js';
import { SAMPLE_FILES, buildSample } from './samples.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const ICONS = {
  cursor: '<path d="M5 3l14 8-6 1.6L10.6 19z"/>',
  pen: '<path d="M3 21l3-1 12-12-2-2L4 18z"/><path d="M14 6l2 2"/>',
  brush: '<path d="M4 20c3 0 4-2 4-4 0-1.6-1.3-2.5-2.5-2.5S3 14.7 3 16c0 1.5-1 2-1 2s2 2 2 2z"/><path d="M9 14L20 3"/>',
  rect: '<rect x="3" y="4" width="18" height="16" rx="1"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
  triangle: '<path d="M12 3l9 17H3z"/>',
  polygon: '<path d="M12 2l9 5.2v9.6L12 22l-9-5.2V7.2z"/>',
  star: '<path d="M12 2l3 6.6 7 .8-5.2 4.7 1.5 6.9L12 17.6 5.7 21l1.5-6.9L2 9.4l7-.8z"/>',
  rhombus: '<path d="M12 2l9 10-9 10-9-10z"/>',
  line: '<line x1="4" y1="20" x2="20" y2="4"/>',
  text: '<path d="M4 6h16M12 6v14"/>',
  eraser: '<path d="M4 15l7-7 6 6-7 7H6z"/><path d="M11 8l5-5 6 6-5 5"/>',
  dropper: '<path d="M3 21l2-6 8-8 4 4-8 8z"/><path d="M14 5l5 5"/>',
  hand: '<path d="M7 11V6a1.5 1.5 0 013 0v5M10 11V5a1.5 1.5 0 013 0v6M13 11V6a1.5 1.5 0 013 0v6M16 11V8a1.5 1.5 0 013 0v6a6 6 0 01-6 6h-2a7 7 0 01-7-7v-3a1.5 1.5 0 013 0v3"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  sparkles: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14L2.4 12.5a.5.5 0 0 1 0-1L8.5 10A2 2 0 0 0 9.9 8.5l1.6-6.1a.5.5 0 0 1 1 0L14 8.5a2 2 0 0 0 1.5 1.4l6.1 1.6a.5.5 0 0 1 0 1L15.5 14a2 2 0 0 0-1.5 1.5l-1.6 6.1a.5.5 0 0 1-1 0z"/>',
  cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M3 7l9 5 9-5"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
};

const icon = (name, size = 18) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

const escapeHtml = (value) =>
  String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------

const startScreen = $('#startScreen');
const editorScreen = $('#editorScreen');
const templateGrid = $('#templateGrid');
const recentList = $('#recentList');
const newDocBtn = $('#newDocBtn');
const openFileBtn = $('#openFileBtn');
const openFileInput = $('#openFileInput');
const bootFill = $('#bootFill');
const bootPct = $('#bootPct');
const bootMsg = $('#bootMsg');
const pixelArtBtn = $('#pixelArtBtn');
const manualBtn = $('#manualBtn');
const manualDialog = $('#manualDialog');
const closeManual = $('#closeManual');
const toastEl = $('#toast');

const docName = $('#docName');
const exportBtn = $('#exportBtn');
const gridBtn = $('#gridBtn');
const snapBtn = $('#snapBtn');
const gridSize = $('#gridSize');
const zoomRange = $('#zoomRange');
const zoomLabel = $('#zoomLabel');
const zoomInBtn = $('#zoomInBtn');
const zoomOutBtn = $('#zoomOutBtn');
const zoomFitBtn = $('#zoomFitBtn');
const colorModeBtn = $('#colorModeBtn');
const undoBtn = $('#undoBtn');
const redoBtn = $('#redoBtn');
const sidebarToggle = $('#sidebarToggle');
const sidebar = $('#sidebar');
const toolRail = $('#toolRail');
const drawer = $('#drawer');
const hintBar = $('#hintBar');
const stage = $('#stage');

const layerList = $('#layerList');
const addLayerBtn = $('#addLayerBtn');
const propsEmpty = $('#propsEmpty');
const propsBody = $('#propsBody');
const propName = $('#propName');
const propX = $('#propX');
const propY = $('#propY');
const propW = $('#propW');
const propH = $('#propH');
const propRot = $('#propRot');
const propOpacity = $('#propOpacity');
const propTextWrap = $('#propTextWrap');
const propText = $('#propText');
const dupBtn = $('#dupBtn');
const delBtn = $('#delBtn');

const strokeWidth = $('#strokeWidth');
const strokeWidthOut = $('#strokeWidthOut');
const dashRow = $('#dashRow');
const capRow = $('#capRow');
const joinRow = $('#joinRow');
const fillSwatch = $('#fillSwatch');
const strokeSwatch = $('#strokeSwatch');
const targetFill = $('#targetFill');
const targetStroke = $('#targetStroke');
const swapColors = $('#swapColors');
const resetColors = $('#resetColors');
const colorModeRow = $('#colorModeRow');
const hslControls = $('#hslControls');
const rgbControls = $('#rgbControls');
const hue = $('#hue');
const sat = $('#sat');
const light = $('#light');
const hueOut = $('#hueOut');
const satOut = $('#satOut');
const lightOut = $('#lightOut');
const red = $('#red');
const green = $('#green');
const blue = $('#blue');
const redOut = $('#redOut');
const greenOut = $('#greenOut');
const blueOut = $('#blueOut');
const hexInput = $('#hexInput');
const palette = $('#palette');
const fxGrid = $('#fxGrid');
const aiPrompt = $('#aiPrompt');
const aiChips = $('#aiChips');
const aiBtn = $('#aiBtn');

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const state = {
  doc: null,
  history: [],
  index: -1,
  colorTarget: 'fill',
  colorMode: 'hsl',
  drawerTab: 'design',
};

const HINTS = {
  select: 'Seleccionar: clic para elegir · arrastra para mover · V',
  pen: 'Pluma Bézier: clic para añadir puntos · doble clic o Enter para terminar',
  brush: 'Pincel: arrastra para dibujar un trazo libre · K',
  rect: 'Rectángulo: arrastra en el lienzo · R',
  ellipse: 'Elipse: arrastra en el lienzo · E',
  triangle: 'Triángulo: arrastra en el lienzo · T',
  polygon: 'Polígono: arrastra para definir el radio · 6',
  star: 'Estrella: arrastra para definir el radio · *',
  rhombus: 'Rombo: arrastra en el lienzo · D',
  line: 'Línea: arrastra de un punto a otro · L',
  text: 'Texto: haz clic para insertar y edita el contenido en Propiedades · A',
  eraser: 'Borrador: clic sobre un elemento para eliminarlo · X',
  eyedropper: 'Cuentagotas: clic sobre un elemento para tomar su relleno · I',
  hand: 'Mano: arrastra para desplazar el lienzo · H',
  zoom: 'Zoom: clic para acercar · Alt+clic para alejar · Z',
};

const canvas = new CanvasView($('#canvas'), {
  stage,
  onCommit: () => {
    pushHistory();
    refreshLayers();
    refreshProps();
  },
  onSelect: () => {
    refreshProps();
    refreshLayers();
    refreshColorUI();
    refreshFX();
  },
  onHint: (tool) => {
    hintBar.textContent = HINTS[tool] || HINTS.select;
  },
  onTextCreated: () => {
    refreshProps();
    if (!propTextWrap.hidden) {
      propText.focus();
      propText.select();
    }
  },
});

// ---------------------------------------------------------------------------
// Boot animation
// ---------------------------------------------------------------------------

const BOOT_MESSAGES = [
  'Activando curvas Lissajous…',
  'Calibrando snap de precisión…',
  'Indexando formas 50D…',
  'Preparando generador IA…',
  'Listo · 50D Shape Factory en línea',
];

let bootProgress = 0;
let bootStep = 0;
const bootTimer = setInterval(() => {
  bootProgress = Math.min(100, bootProgress + 6 + Math.random() * 12);
  bootFill.style.width = `${bootProgress}%`;
  bootPct.textContent = `${Math.floor(bootProgress)}%`;
  if (bootProgress > bootStep * 25 && bootStep < BOOT_MESSAGES.length - 1) {
    bootStep += 1;
    bootMsg.textContent = BOOT_MESSAGES[bootStep];
  }
  if (bootProgress >= 100) {
    clearInterval(bootTimer);
    bootFill.style.width = '100%';
    bootPct.textContent = '100%';
    bootMsg.textContent = BOOT_MESSAGES[BOOT_MESSAGES.length - 1];
    newDocBtn.disabled = false;
    openFileBtn.disabled = false;
  }
}, 85);

// ---------------------------------------------------------------------------
// Start screen
// ---------------------------------------------------------------------------

function renderTemplates() {
  templateGrid.innerHTML = '';
  TEMPLATES.forEach((template) => {
    const scale = 66 / Math.max(template.w, template.h);
    const width = Math.max(18, Math.round(template.w * scale));
    const height = Math.max(18, Math.round(template.h * scale));
    const button = document.createElement('button');
    button.className = 'template';
    button.type = 'button';
    button.innerHTML = `
      <div class="template-preview">
        <span class="template-shape" style="width:${width}px;height:${height}px">${width > 46 ? `${template.w} × ${template.h}` : ''}</span>
      </div>
      <span class="template-label">${template.label}</span>`;
    button.addEventListener('click', () => newDocument(template));
    templateGrid.appendChild(button);
  });
}

function formatDate(date) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: '2-digit' });
}

function formatSize(bytes) {
  if (!bytes) return '—';
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function getRecentEntries() {
  const stored = loadRecent();
  const auto = loadAutosave();
  const entries = [];
  if (auto && !stored.some((item) => item.id === auto.doc.id)) {
    entries.push({
      key: 'auto',
      auto: true,
      name: `Autoguardado · ${auto.doc.name}`,
      date: new Date(auto.at).toISOString(),
      size: JSON.stringify(auto.doc).length,
      doc: auto.doc,
    });
  }
  stored.forEach((item) => entries.push({ ...item, stored: true }));
  if (!entries.length) {
    return SAMPLE_FILES.map((file) => ({ ...file, sample: true }));
  }
  return entries;
}

function renderRecent() {
  recentList.innerHTML = '';
  const entries = getRecentEntries();
  if (!entries.length) {
    recentList.innerHTML = '<p class="recent-empty">Todavía no hay archivos. Crea un documento nuevo.</p>';
    return;
  }
  entries.forEach((entry) => {
    const row = document.createElement('button');
    row.className = 'recent-item';
    row.type = 'button';
    row.innerHTML = `
      <span class="recent-icon">${icon('doc', 26)}</span>
      <span>
        <span class="recent-name">${escapeHtml(entry.name)}</span>
        <span class="recent-meta">${formatDate(entry.date)} · ${formatSize(entry.size)}</span>
      </span>
      ${entry.stored ? '<span class="recent-del" title="Quitar de recientes">×</span>' : '<span></span>'}`;
    row.addEventListener('click', () => openRecentEntry(entry));
    const remove = row.querySelector('.recent-del');
    if (remove) {
      remove.addEventListener('click', (event) => {
        event.stopPropagation();
        removeRecent(entry.id);
        renderRecent();
      });
    }
    recentList.appendChild(row);
  });
}

function openRecentEntry(entry) {
  try {
    if (entry.sample) {
      openDocument(buildSample(entry.key));
      return;
    }
    if (entry.auto) {
      const auto = loadAutosave();
      if (auto) openDocument(auto.doc);
      return;
    }
    const doc = loadStoredDoc(entry.id);
    if (doc) openDocument(doc);
    else toast('No se pudo abrir el archivo');
  } catch {
    toast('No se pudo abrir el archivo');
  }
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

function openDocument(doc) {
  state.doc = doc;
  startScreen.hidden = true;
  editorScreen.hidden = false;
  document.body.classList.add('editing');
  docName.value = doc.name;
  state.history = [JSON.stringify(doc)];
  state.index = 0;
  canvas.setDoc(doc);
  refreshAll();
  updateZoomUI();
  requestAnimationFrame(() => {
    canvas.fit();
    updateZoomUI();
    refreshAll();
  });
}

function newDocument(template) {
  openDocument(
    createDoc({
      name: template ? `${template.label.toLowerCase().replace(/\s+/g, '-')}.svg` : 'sin-titulo.svg',
      width: template ? template.w : 800,
      height: template ? template.h : 600,
    })
  );
}

function goHome() {
  if (state.doc) autosave(state.doc);
  editorScreen.hidden = true;
  startScreen.hidden = false;
  document.body.classList.remove('editing');
  sidebar.classList.remove('open');
  drawer.hidden = true;
  closeMenus();
  renderRecent();
}

function pushHistory() {
  if (!state.doc) return;
  const json = JSON.stringify(state.doc);
  if (state.history[state.index] === json) {
    autosave(state.doc);
    updateHistoryButtons();
    return;
  }
  state.history = state.history.slice(0, state.index + 1);
  state.history.push(json);
  if (state.history.length > 80) state.history.shift();
  state.index = state.history.length - 1;
  autosave(state.doc);
  updateHistoryButtons();
}

function undo() {
  if (state.index <= 0) return;
  state.index -= 1;
  state.doc = JSON.parse(state.history[state.index]);
  canvas.setDoc(state.doc);
  autosave(state.doc);
  refreshAll();
}

function redo() {
  if (state.index >= state.history.length - 1) return;
  state.index += 1;
  state.doc = JSON.parse(state.history[state.index]);
  canvas.setDoc(state.doc);
  autosave(state.doc);
  refreshAll();
}

function updateHistoryButtons() {
  undoBtn.disabled = state.index <= 0;
  redoBtn.disabled = state.index >= state.history.length - 1;
  undoBtn.style.opacity = undoBtn.disabled ? 0.35 : 1;
  redoBtn.style.opacity = redoBtn.disabled ? 0.35 : 1;
}

function saveDoc() {
  if (!state.doc) return;
  saveRecentDoc(state.doc);
  autosave(state.doc);
  toast('Documento guardado en este navegador');
}

function exportDoc() {
  if (!state.doc) return;
  const name = docName.value.trim() || 'diseno.svg';
  state.doc.name = /\.svg$/i.test(name) ? name : `${name}.svg`;
  downloadSVG(state.doc);
  saveRecentDoc(state.doc);
  toast('SVG exportado');
}

function importFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const doc = parseSVG(String(reader.result), file.name);
      openDocument(doc);
      toast(`“${file.name}” importado`);
    } catch (error) {
      toast(error.message || 'No se pudo importar el SVG');
    }
  };
  reader.readAsText(file);
}

// ---------------------------------------------------------------------------
// Layers panel
// ---------------------------------------------------------------------------

function refreshLayers() {
  if (!state.doc) return;
  layerList.innerHTML = '';
  state.doc.layers.forEach((layer, index) => {
    const row = document.createElement('div');
    row.className = `layer-row${index === state.doc.activeLayer ? ' active' : ''}`;
    row.innerHTML = `
      <button class="layer-eye" type="button" title="${layer.visible ? 'Ocultar' : 'Mostrar'} capa">${layer.visible ? '◉' : '○'}</button>
      <span class="layer-name">${escapeHtml(layer.name)}</span>
      <span class="layer-count">${layer.elements.length}</span>`;
    row.querySelector('.layer-name').addEventListener('click', () => {
      canvas.setActiveLayer(index);
      refreshLayers();
      refreshProps();
    });
    row.querySelector('.layer-eye').addEventListener('click', (event) => {
      event.stopPropagation();
      canvas.toggleLayer(index);
      refreshLayers();
    });
    layerList.appendChild(row);

    if (index === state.doc.activeLayer && layer.elements.length) {
      const wrap = document.createElement('div');
      wrap.className = 'layer-elements';
      layer.elements.forEach((el) => {
        const item = document.createElement('button');
        item.className = `layer-element${el.id === canvas.selectionId ? ' active' : ''}`;
        item.type = 'button';
        item.innerHTML = `<i style="background:${el.fill !== 'none' ? escapeHtml(el.fill) : 'transparent'};${el.stroke !== 'none' ? `border-color:${escapeHtml(el.stroke)}` : ''}"></i><span>${escapeHtml(el.name)}</span>`;
        item.addEventListener('click', () => canvas.select(el.id));
        wrap.appendChild(item);
      });
      layerList.appendChild(wrap);
    }
  });
}

// ---------------------------------------------------------------------------
// Properties panel
// ---------------------------------------------------------------------------

function setVal(input, value) {
  if (document.activeElement === input) return;
  input.value = value;
}

function refreshProps() {
  const el = canvas.selected;
  propsEmpty.hidden = Boolean(el);
  propsBody.hidden = !el;
  refreshStrokeUI();
  if (!el) return;
  const bounds = canvas.selectionBounds();
  setVal(propName, el.name);
  if (bounds) {
    setVal(propX, Math.round(bounds.x));
    setVal(propY, Math.round(bounds.y));
    setVal(propW, Math.max(1, Math.round(bounds.w)));
    setVal(propH, Math.max(1, Math.round(bounds.h)));
  }
  setVal(propRot, Math.round(el.rotation || 0));
  setVal(propOpacity, Math.round((el.opacity ?? 1) * 100));
  propTextWrap.hidden = el.type !== 'text';
  if (el.type === 'text') setVal(propText, el.text || '');
  refreshStrokeUI();
}

function refreshStrokeUI() {
  const el = canvas.selected;
  const style = el || canvas.style;
  setVal(strokeWidth, style.strokeWidth ?? 2);
  strokeWidthOut.textContent = `${style.strokeWidth ?? 2} px`;
  $$('.seg', dashRow).forEach((b) => b.classList.toggle('active', (b.dataset.dash || '') === (style.dash || '')));
  $$('.seg', capRow).forEach((b) => b.classList.toggle('active', b.dataset.cap === (style.linecap || 'round')));
  $$('.seg', joinRow).forEach((b) => b.classList.toggle('active', b.dataset.join === (style.linejoin || 'round')));
}

function bindProps() {
  propName.addEventListener('change', () => {
    const el = canvas.selected;
    if (!el) return;
    el.name = propName.value.trim() || 'Forma';
    refreshLayers();
    pushHistory();
  });

  propX.addEventListener('change', () => {
    const el = canvas.selected;
    const bounds = canvas.selectionBounds();
    if (!el || !bounds) return;
    el.tx = (el.tx || 0) + (parseFloat(propX.value) - bounds.x);
    canvas.render();
    canvas.commit();
  });
  propY.addEventListener('change', () => {
    const el = canvas.selected;
    const bounds = canvas.selectionBounds();
    if (!el || !bounds) return;
    el.ty = (el.ty || 0) + (parseFloat(propY.value) - bounds.y);
    canvas.render();
    canvas.commit();
  });
  propW.addEventListener('change', () => {
    const el = canvas.selected;
    const bounds = canvas.selectionBounds();
    if (!el || !bounds || bounds.w <= 0) return;
    el.sx = Math.max(0.02, (el.sx || 1) * (Math.max(1, parseFloat(propW.value)) / bounds.w));
    canvas.render();
    canvas.commit();
  });
  propH.addEventListener('change', () => {
    const el = canvas.selected;
    const bounds = canvas.selectionBounds();
    if (!el || !bounds || bounds.h <= 0) return;
    el.sy = Math.max(0.02, (el.sy || 1) * (Math.max(1, parseFloat(propH.value)) / bounds.h));
    canvas.render();
    canvas.commit();
  });
  propRot.addEventListener('change', () => {
    const el = canvas.selected;
    if (!el) return;
    el.rotation = parseFloat(propRot.value) || 0;
    canvas.render();
    canvas.commit();
  });
  propOpacity.addEventListener('input', () => {
    const el = canvas.selected;
    if (!el) return;
    el.opacity = Math.max(0, Math.min(1, parseFloat(propOpacity.value) / 100));
    canvas.render();
  });
  propOpacity.addEventListener('change', () => canvas.commit());
  propText.addEventListener('input', () => {
    const el = canvas.selected;
    if (!el || el.type !== 'text') return;
    el.text = propText.value;
    canvas.render();
  });
  propText.addEventListener('change', () => canvas.commit());

  dupBtn.addEventListener('click', () => canvas.duplicateSelected());
  delBtn.addEventListener('click', () => canvas.deleteSelected());
}

// ---------------------------------------------------------------------------
// Stroke panel
// ---------------------------------------------------------------------------

function bindStroke() {
  strokeWidth.addEventListener('input', () => {
    const value = Number(strokeWidth.value);
    strokeWidthOut.textContent = `${value} px`;
    canvas.updateStyle({ strokeWidth: value }, false);
  });
  strokeWidth.addEventListener('change', () => canvas.commit());

  $$('.seg', dashRow).forEach((button) => {
    button.addEventListener('click', () => {
      $$('.seg', dashRow).forEach((b) => b.classList.remove('active'));
      button.classList.add('active');
      canvas.updateStyle({ dash: button.dataset.dash || '' });
    });
  });
  $$('.seg', capRow).forEach((button) => {
    button.addEventListener('click', () => {
      $$('.seg', capRow).forEach((b) => b.classList.remove('active'));
      button.classList.add('active');
      canvas.updateStyle({ linecap: button.dataset.cap });
    });
  });
  $$('.seg', joinRow).forEach((button) => {
    button.addEventListener('click', () => {
      $$('.seg', joinRow).forEach((b) => b.classList.remove('active'));
      button.classList.add('active');
      canvas.updateStyle({ linejoin: button.dataset.join });
    });
  });
}

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------

function hexToRgb(hex) {
  let value = String(hex || '').replace('#', '').trim();
  if (value.length === 3) value = value.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(value)) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

function rgbToHex(r, g, b) {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl(r, g, b) {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s, l };
}

function hslToRgb(h, s, l) {
  const hh = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const convert = (t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: Math.round(convert(hh + 1 / 3) * 255),
    g: Math.round(convert(hh) * 255),
    b: Math.round(convert(hh - 1 / 3) * 255),
  };
}

function currentColor() {
  const el = canvas.selected;
  const style = el || canvas.style;
  const value = state.colorTarget === 'fill' ? style.fill : style.stroke;
  return value && value !== 'none' ? value : '#1F1D1A';
}

function paintSwatch(button, color) {
  if (!color || color === 'none') {
    button.style.background = 'repeating-linear-gradient(45deg, #eee 0 5px, #fff 5px 10px)';
  } else {
    button.style.background = color;
  }
}

function refreshColorUI() {
  const el = canvas.selected;
  const style = el || canvas.style;
  paintSwatch(fillSwatch, style.fill);
  paintSwatch(strokeSwatch, style.stroke);

  const hex = currentColor();
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  if (document.activeElement !== hexInput) hexInput.value = hex;

  setVal(hue, Math.round(hsl.h));
  setVal(sat, Math.round(hsl.s * 100));
  setVal(light, Math.round(hsl.l * 100));
  hueOut.textContent = Math.round(hsl.h);
  satOut.textContent = `${Math.round(hsl.s * 100)}%`;
  lightOut.textContent = `${Math.round(hsl.l * 100)}%`;

  setVal(red, rgb.r);
  setVal(green, rgb.g);
  setVal(blue, rgb.b);
  redOut.textContent = rgb.r;
  greenOut.textContent = rgb.g;
  blueOut.textContent = rgb.b;
}

function applyColor(hex, commit = true) {
  const patch = state.colorTarget === 'fill' ? { fill: hex } : { stroke: hex };
  canvas.updateStyle(patch, false);
  paintSwatch(fillSwatch, (canvas.selected || canvas.style).fill);
  paintSwatch(strokeSwatch, (canvas.selected || canvas.style).stroke);
  if (document.activeElement !== hexInput) hexInput.value = hex;
  if (commit) canvas.commit();
}

function setColorMode(mode) {
  state.colorMode = mode;
  hslControls.hidden = mode !== 'hsl';
  rgbControls.hidden = mode !== 'rgb';
  $$('.seg', colorModeRow).forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  colorModeBtn.textContent = mode.toUpperCase();
}

function bindColor() {
  targetFill.addEventListener('click', () => {
    state.colorTarget = 'fill';
    targetFill.classList.add('active');
    targetStroke.classList.remove('active');
    refreshColorUI();
  });
  targetStroke.addEventListener('click', () => {
    state.colorTarget = 'stroke';
    targetStroke.classList.add('active');
    targetFill.classList.remove('active');
    refreshColorUI();
  });

  fillSwatch.addEventListener('click', () => targetFill.click());
  strokeSwatch.addEventListener('click', () => targetStroke.click());

  swapColors.addEventListener('click', () => {
    const style = canvas.selected || canvas.style;
    const fill = style.fill;
    const stroke = style.stroke === 'none' ? '#1F1D1A' : style.stroke;
    canvas.updateStyle({ fill: stroke, stroke: fill === 'none' ? 'none' : fill });
    refreshColorUI();
  });
  resetColors.addEventListener('click', () => {
    canvas.updateStyle({ fill: '#E4472B', stroke: 'none' });
    refreshColorUI();
  });

  $$('.seg', colorModeRow).forEach((button) => {
    button.addEventListener('click', () => setColorMode(button.dataset.mode));
  });

  const fromHsl = () => {
    const rgb = hslToRgb(Number(hue.value), Number(sat.value) / 100, Number(light.value) / 100);
    hueOut.textContent = hue.value;
    satOut.textContent = `${sat.value}%`;
    lightOut.textContent = `${light.value}%`;
    applyColor(rgbToHex(rgb.r, rgb.g, rgb.b), false);
  };
  const fromRgb = () => {
    redOut.textContent = red.value;
    greenOut.textContent = green.value;
    blueOut.textContent = blue.value;
    applyColor(rgbToHex(Number(red.value), Number(green.value), Number(blue.value)), false);
  };
  [hue, sat, light].forEach((input) => {
    input.addEventListener('input', fromHsl);
    input.addEventListener('change', () => canvas.commit());
  });
  [red, green, blue].forEach((input) => {
    input.addEventListener('input', fromRgb);
    input.addEventListener('change', () => canvas.commit());
  });

  hexInput.addEventListener('change', () => {
    const value = hexInput.value.trim();
    const normalized = value.startsWith('#') ? value : `#${value}`;
    if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(normalized)) {
      applyColor(normalized.toUpperCase(), true);
      refreshColorUI();
    } else {
      refreshColorUI();
      toast('Color hexadecimal no válido');
    }
  });

  const swatches = [
    '#1F1D1A', '#6B665C', '#A39E92', '#DAD4C8', '#FBFAF7', '#E4472B', '#F08A5D', '#F2C14E',
    '#8FBF6A', '#4F9D8A', '#3E7CB1', '#5C5A8C', '#B85C8A', '#7A4E3A', '#C0392B', '#E67E22',
    '#F1C40F', '#2ECC71', '#1ABC9C', '#3498DB', '#9B59B6', '#E84393', '#34495E', '#000000',
  ];
  palette.innerHTML = '';
  swatches.forEach((color) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.background = color;
    button.title = color;
    button.addEventListener('click', () => applyColor(color, true));
    palette.appendChild(button);
  });
}

// ---------------------------------------------------------------------------
// Shape factory / AI
// ---------------------------------------------------------------------------

function refreshFX() {
  const style = canvas.selected || canvas.style;
  $$('.fx-btn', fxGrid).forEach((button) => {
    button.classList.toggle('active', button.dataset.fx === (style.fx || 'normal'));
  });
}

function buildFX() {
  fxGrid.innerHTML = '';
  FX_LIST.forEach((fx) => {
    const button = document.createElement('button');
    button.className = 'fx-btn';
    button.type = 'button';
    button.dataset.fx = fx.id;
    button.textContent = fx.label;
    button.addEventListener('click', () => {
      canvas.updateStyle({ fx: fx.id });
      refreshFX();
    });
    fxGrid.appendChild(button);
  });
  refreshFX();
}

const AI_CHIPS = [
  'Vector realista 3D',
  'Logo minimalista neon',
  'Icono cyberpunk hexagonal',
  'Geometría 3D futurista',
  'Símbolo abstracto vectorial',
  'Patrón de cuadrícula técnica',
];

function buildAI() {
  aiChips.innerHTML = '';
  AI_CHIPS.forEach((text) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', () => {
      aiPrompt.value = text;
    });
    aiChips.appendChild(button);
  });

  aiBtn.addEventListener('click', () => {
    if (!state.doc) return;
    const prompt = aiPrompt.value.trim() || 'símbolo abstracto vectorial';
    const parts = generateFromPrompt(prompt, state.doc.width, state.doc.height);
    parts.forEach((part) => canvas.addElement(part, { select: false, commit: false }));
    const layer = canvas.activeLayer();
    const last = layer.elements[layer.elements.length - 1];
    if (last) canvas.select(last.id);
    canvas.commit();
    toast('Vector generado y añadido a la capa activa');
  });
}

// ---------------------------------------------------------------------------
// Tool rail and drawer
// ---------------------------------------------------------------------------

const TOOLS = [
  ['select', 'Seleccionar', 'V', 'cursor'],
  ['pen', 'Pluma Bézier', 'P', 'pen'],
  ['brush', 'Pincel', 'K', 'brush'],
  ['rect', 'Rectángulo 2D', 'R', 'rect'],
  ['ellipse', 'Elipse 2D', 'E', 'ellipse'],
  ['triangle', 'Triángulo 2D', 'T', 'triangle'],
  ['polygon', 'Polígono 2D', '6', 'polygon'],
  ['star', 'Estrella 2D', '*', 'star'],
  ['rhombus', 'Rombo 2D', 'D', 'rhombus'],
  ['line', 'Línea recta', 'L', 'line'],
  ['text', 'Texto', 'A', 'text'],
  ['eraser', 'Borrador', 'X', 'eraser'],
  ['eyedropper', 'Cuentagotas', 'I', 'dropper'],
];

const SHAPE_TOOLS = TOOLS.filter(([id]) => ['rect', 'ellipse', 'triangle', 'polygon', 'star', 'rhombus', 'line', 'text'].includes(id));

function setTool(tool) {
  canvas.setTool(tool);
  $$('.rail-btn[data-tool]').forEach((button) => {
    button.classList.toggle('active', button.dataset.tool === tool);
  });
  $$('.rail-btn[data-drawer]').forEach((button) => {
    button.classList.toggle('active', !drawer.hidden && button.dataset.drawer === state.drawerTab);
  });
  hintBar.textContent = HINTS[tool] || HINTS.select;
}

function buildRail() {
  toolRail.innerHTML = '';
  TOOLS.forEach(([id, label, key, iconName]) => {
    const button = document.createElement('button');
    button.className = `rail-btn${id === 'select' ? ' active' : ''}`;
    button.type = 'button';
    button.dataset.tool = id;
    button.title = `${label} · ${key}`;
    button.innerHTML = icon(iconName);
    button.addEventListener('click', () => setTool(id));
    toolRail.appendChild(button);
  });

  toolRail.appendChild(Object.assign(document.createElement('div'), { className: 'rail-sep' }));

  [
    ['shapes', 'Formas', 'grid'],
    ['design', 'Generadores de diseño', 'sparkles'],
    ['nd', 'Formas ND', 'cube'],
  ].forEach(([tab, label, iconName]) => {
    const button = document.createElement('button');
    button.className = 'rail-btn';
    button.type = 'button';
    button.dataset.drawer = tab;
    button.title = label;
    button.innerHTML = icon(iconName);
    button.addEventListener('click', () => {
      if (!drawer.hidden && state.drawerTab === tab) {
        drawer.hidden = true;
      } else {
        state.drawerTab = tab;
        drawer.hidden = false;
        renderDrawer();
      }
      setTool(canvas.tool);
    });
    toolRail.appendChild(button);
  });

  toolRail.appendChild(Object.assign(document.createElement('div'), { className: 'rail-sep' }));

  [
    ['hand', 'Mano / Panorama', 'H', 'hand'],
    ['zoom', 'Zoom', 'Z', 'zoom'],
  ].forEach(([id, label, key, iconName]) => {
    const button = document.createElement('button');
    button.className = 'rail-btn';
    button.type = 'button';
    button.dataset.tool = id;
    button.title = `${label} · ${key}`;
    button.innerHTML = icon(iconName);
    button.addEventListener('click', () => setTool(id));
    toolRail.appendChild(button);
  });
}

function renderDrawer() {
  const tabs = [
    ['shapes', 'Formas'],
    ['design', 'Diseño'],
    ['nd', 'ND'],
  ];
  drawer.innerHTML = `
    <div class="drawer-tabs">${tabs
      .map(([id, label]) => `<button class="drawer-tab${id === state.drawerTab ? ' active' : ''}" data-tab="${id}" type="button">${label}</button>`)
      .join('')}</div>
    <div class="drawer-grid" id="drawerGrid"></div>`;

  $$('.drawer-tab', drawer).forEach((button) => {
    button.addEventListener('click', () => {
      state.drawerTab = button.dataset.tab;
      renderDrawer();
      setTool(canvas.tool);
    });
  });

  const grid = $('#drawerGrid', drawer);
  if (state.drawerTab === 'shapes') {
    SHAPE_TOOLS.forEach(([id, label]) => {
      const button = document.createElement('button');
      button.className = 'drawer-item';
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        setTool(id);
        drawer.hidden = true;
        setTool(id);
      });
      grid.appendChild(button);
    });
  } else {
    GENERATORS.filter((g) => g.tab === state.drawerTab).forEach((generator) => {
      const button = document.createElement('button');
      button.className = 'drawer-item';
      button.type = 'button';
      button.textContent = generator.label;
      button.addEventListener('click', () => {
        if (!state.doc) return;
        canvas.addElement(generator.build(state.doc.width, state.doc.height));
        toast(`${generator.label} añadido`);
      });
      grid.appendChild(button);
    });
  }
}

// ---------------------------------------------------------------------------
// Toolbar, menus and zoom
// ---------------------------------------------------------------------------

function updateZoomUI() {
  const pct = Math.round(canvas.zoom * 100);
  if (document.activeElement !== zoomRange) zoomRange.value = pct;
  zoomLabel.textContent = `${pct}%`;
}

function setZoom(value) {
  canvas.setZoom(value);
  updateZoomUI();
}

function closeMenus() {
  $$('.menu.open').forEach((menu) => menu.classList.remove('open'));
}

function bindMenus() {
  $$('.menu').forEach((menu) => {
    menu.querySelector('.menu-btn').addEventListener('click', () => {
      const open = menu.classList.contains('open');
      closeMenus();
      if (!open) menu.classList.add('open');
    });
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.menu')) closeMenus();
  });

  $$('.menu-pop button').forEach((button) => {
    button.addEventListener('click', () => {
      closeMenus();
      const action = button.dataset.action;
      switch (action) {
        case 'new': newDocument(); break;
        case 'open': openFileInput.click(); break;
        case 'save': saveDoc(); break;
        case 'export': exportDoc(); break;
        case 'pixel': window.location.href = 'pixel-art.html'; break;
        case 'home': goHome(); break;
        case 'undo': undo(); break;
        case 'redo': redo(); break;
        case 'duplicate': canvas.duplicateSelected(); break;
        case 'delete': canvas.deleteSelected(); break;
        case 'grid': gridBtn.click(); break;
        case 'snap': snapBtn.click(); break;
        case 'zoom-in': setZoom(canvas.zoom * 1.25); break;
        case 'zoom-out': setZoom(canvas.zoom / 1.25); break;
        case 'zoom-fit': canvas.fit(); updateZoomUI(); break;
        case 'drawer-design':
          state.drawerTab = 'design';
          drawer.hidden = false;
          renderDrawer();
          setTool(canvas.tool);
          break;
        case 'drawer-nd':
          state.drawerTab = 'nd';
          drawer.hidden = false;
          renderDrawer();
          setTool(canvas.tool);
          break;
        case 'ai':
          sidebar.classList.add('open');
          aiPrompt.focus();
          aiPrompt.scrollIntoView({ block: 'center' });
          break;
        case 'swap': swapColors.click(); break;
        default: break;
      }
    });
  });
}

function bindToolbar() {
  gridBtn.addEventListener('click', () => {
    canvas.grid = !canvas.grid;
    canvas.render();
    gridBtn.classList.toggle('active', canvas.grid);
  });
  snapBtn.addEventListener('click', () => {
    canvas.snap = !canvas.snap;
    snapBtn.classList.toggle('active', canvas.snap);
  });
  gridSize.addEventListener('change', () => {
    canvas.gridSize = Number(gridSize.value);
    canvas.render();
  });

  zoomRange.addEventListener('input', () => {
    setZoom(Number(zoomRange.value) / 100);
  });
  zoomInBtn.addEventListener('click', () => setZoom(canvas.zoom * 1.25));
  zoomOutBtn.addEventListener('click', () => setZoom(canvas.zoom / 1.25));
  zoomFitBtn.addEventListener('click', () => {
    canvas.fit();
    updateZoomUI();
  });

  colorModeBtn.addEventListener('click', () => {
    setColorMode(state.colorMode === 'hsl' ? 'rgb' : 'hsl');
  });

  undoBtn.addEventListener('click', undo);
  redoBtn.addEventListener('click', redo);
  exportBtn.addEventListener('click', exportDoc);
  addLayerBtn.addEventListener('click', () => {
    canvas.addLayer();
    refreshLayers();
  });

  sidebarToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

  docName.addEventListener('change', () => {
    if (!state.doc) return;
    state.doc.name = docName.value.trim() || 'sin-titulo.svg';
    autosave(state.doc);
  });

  stage.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('#canvas') && !event.target.closest('.drawer')) {
      if (window.innerWidth <= 1080) sidebar.classList.remove('open');
    }
  });
}

function bindStartScreen() {
  newDocBtn.addEventListener('click', () => newDocument());
  openFileBtn.addEventListener('click', () => openFileInput.click());
  openFileInput.addEventListener('change', () => {
    const file = openFileInput.files && openFileInput.files[0];
    if (file) importFile(file);
    openFileInput.value = '';
  });
  pixelArtBtn.addEventListener('click', () => {
    window.location.href = 'pixel-art.html';
  });
  manualBtn.addEventListener('click', () => manualDialog.showModal());
  closeManual.addEventListener('click', () => manualDialog.close());
}

// ---------------------------------------------------------------------------
// Keyboard shortcuts
// ---------------------------------------------------------------------------

const TOOL_KEYS = {
  v: 'select',
  p: 'pen',
  k: 'brush',
  r: 'rect',
  e: 'ellipse',
  t: 'triangle',
  6: 'polygon',
  '*': 'star',
  d: 'rhombus',
  l: 'line',
  a: 'text',
  x: 'eraser',
  i: 'eyedropper',
  h: 'hand',
  z: 'zoom',
};

function bindKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (editorScreen.hidden) return;
    const target = event.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    const typing = ['input', 'textarea', 'select'].includes(tag);
    const mod = event.metaKey || event.ctrlKey;

    if (mod) {
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (key === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (typing) return;
      if (key === 'd') {
        event.preventDefault();
        canvas.duplicateSelected();
        return;
      }
      if (key === 's') {
        event.preventDefault();
        saveDoc();
        return;
      }
      if (key === 'e') {
        event.preventDefault();
        exportDoc();
        return;
      }
      return;
    }

    if (typing) return;

    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      canvas.deleteSelected();
      return;
    }
    if (event.key === 'Escape') {
      drawer.hidden = true;
      closeMenus();
      sidebar.classList.remove('open');
      canvas.select(null);
      setTool('select');
      return;
    }
    const tool = TOOL_KEYS[event.key.toLowerCase()];
    if (tool) {
      event.preventDefault();
      setTool(tool);
    }
  });
}

// ---------------------------------------------------------------------------
// Misc
// ---------------------------------------------------------------------------

let toastTimer = null;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function refreshAll() {
  refreshLayers();
  refreshProps();
  refreshColorUI();
  refreshFX();
  updateHistoryButtons();
}

function init() {
  renderTemplates();
  renderRecent();
  buildRail();
  buildFX();
  buildAI();
  bindProps();
  bindStroke();
  bindColor();
  bindMenus();
  bindToolbar();
  bindStartScreen();
  bindKeyboard();
  setColorMode('hsl');
  refreshColorUI();
  setTool('select');
  setZoom(1);

  window.addEventListener('beforeunload', () => {
    if (state.doc) autosave(state.doc);
  });
}

init();
