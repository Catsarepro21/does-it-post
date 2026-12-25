import { PARTS } from './parts.js';
import { CASES } from './cases.js';

const viewport = document.getElementById('viewport');
const desk = document.getElementById('desk');
const progress = document.getElementById('progress');
const modeBtn = document.getElementById('mode-btn');
const fixBtn = document.getElementById('fix-btn');
const nextBtn = document.getElementById('next-btn');
const resetBtn = document.getElementById('reset-btn');
const powerBtn = document.getElementById('power-btn');
const note = document.getElementById('note');
const noteTitle = document.getElementById('note-title');
const noteAbout = document.getElementById('note-about');
const noteTip = document.getElementById('note-tip');
const backBtn = document.getElementById('back-btn');
const statusEl = document.getElementById('status');

const monitorEl = document.getElementById('monitor');
const screenEl = document.getElementById('screen');
const wiresEl = document.getElementById('wires');
const hdmiWire = document.getElementById('hdmi-wire');
const acWire = document.getElementById('ac-wire');
const portMobo = document.getElementById('port-mobo');
const portGpu = document.getElementById('port-gpu');
const acInlet = document.getElementById('ac-inlet');
const psuSwitch = document.getElementById('psu-switch');
const hdmiEl = document.getElementById('hdmi');
const powerCordEl = document.getElementById('powercord');
const debugLedsEl = document.getElementById('debug-leds');
const ledRows = new Map([...document.querySelectorAll('#debug-leds .led-row')].map((el) => [el.dataset.led, el]));

const seen = new Set();
const installed = new Set();
const figures = new Map();
const partById = new Map(PARTS.map((p) => [p.id, p]));

let mode = 'guide';
let activePart = null;
let selectedId = null;
let statusTimer = null;
let cableOn = 'mobo';
let acPlugged = false;
let psuOn = false;
let powered = false;
let audioCtx = null;
let postTimers = [];
let buildPosted = false;
let buildWiring = { cableOn: 'mobo', acPlugged: false, psuOn: false };
let caseIndex = 0;
let caseSolved = false;
const looseParts = new Set();
const hintedParts = new Set();

const LOOSE_OFFSETS = {
  ram: { dx: 14, dy: -10, drot: -16 },
  gpu: { dx: -12, dy: 16, drot: -6 },
  ssd: { dx: 6, dy: -8, drot: -14 }
};

const BOARD_SLOTS = {
  cpu: { rx: 0.485, ry: 0.26,  rw: 0.16, rh: 0.13, rot: 0 },
  ram: { rx: 0.65,  ry: 0.21,  rw: 0.30, rh: 0.16, rot: 90 },
  ssd: { rx: 0.34,  ry: 0.435, rw: 0.28, rh: 0.06, rot: 0 }
};

const CASE_HERO = { x: 400, y: 72, w: 600, h: 596, rot: 0 };
const CASE_DONE_WIDE = { x: 740, y: 80, w: 580, h: 576, rot: 0 };
const CASE_DONE_TALL = { x: 70, y: 486, w: 500, h: 496, rot: 0 };
const MONITOR_WIDE = { x: 68, y: 120, w: 500, h: 550 };
const MONITOR_TALL = { x: 110, y: 4, w: 420, h: 462 };

const CASE_INTERIOR = {
  mobo: { rx: 0.22, ry: 0.13,  rw: 0.36, rh: 0.46, rot: 0 },
  psu:  { rx: 0.15, ry: 0.58,  rw: 0.21, rh: 0.19, rot: 0 },
  gpu:  { rx: 0.19, ry: 0.365, rw: 0.39, rh: 0.15, rot: 0 }
};

const CASE_STAGE_WAITING = {
  gpu: { x: 34,   y: 310, w: 330, h: 158, rot: -1 },
  psu: { x: 1030, y: 240, w: 315, h: 255, rot: 0.7 }
};

function isBootStage() {
  return mode === 'fix' || (mode === 'build' && installed.size === 6);
}

function isPortraitBoot() {
  return isBootStage() && viewport.clientHeight > viewport.clientWidth;
}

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
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  if (isPortraitBoot()) {
    const boxW = 640;
    const boxH = 1010;
    const reserveBottom = 116;
    const usableH = Math.max(260, vh - reserveBottom);
    const scale = Math.min(vw / boxW, usableH / boxH);
    const x = (vw - boxW * scale) / 2;
    const y = Math.max(6, (usableH - boxH * scale) / 2);
    desk.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    return;
  }
  const scale = getFitScale();
  const x = (vw - 1400 * scale) / 2;
  const y = (vh - 820 * scale) / 2;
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

