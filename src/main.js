import { PARTS } from './parts.js';

const viewport = document.getElementById('viewport');
const desk = document.getElementById('desk');
const progress = document.getElementById('progress');
const modeBtn = document.getElementById('mode-btn');
const resetBtn = document.getElementById('reset-btn');
const note = document.getElementById('note');
const noteTitle = document.getElementById('note-title');
const noteAbout = document.getElementById('note-about');
const noteTip = document.getElementById('note-tip');
const backBtn = document.getElementById('back-btn');
const statusEl = document.getElementById('status');

const seen = new Set();
const installed = new Set();
const figures = new Map();
const partById = new Map(PARTS.map((p) => [p.id, p]));

let mode = 'guide';
let activePart = null;
let selectedId = null;
let statusTimer = null;

const BOARD_SLOTS = {
  cpu: { rx: 0.485, ry: 0.26,  rw: 0.16, rh: 0.13, rot: 0 },
  ram: { rx: 0.65,  ry: 0.21,  rw: 0.30, rh: 0.16, rot: 90 },
  ssd: { rx: 0.34,  ry: 0.435, rw: 0.28, rh: 0.06, rot: 0 }
};

const CASE_SLOTS = {
  mobo: { x: 1052, y: 444, w: 120, h: 148, rot: 0 },
  psu:  { x: 1054, y: 556, w: 68,  h: 55,  rot: 0 },
  gpu:  { x: 1044, y: 514, w: 112, h: 46,  rot: 0 }
};

const PART_NAMES = {
  cpu: 'CPU',
  ram: 'RAM',
  ssd: 'SSD',
  gpu: 'GPU',
  mobo: 'motherboard',
  psu: 'PSU',
  case: 'case'
};

function boardReady() {
  return installed.has('cpu') && installed.has('ram') && installed.has('ssd');
}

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

function setBox(fig, box, z) {
  fig.style.left = `${box.x}px`;
  fig.style.top = `${box.y}px`;
  fig.style.width = `${box.w}px`;
  fig.style.height = `${box.h}px`;
  fig.style.transform = `rotate(${box.rot}deg)`;
  if (z !== undefined) fig.style.zIndex = String(z);
}

function getMoboBox() {
  if (installed.has('mobo')) return CASE_SLOTS.mobo;
  const m = partById.get('mobo');
  return { x: m.x, y: m.y, w: m.w, h: m.h, rot: m.rot };
}

function getSlotBox(id) {
  if (id === 'cpu' || id === 'ram' || id === 'ssd') {
    const m = getMoboBox();
    const s = BOARD_SLOTS[id];
    return {
      x: m.x + m.w * s.rx,
      y: m.y + m.h * s.ry,
      w: m.w * s.rw,
      h: m.h * s.rh,
      rot: s.rot
    };
  }
  return CASE_SLOTS[id];
}

function placeAllParts() {
  for (const part of PARTS) {
    const fig = figures.get(part.id);
    if (mode === 'build' && installed.has(part.id)) {
      const z = part.id === 'mobo' ? 3 : (part.id === 'gpu' || part.id === 'psu' ? 5 : 4);
      setBox(fig, getSlotBox(part.id), z);
    } else {
      setBox(fig, part, 2);
    }
  }
}

function getHintText() {
  if (installed.size === 6) {
    return 'Build is all together and ready to boot.';
  }
  if (!boardReady()) {
    return 'Put the CPU, RAM, and SSD on the motherboard first.';
  }
  if (!installed.has('mobo')) {
    return 'Nice. Now move the motherboard into the case.';
  }
  return 'Almost done. Put the PSU and GPU into the case.';
}

function showStatus(text, kind) {
  clearTimeout(statusTimer);
  statusEl.textContent = text;
  statusEl.className = kind || '';
  if (kind === 'warn') {
    statusTimer = setTimeout(() => {
      if (mode === 'build') {
        statusEl.textContent = getHintText();
        statusEl.className = installed.size === 6 ? 'done' : '';
      }
    }, 2800);
  }
}

function updateTargets() {
  for (const [id, fig] of figures) {
    fig.classList.toggle('selected', id === selectedId);
    fig.classList.remove('drop-target', 'drop-hover');
  }

  if (mode !== 'build' || !selectedId) return;

  if ((selectedId === 'cpu' || selectedId === 'ram' || selectedId === 'ssd') && !installed.has('mobo')) {
    figures.get('mobo').classList.add('drop-target');
  } else if (selectedId === 'mobo' || selectedId === 'psu' || selectedId === 'gpu') {
    figures.get('case').classList.add('drop-target');
  }
}

