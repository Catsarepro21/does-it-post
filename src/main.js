import { PARTS } from './parts.js';

const viewport = document.getElementById('viewport');
const desk = document.getElementById('desk');
const progress = document.getElementById('progress');
const note = document.getElementById('note');
const noteTitle = document.getElementById('note-title');
const noteAbout = document.getElementById('note-about');
const noteTip = document.getElementById('note-tip');
const backBtn = document.getElementById('back-btn');

const seen = new Set();
const figures = new Map();
let activePart = null;

function getFitScale() {
  return Math.min(viewport.clientWidth / 1400, viewport.clientHeight / 820);
}

function fitDesk() {
  const scale = getFitScale();
  const x = (viewport.clientWidth - 1400 * scale) / 2;
  const y = (viewport.clientHeight - 820 * scale) / 2;
  desk.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
}

function zoomTo(part) {
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const cx = part.x + part.w / 2;
  const cy = part.y + part.h / 2;
  const fit = getFitScale();
  const maxScale = Math.min((vw * 0.72) / part.w, (vh * 0.56) / part.h, 2.4);
  const scale = Math.max(fit * 1.08, maxScale);
  const x = vw / 2 - cx * scale;
  const y = vh * 0.36 - cy * scale;
  desk.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
}

function openPart(part) {
  activePart = part;
  noteTitle.textContent = part.name;
  noteAbout.textContent = part.about;
  noteTip.textContent = part.tip;
  note.hidden = false;
  progress.hidden = true;

  seen.add(part.id);
  progress.textContent = `${seen.size}/${PARTS.length} checked`;

  for (const [id, fig] of figures) {
    fig.classList.toggle('active', id === part.id);
    fig.classList.toggle('dim', id !== part.id);
  }

  zoomTo(part);
}

function resetView() {
  activePart = null;
  note.hidden = true;
  progress.hidden = false;

  for (const fig of figures.values()) {
    fig.classList.remove('active', 'dim');
  }

  fitDesk();
}

for (const part of PARTS) {
  const fig = document.createElement('figure');
  fig.className = 'part';
  fig.dataset.id = part.id;
  fig.tabIndex = 0;
  fig.style.left = `${part.x}px`;
  fig.style.top = `${part.y}px`;
  fig.style.width = `${part.w}px`;
  fig.style.height = `${part.h}px`;
  fig.style.transform = `rotate(${part.rot}deg)`;

  const img = document.createElement('img');
  img.src = part.src;
  img.alt = part.name;

  fig.appendChild(img);
  fig.addEventListener('click', (e) => {
    e.stopPropagation();
    openPart(part);
  });
  fig.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPart(part);
    }
  });

  figures.set(part.id, fig);
  desk.appendChild(fig);
}

note.addEventListener('click', (e) => e.stopPropagation());
backBtn.addEventListener('click', resetView);
viewport.addEventListener('click', () => {
  if (activePart) resetView();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && activePart) resetView();
});

window.addEventListener('resize', () => {
  if (activePart) {
    zoomTo(activePart);
  } else {
    fitDesk();
  }
});

fitDesk();
