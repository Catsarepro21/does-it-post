# Does It POST?

Interactive PC building guide in the browser. Click around the parts on the desk to see what they do, then switch to build mode and try to actually get it to boot.

Try it: https://catsarepro21.github.io/does-it-post/

## What's in it

- Click any part on the desk to zoom in and read what it does and where it goes
- Build mode where you put the CPU, RAM, and SSD on the motherboard, drop it in the case, and install the PSU and GPU
- Boot test at the end where you have to plug in the power cord, flip the PSU switch, and move the HDMI cable from the motherboard to the GPU before it'll POST

Made with plain HTML, CSS, and JS (no frameworks or build step). To run it locally, serve the folder since it uses ES modules:

```bash
python3 -m http.server
```

All part photos and SVGs are from Wikimedia Commons - links in [CREDITS.md](CREDITS.md).