function tryPlace(partId, targetId) {
  if (partId === 'case' || installed.has(partId)) return false;

  if (partId === 'cpu' || partId === 'ram' || partId === 'ssd') {
    if (targetId === 'mobo' && !installed.has('mobo')) {
      installed.add(partId);
      selectedId = null;
      placeAllParts();
      updateTargets();
      resetBtn.hidden = false;
      showStatus(getHintText(), installed.size === 6 ? 'done' : '');
      return true;
    }
    if (targetId === 'case') {
      showStatus(`Put the ${PART_NAMES[partId]} on the motherboard before it goes in the case.`, 'warn');
      return false;
    }
    showStatus(`That doesn't go there. Drop the ${PART_NAMES[partId]} onto the motherboard.`, 'warn');
    return false;
  }

  if (partId === 'mobo') {
    if (targetId !== 'case') {
      showStatus("Drop the motherboard into the case when you're ready.", 'warn');
      return false;
    }
    if (!boardReady()) {
      showStatus('Put the CPU, RAM, and SSD on the motherboard before putting it in the case.', 'warn');
      return false;
    }
    installed.add('mobo');
    selectedId = null;
    placeAllParts();
    updateTargets();
    resetBtn.hidden = false;
    showStatus(getHintText(), installed.size === 6 ? 'done' : '');
    return true;
  }

  if (partId === 'psu' || partId === 'gpu') {
    if (targetId !== 'case') {
      showStatus(`The ${PART_NAMES[partId]} goes inside the case.`, 'warn');
      return false;
    }
    if (!installed.has('mobo')) {
      showStatus(`Finish the motherboard and put it in the case before adding the ${PART_NAMES[partId]}.`, 'warn');
      return false;
    }
    installed.add(partId);
    selectedId = null;
    placeAllParts();
    updateTargets();
    resetBtn.hidden = false;
    showStatus(getHintText(), installed.size === 6 ? 'done' : '');
    return true;
  }

  return false;
}

function hitContainer(clientX, clientY, draggingId) {
  const candidates = ['case', 'mobo'];
  for (const cid of candidates) {
    if (cid === draggingId) continue;
    const rect = figures.get(cid).getBoundingClientRect();
    if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
      return cid;
    }
  }
  return null;
}

function openPart(part) {
  activePart = part;
  noteTitle.textContent = part.name;
  noteAbout.textContent = part.about;
  noteTip.textContent = part.tip;
  note.hidden = false;
  progress.hidden = true;
  modeBtn.hidden = true;

  seen.add(part.id);
  progress.textContent = `${seen.size}/${PARTS.length} checked`;
  if (seen.size === PARTS.length && mode === 'guide') {
    modeBtn.classList.add('ready');
  }

  for (const [id, fig] of figures) {
    fig.classList.toggle('active', id === part.id);
    fig.classList.toggle('dim', id !== part.id);
  }

  zoomTo(part);
}

function resetView() {
  activePart = null;
  note.hidden = true;
  progress.hidden = mode !== 'guide';
  modeBtn.hidden = false;

  for (const fig of figures.values()) {
    fig.classList.remove('active', 'dim');
  }

  fitDesk();
}

function setMode(nextMode) {
  mode = nextMode;
  selectedId = null;
  clearTimeout(statusTimer);
  viewport.classList.toggle('build-mode', mode === 'build');

  if (mode === 'build') {
    resetView();
    progress.hidden = true;
    modeBtn.textContent = 'guide';
    modeBtn.classList.remove('ready');
    statusEl.hidden = false;
    resetBtn.hidden = installed.size === 0;
    placeAllParts();
    updateTargets();
    showStatus(getHintText(), installed.size === 6 ? 'done' : '');
  } else {
    statusEl.hidden = true;
    resetBtn.hidden = true;
    progress.hidden = false;
    modeBtn.textContent = 'build it';
    if (seen.size === PARTS.length) modeBtn.classList.add('ready');
    placeAllParts();
    updateTargets();
    fitDesk();
  }
}

function resetBuild() {
  installed.clear();
  selectedId = null;
  resetBtn.hidden = true;
  placeAllParts();
  updateTargets();
  showStatus(getHintText(), '');
}