function getCaseBox() {
  if (isBootStage()) return isPortraitBoot() ? CASE_DONE_TALL : CASE_DONE_WIDE;
  if (mode === 'build' && installed.has('mobo')) return CASE_HERO;
  const c = partById.get('case');
  return { x: c.x, y: c.y, w: c.w, h: c.h, rot: c.rot };
}

function getMoboBox() {
  if (mode === 'fix' || installed.has('mobo')) return getSlotBox('mobo');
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
  const c = getCaseBox();
  const s = CASE_INTERIOR[id];
  return {
    x: c.x + c.w * s.rx,
    y: c.y + c.h * s.ry,
    w: c.w * s.rw,
    h: c.h * s.rh,
    rot: s.rot
  };
}

function placeAllParts() {
  const caseStage = mode === 'build' && installed.has('mobo');
  for (const part of PARTS) {
    const fig = figures.get(part.id);
    if (part.id === 'case') {
      setBox(fig, getCaseBox(), 2);
      fig.classList.remove('tucked');
    } else if (mode === 'fix' || (mode === 'build' && installed.has(part.id))) {
      let z = part.id === 'mobo' ? 3 : (part.id === 'gpu' ? 5 : (part.id === 'psu' ? 1 : 4));
      const box = getSlotBox(part.id);
      if (mode === 'fix' && looseParts.has(part.id) && LOOSE_OFFSETS[part.id]) {
        const off = LOOSE_OFFSETS[part.id];
        box.x += off.dx;
        box.y += off.dy;
        box.rot += off.drot;
        z = 6;
      }
      setBox(fig, box, z);
      fig.classList.toggle('tucked', part.id === 'psu');
    } else if (caseStage && CASE_STAGE_WAITING[part.id]) {
      setBox(fig, CASE_STAGE_WAITING[part.id], 2);
      fig.classList.remove('tucked');
    } else {
      setBox(fig, part, 2);
      fig.classList.remove('tucked');
    }
  }
}

function updateLooseHints() {
  for (const [id, fig] of figures) {
    fig.classList.toggle('loose-hint', mode === 'fix' && looseParts.has(id) && hintedParts.has(id));
  }
}

function getDeskScale() {
  if (isPortraitBoot()) {
    const usableH = Math.max(260, viewport.clientHeight - 116);
    return Math.min(viewport.clientWidth / 640, usableH / 1010);
  }
  return getFitScale();
}

function updateWires() {
  const tall = isPortraitBoot();
  const hx = parseFloat(hdmiEl.style.left) + 16;
  const hy = parseFloat(hdmiEl.style.top) + 12;
  const hStart = tall ? { x: 260, y: 315 } : { x: 460, y: 380 };
  const hPath = tall
    ? `M ${hStart.x} ${hStart.y} C 18 ${hStart.y + 40}, 10 ${hy}, ${hx} ${hy}`
    : `M ${hStart.x} ${hStart.y} C 620 470, 670 ${hy + 35}, ${hx} ${hy}`;
  hdmiWire.setAttribute('d', hPath);

  const ax = parseFloat(powerCordEl.style.left) + 32;
  const ay = parseFloat(powerCordEl.style.top) + 46;
  const aStartX = tall ? ax - 28 : 610;
  const aStartY = tall ? 1180 : 940;
  const aPath = `M ${aStartX} ${aStartY} C ${aStartX} ${ay + 95}, ${ax} ${ay + 70}, ${ax} ${ay}`;
  acWire.setAttribute('d', aPath);
}

