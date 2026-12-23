import { PARTS } from './parts.js';

const viewport = document.getElementById('viewport');
const desk = document.getElementById('desk');

for (const part of PARTS) {
  const fig = document.createElement('figure');
  fig.className = 'part';
  fig.dataset.id = part.id;
  fig.style.left = `${part.x}px`;
  fig.style.top = `${part.y}px`;
  fig.style.width = `${part.w}px`;
  fig.style.height = `${part.h}px`;
  fig.style.transform = `rotate(${part.rot}deg)`;

  const img = document.createElement('img');
  img.src = part.src;
  img.alt = part.name;

  fig.appendChild(img);
  desk.appendChild(fig);
}

function fitDesk() {
  const scale = Math.min(viewport.clientWidth / 1400, viewport.clientHeight / 820);
  const x = (viewport.clientWidth - 1400 * scale) / 2;
  const y = (viewport.clientHeight - 820 * scale) / 2;
  desk.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
}

window.addEventListener('resize', fitDesk);
fitDesk();