function setupPartEvents(fig, part) {
  let drag = null;

  fig.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mode === 'guide') {
      openPart(part);
    }
  });

  fig.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (mode === 'guide') {
      openPart(part);
    } else if (selectedId && selectedId !== part.id && (part.id === 'mobo' || part.id === 'case')) {
      tryPlace(selectedId, part.id);
    } else if (part.id !== 'case' && !installed.has(part.id)) {
      selectedId = selectedId === part.id ? null : part.id;
      updateTargets();
      if (selectedId) showStatus(`Picked up ${PART_NAMES[part.id]}. Now tap where it goes.`, '');
    }
  });

  fig.addEventListener('pointerdown', (e) => {
    if (mode !== 'build') return;
    e.stopPropagation();
    if (part.id === 'case' || installed.has(part.id)) {
      drag = { tapOnly: true, id: part.id };
      return;
    }

    const scale = getFitScale();
    const startLeft = parseFloat(fig.style.left);
    const startTop = parseFloat(fig.style.top);
    drag = {
      id: part.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startLeft,
      startTop,
      scale,
      moved: false,
      tapOnly: false
    };
    fig.setPointerCapture(e.pointerId);
  });

  fig.addEventListener('pointermove', (e) => {
    if (!drag || drag.tapOnly || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;

    drag.moved = true;
    fig.classList.add('dragging');
    fig.style.left = `${drag.startLeft + dx / drag.scale}px`;
    fig.style.top = `${drag.startTop + dy / drag.scale}px`;

    const over = hitContainer(e.clientX, e.clientY, part.id);
    for (const cid of ['mobo', 'case']) {
      figures.get(cid).classList.toggle('drop-hover', cid === over);
    }
  });

  function finishPointer(e) {
    if (!drag) return;
    const info = drag;
    drag = null;

    if (info.tapOnly) {
      if (selectedId && selectedId !== part.id) {
        tryPlace(selectedId, part.id);
      }
      return;
    }

    if (fig.hasPointerCapture(info.pointerId)) {
      fig.releasePointerCapture(info.pointerId);
    }
    fig.classList.remove('dragging');
    for (const cid of ['mobo', 'case']) {
      figures.get(cid).classList.remove('drop-hover');
    }

    if (info.moved) {
      const target = hitContainer(e.clientX, e.clientY, part.id);
      if (target) {
        const ok = tryPlace(part.id, target);
        if (!ok) placeAllParts();
      } else {
        placeAllParts();
      }
    } else {
      if (selectedId && selectedId !== part.id && (part.id === 'mobo' || part.id === 'case')) {
        tryPlace(selectedId, part.id);
      } else {
        selectedId = selectedId === part.id ? null : part.id;
        updateTargets();
        if (selectedId) {
          showStatus(`Picked up ${PART_NAMES[part.id]}. Now tap where it goes.`, '');
        } else {
          showStatus(getHintText(), installed.size === 6 ? 'done' : '');
        }
      }
    }
  }

  fig.addEventListener('pointerup', finishPointer);
  fig.addEventListener('pointercancel', () => {
    if (!drag) return;
    drag = null;
    fig.classList.remove('dragging');
    placeAllParts();
  });
}

for (const part of PARTS) {
  const fig = document.createElement('figure');
  fig.className = 'part';
  fig.dataset.id = part.id;
  fig.tabIndex = 0;

  const img = document.createElement('img');
  img.src = part.src;
  img.alt = part.name;
  img.draggable = false;

  fig.appendChild(img);
  setupPartEvents(fig, part);

  figures.set(part.id, fig);
  desk.appendChild(fig);
}

modeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMode(mode === 'guide' ? 'build' : 'guide');
});
resetBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  resetBuild();
});
note.addEventListener('click', (e) => e.stopPropagation());
backBtn.addEventListener('click', resetView);
viewport.addEventListener('click', () => {
  if (mode === 'guide' && activePart) {
    resetView();
  } else if (mode === 'build' && selectedId) {
    selectedId = null;
    updateTargets();
    showStatus(getHintText(), installed.size === 6 ? 'done' : '');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (mode === 'guide' && activePart) {
    resetView();
  } else if (mode === 'build' && selectedId) {
    selectedId = null;
    updateTargets();
    showStatus(getHintText(), installed.size === 6 ? 'done' : '');
  }
});

window.addEventListener('resize', () => {
  if (mode === 'guide' && activePart) {
    zoomTo(activePart);
  } else {
    fitDesk();
  }
});

placeAllParts();
fitDesk();