function placeBootItems() {
  const tall = isPortraitBoot();
  const m = tall ? MONITOR_TALL : MONITOR_WIDE;
  monitorEl.style.left = `${m.x}px`;
  monitorEl.style.top = `${m.y}px`;
  monitorEl.style.width = `${m.w}px`;
  monitorEl.style.height = `${m.h}px`;

  const c = getCaseBox();
  const moboX = c.x + c.w * 0.11;
  const moboY = c.y + c.h * 0.23;
  const gpuX = c.x + c.w * 0.09;
  const gpuY = c.y + c.h * 0.42;
  const acX = c.x + c.w * 0.09;
  const acY = c.y + c.h * 0.67;

  portMobo.style.left = `${moboX}px`;
  portMobo.style.top = `${moboY}px`;
  portGpu.style.left = `${gpuX}px`;
  portGpu.style.top = `${gpuY}px`;

  acInlet.style.left = `${acX}px`;
  acInlet.style.top = `${acY}px`;
  psuSwitch.style.left = `${acX + 80}px`;
  psuSwitch.style.top = `${acY}px`;
  psuSwitch.classList.toggle('on', psuOn);

  debugLedsEl.style.left = `${c.x + c.w * 0.605}px`;
  debugLedsEl.style.top = `${c.y + c.h * 0.145}px`;

  const hx = (cableOn === 'gpu' ? gpuX : moboX) - 70;
  const hy = (cableOn === 'gpu' ? gpuY : moboY) - 22;
  hdmiEl.style.left = `${hx}px`;
  hdmiEl.style.top = `${hy}px`;
  hdmiEl.style.width = '94px';
  hdmiEl.style.height = '68px';

  const px = acPlugged ? acX + 4 : (tall ? acX - 18 : acX - 78);
  const py = acPlugged ? acY + 4 : acY + 84;
  powerCordEl.style.left = `${px}px`;
  powerCordEl.style.top = `${py}px`;
  powerCordEl.style.width = '64px';
  powerCordEl.style.height = '54px';

  updateWires();
}

function updateFinalScene() {
  const show = isBootStage();
  for (const el of [monitorEl, debugLedsEl, portMobo, portGpu, acInlet, psuSwitch, hdmiEl, powerCordEl, powerBtn]) {
    el.hidden = !show;
  }
  wiresEl.toggleAttribute('hidden', !show);
  wiresEl.style.display = show ? 'block' : 'none';

  if (show) {
    wiresEl.setAttribute('viewBox', isPortraitBoot() ? '0 0 640 1010' : '0 0 1400 820');
    wiresEl.style.width = isPortraitBoot() ? '640px' : '1400px';
    wiresEl.style.height = isPortraitBoot() ? '1010px' : '820px';
    placeBootItems();
    if (!powered) {
      screenEl.className = '';
      screenEl.textContent = '';
    }
  } else {
    powerDown();
  }

  fitDesk();
}

function clearPostTimers() {
  for (const id of postTimers) clearTimeout(id);
  postTimers = [];
}

function resetLeds() {
  for (const row of ledRows.values()) {
    row.classList.remove('checking', 'ok', 'fail');
  }
}

function setLed(name, state) {
  const row = ledRows.get(name);
  if (!row) return;
  row.classList.remove('checking', 'ok', 'fail');
  if (state) row.classList.add(state);
}

function powerDown() {
  clearPostTimers();
  resetLeds();
  powered = false;
  screenEl.className = '';
  screenEl.textContent = '';
}

function setCable(target) {
  cableOn = target;
  placeBootItems();
  if (cableOn === 'gpu') {
    if (powered) powerDown();
    showStatus('HDMI is in the GPU now. Try power.', '');
  } else {
    if (powered) {
      screenEl.className = 'no-signal';
      screenEl.textContent = 'no signal';
    }
    showStatus('That top port is the motherboard. Move it down to the GPU.', 'warn');
  }
}

function toggleAcCord() {
  acPlugged = !acPlugged;
  placeBootItems();
  if (!acPlugged) {
    powerDown();
    showStatus('Power cord unplugged.', '');
  } else {
    showStatus('Power cord is in.', '');
  }
}

function togglePsuSwitch() {
  psuOn = !psuOn;
  placeBootItems();
  if (!psuOn) {
    powerDown();
    showStatus('PSU switch is off.', '');
  } else {
    showStatus('PSU switch is on I.', '');
  }
}

function getAudioCtx() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function playBeepPattern(beeps, gap = 0.12) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    let t = ctx.currentTime + 0.01;
    for (const [freq, dur] of beeps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.075;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur);
      t += dur + gap;
    }
  } catch {
  }
}

function playClick() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.04);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
  }
}

