export const DESK_BG = './assets/desk.jpg';

export const PARTS = [
  {
    id: 'cpu',
    name: 'CPU (Ryzen 9 7900X)',
    src: './assets/cpu.png',
    x: 84, y: 80, w: 165, h: 165, rot: -1.5,
    about: 'This is what actually runs your programs and does the math. Every app you open goes through here.',
    tip: 'Drops into the square socket on the motherboard. Line up the tiny triangle in the corner before you push the latch down.'
  },
  {
    id: 'ram',
    name: 'RAM (32GB DDR5)',
    src: './assets/ram.png',
    x: 274, y: 92, w: 155, h: 145, rot: 1,
    about: "Short-term memory for whatever is open right now so the CPU doesn't have to wait on storage. Everything in here clears out when you shut down.",
    tip: 'Snaps into the vertical slots right next to the CPU. With two sticks, check the manual since you usually skip a slot between them.'
  },
  {
    id: 'ssd',
    name: 'SSD (Samsung 980 PRO)',
    src: './assets/ssd.png',
    x: 84, y: 310, w: 345, h: 120, rot: -0.5,
    about: 'Where your OS, games, and files actually live long term. Unlike RAM, it keeps everything when power is off.',
    tip: 'Slides into the flat M.2 slot on the motherboard at a slight angle, then sits flat under a small screw or clip.'
  },
  {
    id: 'gpu',
    name: 'GPU (RTX 3070)',
    src: './assets/gpu.png',
    x: 78, y: 495, w: 356, h: 170, rot: 0.8,
    about: 'Handles 3D graphics, games, and pushes the signal to your monitor. Usually the biggest and heaviest piece in the whole build.',
    tip: "Clicks into the top long PCIe slot on the motherboard, and you screw the bracket into the back of the case so it doesn't sag."
  },
  {
    id: 'mobo',
    name: 'Motherboard (ATX)',
    src: './assets/mobo.png',
    x: 473, y: 108, w: 476, h: 590, rot: 0,
    about: 'The big board that ties everything together so the CPU, RAM, SSD, GPU, and power supply can talk to each other.',
    tip: "Easier to put the CPU, RAM, and SSD on it while it's still outside the case. Then it screws onto the metal standoffs inside."
  },
  {
    id: 'psu',
    name: 'Power Supply (PSU)',
    src: './assets/psu.png',
    x: 988, y: 88, w: 315, h: 255, rot: -0.7,
    about: 'Takes wall power and steps it down to clean voltage the parts can actually use without frying.',
    tip: "Mounts in the back bottom of the case. Don't ever open one up, even if it's been unplugged for a while."
  },
  {
    id: 'case',
    name: 'Case (NZXT H500i)',
    src: './assets/case.png',
    x: 988, y: 405, w: 315, h: 255, rot: 0.5,
    about: 'Holds everything in place, keeps most of the dust out, and pulls cool air across the parts that run hot.',
    tip: 'Usually the last big part you touch. Build and check the core pieces outside first if you want easier access to the screws.'
  }
];
