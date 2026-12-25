# Does It POST?

Interactive PC building and troubleshooting guide in the browser. Click around the parts on the desk to see what they do, put the build together, and then try diagnosing 6 broken PCs using motherboard debug LEDs and BIOS beep codes.

Try it: https://catsarepro21.github.io/does-it-post/

## What's in it

- Desk guide where you zoom into each part to see what it does and where it goes
- Build mode where you seat the CPU, RAM, and SSD on the motherboard, move it into the case, install the PSU and GPU, wire it up, and watch the 4-stage POST check (`CPU -> DRAM -> VGA -> BOOT`)
- Fix a PC mode with 6 broken rigs (PSU switch off, wrong HDMI port, loose RAM with 3 long beeps, sagging GPU with 1 long + 3 short beeps, unseated M.2 SSD that stops at BIOS, and a multi-fault used PC)

Made with plain HTML, CSS, and JS (no frameworks or build step). To run it locally, serve the folder since it uses ES modules:

```bash
python3 -m http.server
```

All part photos and SVGs are from Wikimedia Commons - links in [CREDITS.md](CREDITS.md).
