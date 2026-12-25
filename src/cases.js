export const CASES = [
  {
    id: 'psu-off',
    symptom: 'Case 1/6: "Hit power and nothing turns on at all."',
    acPlugged: true,
    psuOn: false,
    cableOn: 'gpu',
    loose: [],
    solved: 'Fixed. The switch on the back of the PSU cuts wall power before the board ever gets a volt.'
  },
  {
    id: 'wrong-hdmi',
    symptom: 'Case 2/6: "Fans spin up fine, lights look normal, monitor just says no signal."',
    acPlugged: true,
    psuOn: true,
    cableOn: 'mobo',
    loose: [],
    solved: 'Fixed. Once a dedicated GPU is installed, the motherboard HDMI port usually outputs nothing.'
  },
  {
    id: 'loose-ram',
    symptom: 'Case 3/6: "Turns on, beeps three times, screen stays black."',
    acPlugged: true,
    psuOn: true,
    cableOn: 'gpu',
    loose: ['ram'],
    solved: 'Fixed. Half-seated RAM stops POST at DRAM before video ever initializes.'
  },
  {
    id: 'loose-gpu',
    symptom: 'Case 4/6: "Moved the tower across the room and now there is no display."',
    acPlugged: true,
    psuOn: true,
    cableOn: 'gpu',
    loose: ['gpu'],
    solved: 'Fixed. Heavy GPUs can wiggle out of the PCIe slot in transit and stall POST on VGA.'
  },
  {
    id: 'loose-ssd',
    symptom: 'Case 5/6: "Turns on and reaches BIOS, then refuses to load an OS."',
    acPlugged: true,
    psuOn: true,
    cableOn: 'gpu',
    loose: ['ssd'],
    solved: 'Fixed. You only need CPU, RAM, and video to reach BIOS. Storage is checked last at BOOT.'
  },
  {
    id: 'used-rig',
    symptom: 'Case 6/6: "Bought a used PC. Seller swore it worked yesterday."',
    acPlugged: false,
    psuOn: true,
    cableOn: 'mobo',
    loose: ['ram', 'ssd'],
    solved: 'All 6 fixed. Power -> CPU -> DRAM -> VGA -> BOOT -> display cable. That is the whole POST chain.'
  }
];
