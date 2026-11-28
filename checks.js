(function (root) {
'use strict';

function runChecks(ECO, opts, progress) {
  const days = opts.days || 120, seed = opts.seed || 1;
  const E = ECO, SPEC = E.SPECIES, NSP = SPEC.length;
  const key = function (k) { return SPEC.findIndex(function (s) { return s.key === k; }); };
  const res = [];
  const add = function (id, name, status, value, detail) { res.push({ id: id, name: name, status: status, value: value, detail: detail }); };

  {
    const a = E.createSim({ seed: seed }), b = E.createSim({ seed: seed });
    for (let t = 0; t < 2400; t++) { a.step(); b.step(); }
    let same = true;
    for (let s = 0; s < NSP; s++) if (a.pop[s] !== b.pop[s]) same = false;
    for (let i = 0; i <= Math.min(a.hiIndex, b.hiIndex) && same; i++) if (a.aX[i] !== b.aX[i]) same = false;
    add('determinism', 'Same seed gives the same world', same ? 'pass' : 'fail', same ? 'identical' : 'differs',
        'Two copies of world ' + seed + ' run side by side for two days must match exactly.');
  }

  const s = E.createSim({ seed: seed });
  const tpd = s.cfg.ticksPerDay;
  const bug = key('grasshopper');
  const sp = { wolf: key('wolf'), deer: key('deer'), moose: key('moose'), rabbit: key('rabbit') };
  const minPop = new Array(NSP).fill(1e9), hitZero = new Array(NSP).fill(-1);
  const N = s.species.length;
  const k0 = s.killTotal.slice();
  let nanFound = '', geneOut = 0, deaths = 0, starvedLying = 0, healthChecked = 0;
  let stuckStarve = 0, starveAll = 0, snowKill = 0, kidKill = 0;
  let fleeSamples = 0, fleeStalledWater = 0;
  let mateGo = 0, mateMet = 0;
  const mateMap = new Map(), fleeMem = new Map(), hist = new Map();
  let wolfDays = 0;
  const disPeak = [0, 0, 0, 0];

  for (let d = 0; d < days; d++) {
    for (let t = 0; t < tpd; t++) {
      s.step();
      if (t % 60) continue;
      const alive = new Set();
      for (let i = 0; i <= s.hiIndex; i++) {
        if (!s.aAlive[i]) continue;
        const id = s.aId[i], spi = s.aSp[i], spec = s.species[spi];
        alive.add(id);
        if (!nanFound && (!isFinite(s.aX[i]) || !isFinite(s.aY[i]) || !isFinite(s.aE[i]))) nanFound = spec.key + ' ' + id;
        let h = hist.get(id);
        if (!h) { h = { xs: [], sp: spi }; hist.set(id, h); }
        h.e = s.aE[i] / spec.maxE; h.th = s.aThirst[i]; h.hp = s.health(i); h.st = s.aState[i]; h.sink = s.snowNow > 0 ? s.sinkOf(i) : 0; h.kid = s.aAge[i] < spec.mature * 0.3;
        h.xs.push(s.aX[i], s.aY[i]); if (h.xs.length > 42) h.xs.splice(0, 2);
        if (!spec.aquatic && !spec.flies && spi !== 0) {
          const q = fleeMem.get(id);
          if (s.aState[i] === E.FLEE) {
            if (q) {
              fleeSamples++;
              const net = Math.hypot(s.aX[i] - q[0], s.aY[i] - q[1]);
              const tt = (s.aY[i] | 0) * s.W + (s.aX[i] | 0);
              if (net < 3 && s.terrain[tt] !== 0 && s.waterDist[tt] <= 1) fleeStalledWater++;
            }
            fleeMem.set(id, [s.aX[i], s.aY[i]]);
          } else fleeMem.delete(id);
        }
        const going = s.aState[i] === E.WANDER && s.aIntent[i] === 2;
        const m = mateMap.get(id);
        if (going && !m) { mateMap.set(id, tick0(s)); mateGo++; }
        if (m !== undefined && s.aState[i] === E.COURT) { mateMet++; mateMap.delete(id); }
        else if (m !== undefined && !going && s.tick - m > 900) mateMap.delete(id);
      }
      for (const [id, h] of hist) {
        if (alive.has(id)) continue;
        hist.delete(id);
        deaths++;
        const L = s.lineage(id);
        const cause = L ? L.cause : '';
        if (cause === 'starved' || cause === 'thirst') {
          starveAll++;
          healthChecked++;
          if (h.hp > 0.25) starvedLying++;
          const n = h.xs.length;
          if (n >= 4) {
            const net = Math.hypot(h.xs[0] - h.xs[n - 2], h.xs[1] - h.xs[n - 1]);
            if (net < 6 && h.st !== 0 && !s.species[h.sp].aquatic && h.sp !== bug) { if (h.sink >= 0.45) snowKill++; else if (h.kid) kidKill++; else stuckStarve++; }
          }
        }
      }
    }
    for (let k = 0; k < NSP; k++) {
      if (s.pop[k] < minPop[k]) minPop[k] = s.pop[k];
      if (s.pop[k] === 0 && hitZero[k] < 0 && !SPEC[k].eggWinter) hitZero[k] = d;
    }
    for (let k = 0; k < 4; k++) disPeak[k] = Math.max(disPeak[k], s.sickCount[k]);
    wolfDays += s.pop[sp.wolf];
    for (let i = 0; i <= s.hiIndex; i++) {
      if (!s.aAlive[i]) continue;
      for (let g = 0; g < s.NG; g++) {
        const v = s.GENES[g][i];
        if (!(v >= 0.59 && v <= 1.46)) geneOut++;
      }
    }
    if (progress && (d % 3 === 0 || d === days - 1)) progress(d + 1, days);
  }

  const lost = [];
  for (let k = 0; k < NSP; k++) if (hitZero[k] >= 0) lost.push(SPEC[k].name + ' (day ' + hitZero[k] + ')');
  add('extinction', 'No species dies out', lost.length ? 'fail' : 'pass', lost.length ? lost.join(', ') : 'all kept',
      'Every kind should still be in the valley at the end, without needing animals to wander in from outside.');
  const low = [];
  for (let k = 0; k < NSP; k++) {
    if (SPEC[k].eggWinter || hitZero[k] >= 0) continue;
    const cap = s.species[k].cap;
    if (minPop[k] < Math.max(2, cap * 0.04)) low.push(SPEC[k].name + ' ' + minPop[k] + '/' + cap);
  }
  add('lowpop', 'No species falls dangerously low', low.length > 2 ? 'fail' : low.length ? 'warn' : 'pass',
      low.length ? low.join(', ') : 'all above 4% of capacity',
      'The lowest count of each kind against how many the valley can hold. Very low numbers are one bad winter from extinction.');
  const stuckPct = deaths ? stuckStarve / deaths * 100 : 0;
  add('stuck', 'Animals do not starve stuck in one spot', stuckPct > 2 ? 'fail' : stuckPct > 1 ? 'warn' : 'pass',
      stuckPct.toFixed(2) + '% of deaths' + (snowKill || kidKill ? ' (not counted: ' + [snowKill ? snowKill + ' knee-deep or deeper in snow' : '', kidKill ? kidKill + ' young left at a den' : ''].filter(Boolean).join(', ') + ')' : ''),
      'Deaths from hunger or thirst of an animal that had barely moved for a day (fish and grasshoppers left out: neither travels that far). Winter starvation on the move is natural, and so is a deer that dies yarded up knee-deep or deeper in snow, or a pup that waits at the den for food that never comes; starving in place anywhere else is a bug. Target under 1%.');
  const lying = healthChecked ? starvedLying / healthChecked * 100 : 0;
  add('health', 'Health bar is low before a starvation death', lying > 5 ? 'fail' : lying > 1 ? 'warn' : 'pass',
      lying.toFixed(1) + '% showed over 25%',
      'Of the animals that starved or died of thirst, how many had a health bar above a quarter shortly before.');
  const stall = fleeSamples ? fleeStalledWater / fleeSamples * 100 : 0;
  add('banks', 'Fleeing animals are not pinned at water', stall > 25 ? 'fail' : stall > 15 ? 'warn' : 'pass',
      stall.toFixed(1) + '% of flight time',
      'Share of fleeing time spent barely moving on land at a river or lake edge. Standing out in the water, where hunters will not follow, counts as an escape, not a stall.');
  const wk = ['deer', 'moose', 'rabbit', 'beaver'].reduce(function (a, k) { const p = key(k); return a + (s.killTotal[sp.wolf * N + p] - k0[sp.wolf * N + p]); }, 0);
  const rate = wolfDays ? wk / wolfDays : 0;
  add('hunting', 'Wolves make kills', rate < 0.02 ? 'fail' : rate < 0.035 ? 'warn' : 'pass',
      rate.toFixed(3) + ' kills per wolf per day', 'Real wolves kill something every few days; far fewer means the hunt is broken.');
  const mp = mateGo ? mateMet / mateGo * 100 : 100;
  add('mates', 'Animals reach the mate they heard', mateGo < 5 ? 'warn' : mp < 50 ? 'fail' : mp < 65 ? 'warn' : 'pass',
      mateGo < 5 ? 'too few to judge' : Math.round(mp) + '% of ' + mateGo, 'Of the animals that set off towards a calling mate, how many reached it and courted.');
  const dd = s.disDeaths;
  const names = ['mange', 'winter ticks', 'brainworm', 'tularemia'];
  const seen = names.filter(function (n, k) { return disPeak[k] > 0; });
  add('disease', 'Disease appears and burns out', seen.length < 2 ? 'warn' : 'pass',
      seen.length + ' of 4 seen; deaths ' + Array.from(dd).map(function (v, k) { return names[k] + ' ' + v; }).join(', '),
      'Over a year most of the four should show up. Whether any of them wiped a species out is caught by the extinction check.');
  add('nan', 'No broken numbers', nanFound ? 'fail' : 'pass', nanFound ? 'NaN in ' + nanFound : 'none', 'Positions and energy must always be real numbers.');
  add('genes', 'Genes stay in range', geneOut ? 'fail' : 'pass', geneOut ? geneOut + ' out of range' : 'all in range', 'Every inherited trait must stay between 0.6 and 1.45 of the species norm.');
  let damOk = 0, damBad = 0;
  for (let dI = 0; dI < s.damN; dI++) {
    const x = s.damX[dI], y = s.damY[dI], ax = s.damAx[dI], ay = s.damAy[dI], hw = s.damHalf[dI];
    if (s.damBreached[dI]) continue;
    const end = function (k) { return s.terrain[((y + ay * k) | 0) * s.W + ((x + ax * k) | 0)]; };
    if (end(hw + 1.2) !== 0 && end(-hw - 1.2) !== 0) damOk++; else damBad++;
  }
  add('dams', 'Beaver dams reach from bank to bank', damBad > damOk ? 'fail' : damBad ? 'warn' : 'pass',
      (damOk + damBad) ? damOk + ' of ' + (damOk + damBad) : 'no dams yet', 'A standing dam should have dry ground just past both ends.');
  return { seed: seed, days: days, results: res, pops: Array.from(s.pop), species: SPEC.map(function (x) { return x.key; }) };
}
function tick0(s) { return s.tick; }

root.WILDLAND_CHECKS = { runChecks: runChecks };
if (typeof module !== 'undefined' && module.exports) module.exports = root.WILDLAND_CHECKS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
