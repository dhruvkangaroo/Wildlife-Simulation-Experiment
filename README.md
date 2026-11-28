# Wildland

A predator-prey sim of a small valley in the northern forest. There are 16 kinds of animals and every one of them makes its own decisions. Nothing is scripted.

## Running it

Open it through a web server, not by double-clicking `index.html`. GitHub Pages works, or locally:

```
python3 -m http.server
```

then go to http://localhost:8000. The sim itself also runs if you just open the file, but Experiment and the health check need a server because they load `sim.js` and `checks.js` in the background.

## Files

- `index.html` is the page
- `style.css` is all the styling
- `sim.js` is the simulation itself (no drawing, it runs the same in the page and in the background workers)
- `art.js` is the pixel art
- `app.js` is everything you see and click: the map, animal cards, charts and experiments
- `checks.js` is the health check that tests the sim for bugs