function tryPowerOn() {
  clearPostTimers();
  resetLeds();
  screenEl.className = '';
  screenEl.textContent = '';

  if (!acPlugged) {
    powered = false;
    showStatus('Nothing happens. The power cord is still unplugged.', 'warn');
    return;
  }
  if (!psuOn) {
    powered = false;
    showStatus('Still dead. Flip the switch on the back of the PSU from O to I.', 'warn');
    return;
  }

  powered = true;
  setLed('cpu', 'checking');
  showStatus('Powering on... checking CPU.', '');

  postTimers.push(setTimeout(() => {
    setLed('cpu', 'ok');
    setLed('dram', 'checking');
    showStatus('CPU ok. Checking DRAM...', '');
  }, 220));

  postTimers.push(setTimeout(() => {
    if (mode === 'fix' && looseParts.has('ram')) {
      setLed('dram', 'fail');
      hintedParts.add('ram');
      updateLooseHints();
      playBeepPattern([[520, 0.26], [520, 0.26], [520, 0.26]], 0.14);
      showStatus('3 long beeps and stalled on DRAM LED. Click the loose RAM stick to seat it.', 'warn');
      return;
    }
    setLed('dram', 'ok');
    setLed('vga', 'checking');
    showStatus('DRAM ok. Checking VGA...', '');

    postTimers.push(setTimeout(() => {
      if (mode === 'fix' && looseParts.has('gpu')) {
        setLed('vga', 'fail');
        hintedParts.add('gpu');
        updateLooseHints();
        screenEl.className = 'no-signal';
        screenEl.textContent = 'no signal';
        playBeepPattern([[640, 0.34], [640, 0.1], [640, 0.1], [640, 0.1]], 0.1);
        showStatus('1 long, 3 short beeps and stalled on VGA LED. Click the sagging GPU to seat it.', 'warn');
        return;
      }
      setLed('vga', 'ok');
      setLed('boot', 'checking');
      showStatus('VGA ok. Checking BOOT...', '');

      postTimers.push(setTimeout(() => {
        if (mode === 'fix' && looseParts.has('ssd')) {
          setLed('boot', 'fail');
          hintedParts.add('ssd');
          updateLooseHints();
          if (cableOn === 'mobo') {
            screenEl.className = 'no-signal';
            screenEl.textContent = 'no signal';
            showStatus('Stalled on BOOT LED and no signal on monitor. Check the SSD and HDMI cable.', 'warn');
          } else {
            playBeepPattern([[880, 0.14]], 0);
            screenEl.className = 'bios';
            screenEl.textContent = [
              'BIOS SETUP',
              '',
              'CPU:  Core i7-8700K',
              'RAM:  32GB DDR4',
              'NVMe: NOT DETECTED',
              'GPU:  RTX 3070',
              '',
              'No bootable device found'
            ].join('\n');
            showStatus('Reached BIOS, stalled on BOOT LED. Click the loose M.2 SSD inside the case.', 'warn');
          }
          return;
        }

        setLed('boot', 'ok');
        if (cableOn === 'mobo') {
          screenEl.className = 'no-signal';
          screenEl.textContent = 'no signal';
          showStatus('All 4 debug LEDs passed, but no signal. Drag the HDMI cable down to the GPU.', 'warn');
          return;
        }

        screenEl.className = 'bios';
        screenEl.textContent = [
          'POST OK',
          '',
          'CPU:  Core i7-8700K',
          'RAM:  32GB DDR4',
          'NVMe: Samsung 980 PRO',
          'GPU:  RTX 3070',
          '',
          'Press DEL to enter BIOS'
        ].join('\n');
        playBeepPattern([[880, 0.15]], 0);

        if (mode === 'fix') {
          caseSolved = true;
          nextBtn.hidden = false;
          nextBtn.classList.add('ready');
          nextBtn.textContent = caseIndex === CASES.length - 1 ? 'replay cases' : 'next case';
          showStatus(CASES[caseIndex].solved, 'done');
        } else {
          buildPosted = true;
          fixBtn.classList.add('ready');
          showStatus('Beep. All 4 LEDs cleared and it posted. Try fixing a broken PC next.', 'done');
        }
      }, 240));
    }, 240));
  }, 460));
}

