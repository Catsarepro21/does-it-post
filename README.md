# Does It POST?

Small browser page for clicking through PC parts and putting a build together.

Live version: https://catsarepro21.github.io/does-it-post/

Click any part on the desk to zoom in and see what it does. In build mode, put the CPU, RAM, and SSD on the motherboard first, move the board into the case, add the PSU and GPU, then plug in the power cord, flip the PSU switch, move the HDMI cable off the motherboard onto the GPU, and hit power.

## Running locally

Plain HTML/CSS/JS with no build step. Since it uses ES modules, serve the folder locally instead of opening `index.html` directly:

```sh
python3 -m http.server
```

Photo and SVG credits are in [CREDITS.md](CREDITS.md).
