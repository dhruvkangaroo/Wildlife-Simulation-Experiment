# Wildlife Simulation

A predator-prey sim of a small valley in the northern forest. There are 16 kinds of animals and every one of them makes its own decisions. 
- 16 kinds of animals each with their own behavior
- Various features:
    - Experiments 
    - Genes & Family Trees (diploid with 4 chromosone pairs)
    - Every animal has an energy store with a basal cost per tick, plus gut capacity and digestion time, thirst and stamina 
    - Lynx predation follows a Holling Type II functional response
    - 6 traits with 12 genes each, plus recessive lethal genes and neutral marker genes
    - Stats are a paired t-test, Hedges' g, Holm correction and 95% CIs
    
- Agent-based 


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