function inspectOrSeatPart(id) {
  if (looseParts.has(id)) {
    looseParts.delete(id);
    hintedParts.delete(id);
    powerDown();
    playClick();
    placeAllParts();
    updateLooseHints();
    if (id === 'ram') {
      showStatus('Pushed the RAM stick in until the latches clicked. Hit power to test.', '');
    } else if (id === 'gpu') {
      showStatus('Seated the GPU firmly into the PCIe slot. Hit power to test.', '');
    } else if (id === 'ssd') {
      showStatus('Pressed the M.2 SSD flat into the slot. Hit power to test.', '');
    }
    return;
  }

  if (id === 'ram') showStatus('RAM is seated tightly.', '');
  else if (id === 'gpu') showStatus('GPU is locked into the PCIe slot.', '');
  else if (id === 'ssd') showStatus('SSD is flat in the M.2 slot.', '');
  else if (id === 'cpu') showStatus('CPU is locked under the socket latch.', '');
  else if (id === 'mobo') showStatus('Motherboard is mounted cleanly on the standoffs.', '');
}

function loadCase(idx) {
  caseIndex = idx;
  caseSolved = false;
  const c = CASES[caseIndex];
  looseParts.clear();
  hintedParts.clear();
  for (const id of c.loose) looseParts.add(id);

  acPlugged = c.acPlugged;
  psuOn = c.psuOn;
  cableOn = c.cableOn;
  powerDown();

  progress.hidden = false;
  progress.textContent = `case ${caseIndex + 1}/${CASES.length}`;
  nextBtn.hidden = true;
  nextBtn.classList.remove('ready');

  placeAllParts();
  updateLooseHints();
  updateFinalScene();
  showStatus(c.symptom, '');
}

