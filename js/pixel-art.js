// Minimal 32×32 pixel art editor.

const SIZE = 32;
const SCALE = 16;
const canvas = document.getElementById('pixelCanvas');
const ctx = canvas.getContext('2d');
const colorInput = document.getElementById('pixelColor');
const colorLabel = document.getElementById('pixelColorLabel');
const paletteEl = document.getElementById('pixelPalette');
const toastEl = document.getElementById('toast');

let grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
let tool = 'pencil';
let color = '#E4472B';
let showGrid = true;
let drawing = false;

const PALETTE = [
  '#1F1D1A', '#6B665C', '#A39E92', '#FBFAF7', '#E4472B', '#F08A5D',
  '#F2C14E', '#8FBF6A', '#4F9D8A', '#3E7CB1', '#5C5A8C', '#B85C8A',
  '#C0392B', '#E67E22', '#F1C40F', '#2ECC71', '#1ABC9C', '#3498DB',
  '#9B59B6', '#E84393', '#34495E', '#7A4E3A', '#000000', '#FFFFFF',
];

function paintCell(x, y, value) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  grid[y][x] = value;
}

function draw() {
  const cell = canvas.width / SIZE;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const value = grid[y][x];
      if (!value) continue;
      ctx.fillStyle = value;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  if (showGrid) {
    ctx.strokeStyle = 'rgba(31,29,26,0.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cell + 0.5, 0);
      ctx.lineTo(i * cell + 0.5, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cell + 0.5);
      ctx.lineTo(canvas.width, i * cell + 0.5);
      ctx.stroke();
    }
  }
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * SIZE);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * SIZE);
  return { x, y };
}

function floodFill(x, y, target, replacement) {
  if (target === replacement) return;
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  if (grid[y][x] !== target) return;
  const stack = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    if (cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE) continue;
    if (grid[cy][cx] !== target) continue;
    grid[cy][cx] = replacement;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}

function applyTool(event) {
  const { x, y } = cellFromEvent(event);
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  if (tool === 'pencil') paintCell(x, y, color);
  if (tool === 'eraser') paintCell(x, y, '');
  if (tool === 'fill') floodFill(x, y, grid[y][x], color);
  draw();
}

function setTool(next) {
  tool = next;
  document.querySelectorAll('.pixel-tool').forEach((button) => {
    button.classList.toggle('active', button.dataset.tool === tool);
  });
}

let toastTimer = null;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  drawing = true;
  canvas.setPointerCapture(event.pointerId);
  applyTool(event);
});
canvas.addEventListener('pointermove', (event) => {
  if (!drawing) return;
  if (tool === 'fill') return;
  applyTool(event);
});
canvas.addEventListener('pointerup', () => {
  drawing = false;
});

document.querySelectorAll('.pixel-tool').forEach((button) => {
  button.addEventListener('click', () => setTool(button.dataset.tool));
});

colorInput.addEventListener('input', () => {
  color = colorInput.value.toUpperCase();
  colorLabel.textContent = color;
});

paletteEl.innerHTML = '';
PALETTE.forEach((value) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.style.background = value;
  button.title = value;
  button.addEventListener('click', () => {
    color = value;
    colorInput.value = value;
    colorLabel.textContent = value;
  });
  paletteEl.appendChild(button);
});

document.getElementById('toggleGrid').addEventListener('click', (event) => {
  showGrid = !showGrid;
  event.currentTarget.textContent = showGrid ? 'Ocultar cuadrícula' : 'Mostrar cuadrícula';
  draw();
});

document.getElementById('clearCanvas').addEventListener('click', () => {
  grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(''));
  draw();
});

document.getElementById('exportPng').addEventListener('click', () => {
  const out = document.createElement('canvas');
  out.width = SIZE * SCALE;
  out.height = SIZE * SCALE;
  const octx = out.getContext('2d');
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!grid[y][x]) continue;
      octx.fillStyle = grid[y][x];
      octx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
    }
  }
  const link = document.createElement('a');
  link.download = 'pixel-art.png';
  link.href = out.toDataURL('image/png');
  link.click();
  toast('PNG exportado');
});

draw();