function getHintText() {
  if (installed.size === 6) {
    return 'Everything is in. Plug it in, flip the PSU switch, and hit power.';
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
  if (kind === 'warn' && mode === 'build' && installed.size < 6) {
    statusTimer = setTimeout(() => {
      if (mode === 'build') {
        statusEl.textContent = getHintText();
        statusEl.className = '';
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
      updateFinalScene();
      resetBtn.hidden = false;
      showStatus(getHintText(), '');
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
    updateFinalScene();
    resetBtn.hidden = false;
    showStatus(getHintText(), '');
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
    updateFinalScene();
    resetBtn.hidden = false;
    showStatus(getHintText(), '');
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
  fixBtn.hidden = true;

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
  progress.hidden = mode === 'build';
  modeBtn.hidden = false;
  fixBtn.hidden = false;

  for (const fig of figures.values()) {
    fig.classList.remove('active', 'dim');
  }

  fitDesk();
}

function setMode(nextMode) {
  if (mode === 'build' && nextMode !== 'build') {
    buildWiring = { cableOn, acPlugged, psuOn };
  }
  mode = nextMode;
  selectedId = null;
  clearTimeout(statusTimer);
  powerDown();
  viewport.classList.toggle('build-mode', mode === 'build');
  viewport.classList.toggle('fix-mode', mode === 'fix');

  if (mode === 'build') {
    cableOn = buildWiring.cableOn;
    acPlugged = buildWiring.acPlugged;
    psuOn = buildWiring.psuOn;
    resetView();
    looseParts.clear();
    hintedParts.clear();
    updateLooseHints();
    progress.hidden = true;
    nextBtn.hidden = true;
    modeBtn.textContent = 'guide';
    modeBtn.classList.remove('ready');
    fixBtn.textContent = 'fix a pc';
    fixBtn.classList.toggle('ready', buildPosted);
    statusEl.hidden = false;
    resetBtn.hidden = installed.size === 0;
    placeAllParts();
    updateTargets();
    updateFinalScene();
    showStatus(getHintText(), '');
  } else if (mode === 'fix') {
    resetView();
    resetBtn.hidden = true;
    statusEl.hidden = false;
    modeBtn.textContent = 'build it';
    modeBtn.classList.remove('ready');
    fixBtn.textContent = 'guide';
    fixBtn.classList.remove('ready');
    updateTargets();
    loadCase(caseIndex);
  } else {
    looseParts.clear();
    hintedParts.clear();
    updateLooseHints();
    statusEl.hidden = true;
    resetBtn.hidden = true;
    nextBtn.hidden = true;
    progress.hidden = false;
    progress.textContent = `${seen.size}/${PARTS.length} checked`;
    modeBtn.textContent = 'build it';
    modeBtn.classList.toggle('ready', seen.size === PARTS.length);
    fixBtn.textContent = 'fix a pc';
    fixBtn.classList.toggle('ready', buildPosted);
    placeAllParts();
    updateTargets();
    updateFinalScene();
    fitDesk();
  }
}

function resetBuild() {
  clearPostTimers();
  resetLeds();
  installed.clear();
  selectedId = null;
  cableOn = 'mobo';
  acPlugged = false;
  psuOn = false;
  powered = false;
  resetBtn.hidden = true;
  placeAllParts();
  updateTargets();
  updateFinalScene();
  showStatus(getHintText(), '');
}

function setupPartEvents(fig, part) {
  let drag = null;

  fig.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mode === 'guide') {
      openPart(part);
    } else if (mode === 'fix') {
      inspectOrSeatPart(part.id);
    }
  });

  fig.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (mode === 'guide') {
      openPart(part);
    } else if (mode === 'fix') {
      inspectOrSeatPart(part.id);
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
          showStatus(getHintText(), '');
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

function hits(el, x, y) {
  const r = el.getBoundingClientRect();
  return x >= r.left - 24 && x <= r.right + 24 && y >= r.top - 24 && y <= r.bottom + 24;
}

function setupItemDrag(el, onMove, onDrop, onTap) {
  let drag = null;

  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    drag = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: parseFloat(el.style.left),
      startTop: parseFloat(el.style.top),
      scale: getDeskScale(),
      moved: false
    };
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    el.classList.add('dragging');
    el.style.left = `${drag.startLeft + dx / drag.scale}px`;
    el.style.top = `${drag.startTop + dy / drag.scale}px`;
    updateWires();
    onMove(e.clientX, e.clientY);
  });

  function finish(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    el.classList.remove('dragging');
    if (moved) {
      onDrop(e.clientX, e.clientY);
    } else {
      onTap();
    }
  }

  el.addEventListener('pointerup', finish);
  el.addEventListener('pointercancel', () => {
    if (!drag) return;
    drag = null;
    el.classList.remove('dragging');
    portMobo.classList.remove('hover');
    portGpu.classList.remove('hover');
    acInlet.classList.remove('hover');
    placeBootItems();
  });
}

setupItemDrag(
  hdmiEl,
  (x, y) => {
    portMobo.classList.toggle('hover', hits(portMobo, x, y));
    portGpu.classList.toggle('hover', hits(portGpu, x, y));
  },
  (x, y) => {
    portMobo.classList.remove('hover');
    portGpu.classList.remove('hover');
    if (hits(portGpu, x, y)) {
      setCable('gpu');
    } else if (hits(portMobo, x, y)) {
      setCable('mobo');
    } else {
      placeBootItems();
    }
  },
  () => setCable(cableOn === 'mobo' ? 'gpu' : 'mobo')
);

setupItemDrag(
  powerCordEl,
  (x, y) => {
    acInlet.classList.toggle('hover', hits(acInlet, x, y));
  },
  (x, y) => {
    acInlet.classList.remove('hover');
    if (hits(acInlet, x, y)) {
      if (!acPlugged) toggleAcCord();
      else placeBootItems();
    } else {
      if (acPlugged) toggleAcCord();
      else placeBootItems();
    }
  },
  () => toggleAcCord()
);

portMobo.addEventListener('click', (e) => {
  e.stopPropagation();
  setCable('mobo');
});
portGpu.addEventListener('click', (e) => {
  e.stopPropagation();
  setCable('gpu');
});
acInlet.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleAcCord();
});
psuSwitch.addEventListener('click', (e) => {
  e.stopPropagation();
  togglePsuSwitch();
});

powerBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  tryPowerOn();
});

modeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMode(mode === 'build' ? 'guide' : 'build');
});
fixBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMode(mode === 'fix' ? 'guide' : 'fix');
});
nextBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  loadCase((caseIndex + 1) % CASES.length);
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
    showStatus(getHintText(), '');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (mode === 'guide' && activePart) {
    resetView();
  } else if (mode === 'build' && selectedId) {
    selectedId = null;
    updateTargets();
    showStatus(getHintText(), '');
  }
});

window.addEventListener('resize', () => {
  if (mode === 'guide' && activePart) {
    zoomTo(activePart);
  } else {
    placeAllParts();
    updateFinalScene();
  }
});

placeAllParts();
updateFinalScene();
