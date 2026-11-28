(function () {
'use strict';
const PAL = ART.PAL, SP = ECO.SPECIES, NSP = SP.length, TILE = 16;
const cycBar = document.getElementById('fcycle');
let cyc = null;
const NFRAMES = ART.NF || 8;
const KEYI = ECO.KEY;

function bake(pix) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, pix.w); c.height = Math.max(1, pix.h);
  const g = c.getContext('2d');
  for (let y = 0; y < pix.h; y++) for (let x = 0; x < pix.w; x++) {
    const v = pix.d[y * pix.w + x];
    if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); }
  }
  return c;
}
const SHADOW = [];
for (let k = 0; k < 24; k++) {
  const rw = 1 + k, rh = Math.max(1, Math.round(rw * 0.4));
  const cv = document.createElement('canvas');
  cv.width = rw * 2 + 2; cv.height = rh * 2 + 2;
  const sg = cv.getContext('2d');
  sg.fillStyle = '#0c1208';
  sg.beginPath(); sg.ellipse(rw + 1, rh + 1, rw, rh, 0, 0, 6.2832); sg.fill();
  SHADOW.push(cv);
}
let SUN_DX = 0, SUN_K = 1;
function sunForFrame() {
  const p = sim.dayPhase ? sim.dayPhase() : 0.36, L = sim.light ? sim.light() : 1;
  const side = Math.max(-1, Math.min(1, (p - 0.36) / 0.31));
  SUN_DX = side;
  const wk = sim.wxKind || 0;
  SUN_K = Math.max(0, Math.min(1, (L - 0.25) / 0.5)) * (wk === 0 ? 1 : wk === 1 ? 0.45 : wk === 4 ? 0.25 : 0.3);
}
function stampShadow(g, shw, alpha) {
  const k = Math.max(0, Math.min(SHADOW.length - 1, Math.round(shw) - 1));
  const cv = SHADOW[k];
  g.globalAlpha = alpha * (0.35 + 0.65 * SUN_K);
  g.drawImage(cv, -cv.width / 2 + Math.round(SUN_DX * shw * 0.45), 1 - cv.height / 2);
  g.globalAlpha = 1;
}

const NPOSE = 8;
const SHEET = {};
const WINTER_COATS = {
  rabbit: { '#d2b48c': '#eef4f8', '#a8865f': '#c6d6e2', '#e6cfac': '#f8fbfd', '#e8d9bd': '#f7f2e6' },
  deer:   { '#8a6540': '#8a7a68', '#5e4228': '#574c40', '#b08457': '#a89684' },
  moose:  { '#5e4530': '#5a5046', '#7a5c40': '#786c5e', '#36261a': '#322c25' },
  fox:    { '#e07b3c': '#e8956a', '#a8491a': '#b56742', '#f0a060': '#f4b588' },
  wolf:   { '#9aa0ab': '#aeb4be', '#5e6570': '#6e7580' },
  lynx:   { '#bcab8e': '#cfc6b4', '#d8c9ae': '#e8e2d4', '#8c7a5e': '#9d9484' },
  beaver: { '#6d4b31': '#6a4f3a', '#8c6744': '#866a50' }
};
function recoat(pix, map) {
  const d = pix.d.slice();
  for (let k = 0; k < d.length; k++) { const c = d[k]; if (c && map[c]) d[k] = map[c]; }
  return { w: pix.w, h: pix.h, d: d };
}

function buildVariant(key, v) {
  const coat = (v & 4) ? WINTER_COATS[key] : null;
  const out = [];
  for (let pose = 0; pose < NPOSE; pose++) {
    const frames = [];
    for (let f = 0; f < NFRAMES; f++) {
      let pix = ART.ANIMALS[key](f, pose, v & 3);
      const eyeAt = pix.eye;
      if (coat) pix = recoat(pix, coat);
      const fr = bake(pix);
      fr.eye = eyeAt;
      frames.push(fr);
    }
    out.push(frames);
  }
  const spec = SPBY[key];
  if (spec && spec.aquatic) tintUnderwater(out);
  return out;
}
function tintUnderwater(poses) {
  for (let p = 0; p < poses.length; p++) poses[p] = poses[p].map(function (cv) {
    const c2 = document.createElement('canvas');
    c2.width = cv.width; c2.height = cv.height;
    const g2 = c2.getContext('2d');
    g2.imageSmoothingEnabled = false;
    g2.drawImage(cv, 0, 0);
    g2.globalCompositeOperation = 'source-atop';
    g2.fillStyle = 'rgba(26,82,128,.46)';
    g2.fillRect(0, 0, c2.width, c2.height);
    return c2;
  });
}
const SPBY = {};
for (const s of SP) SPBY[s.key] = s;
const COAT = new WeakMap();
function coatFrame(img, tone) {
  if (!tone || !img) return img;
  let arr = COAT.get(img);
  if (!arr) { arr = []; COAT.set(img, arr); }
  const k = tone + 10;
  if (arr[k]) return arr[k];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0);
  if (tone === 5) {
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    const ex = img.eye ? img.eye[0] : -9, ey = img.eye ? img.eye[1] : -9;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const o = (y * c.width + x) * 4;
      if (px[o + 3] < 128) continue;
      if (Math.abs(x - ex) <= 0 && Math.abs(y - ey) <= 0) continue;
      const lum = px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11;
      const A = (xx, yy) => xx < 0 || yy < 0 || xx >= c.width || yy >= c.height ? 0 : px[(yy * c.width + xx) * 4 + 3];
      const edge = A(x - 1, y) < 128 || A(x + 1, y) < 128 || A(x, y - 1) < 128 || A(x, y + 1) < 128;
      if ((edge && lum < 70) || lum < 30) continue;
      const t = Math.pow(Math.min(1, Math.max(0.25, lum / 160)), 0.5);
      px[o] = Math.round(196 + 56 * t); px[o + 1] = Math.round(190 + 58 * t); px[o + 2] = Math.round(178 + 62 * t);
    }
    g.putImageData(d, 0, 0);
    c.eye = img.eye;
    arr[k] = c;
    return c;
  }
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = tone === 5 ? 'rgba(248,246,238,.6)' : tone === -5 ? 'rgba(18,16,16,.66)' :
    tone < 0 ? 'rgba(20,12,6,' + (0.13 * -tone) + ')' : 'rgba(255,246,228,' + (0.12 * tone) + ')';
  g.fillRect(0, 0, c.width, c.height);
  c.eye = img.eye;
  arr[k] = c;
  return c;
}
const OLD = new WeakMap();
function oldFrame(img, level) {
  if (!img || !img.eye) return img;
  let arr = OLD.get(img);
  if (!arr) { arr = []; OLD.set(img, arr); }
  if (arr[level]) return arr[level];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  const ex = img.eye[0], ey = img.eye[1], R = 3 + level * 1.5;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const o = (y * c.width + x) * 4;
    if (px[o + 3] < 128) continue;
    const lum = px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11;
    if (lum < 40) continue;
    const dd = Math.hypot(x - ex, y - ey);
    let k = dd < R ? (1 - dd / R) * (0.45 + 0.2 * level) : 0;
    const dull = 0.08 * level;
    const grey = lum * 0.85 + 60;
    for (let ch = 0; ch < 3; ch++) {
      let v = px[o + ch];
      v = v + (lum - v) * dull;
      v = v + (grey - v) * k;
      px[o + ch] = Math.max(0, Math.min(255, Math.round(v)));
    }
  }
  g.putImageData(d, 0, 0);
  c.eye = img.eye;
  arr[level] = c;
  return c;
}
const SICK = new WeakMap();
function sickFrame(img, kind, level) {
  if (!img) return img;
  let arr = SICK.get(img);
  if (!arr) { arr = []; SICK.set(img, arr); }
  const k = kind * 4 + level;
  if (arr[k]) return arr[k];
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const o = (y * c.width + x) * 4;
    if (px[o + 3] < 128) continue;
    const lum = px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11;
    if (lum < 40) continue;
    const h = (((x * 73856093) ^ (y * 19349663) ^ (x * y * 83492791)) >>> 0) % 1000 / 1000;
    if (kind === 1) {
      const hb = ((((x >> 1) * 2654435761) ^ ((y >> 1) * 40503)) >>> 0) % 1000 / 1000;
      if (hb < level * 0.13 + (h < 0.15 ? 0.05 : 0)) { px[o] = 186; px[o + 1] = 150; px[o + 2] = 140; }
    } else {
      const t = 0.18 + level * 0.14;
      px[o] = px[o] + (196 - px[o]) * t; px[o + 1] = px[o + 1] + (190 - px[o + 1]) * t; px[o + 2] = px[o + 2] + (180 - px[o + 2]) * t;
    }
  }
  g.putImageData(d, 0, 0);
  c.eye = img.eye;
  arr[k] = c;
  return c;
}
function sheetOf(key, v) {
  let byV = SHEET[key];
  if (!byV) byV = SHEET[key] = [];
  if (!byV[v]) byV[v] = buildVariant(key, v);
  return byV[v];
}
for (const s of SP) sheetOf(s.key, 0);
const SPK_RABBIT = SP.findIndex(function (s) { return s.key === 'rabbit'; });
const SC = ART.SCENERY;
const bySeason = function (fn, variants) {
  return [0, 1, 2, 3].map(function (se) {
    return variants.map(function (v) { return bake(fn(v, se)); });
  });
};
const TREE = bySeason(SC.tree, [0, 1]);
const CONIFER = bySeason(SC.conifer, [0, 1]);
const SHRUB = bySeason(SC.shrub, [0, 1]);
const FERN = bySeason(SC.fern, [0, 1]);
const LOG = bySeason(SC.log, [0, 1]);
const ROCKS = bySeason(SC.rockPile, [0, 1]);
const SCREE = bySeason(SC.scree, [0, 1]);
const REED = bySeason(SC.reed, [0, 1]);
const FLOWER = bySeason(SC.flower, [0, 1, 2, 3]);
const BUSH = bySeason(SC.bush, [0, 1, 2, 3, 4, 5, 6]);
const LILY = [bake(SC.lily(0)), bake(SC.lily(1))];
const NOLILY = (function () { const c = document.createElement('canvas'); c.width = 1; c.height = 1; return [c, c]; })();
const LILYSET = [LILY, LILY, LILY, NOLILY];
const TUFT = [0, 1, 2, 3].map(function (se) {
  const out = [];
  for (let lv = 0; lv <= 5; lv++) out.push([0, 1].map(function (v) { return bake(SC.tuft(lv / 5, v, se)); }));
  return out;
});
const BONES = {};
const BONE_WEAR = [0.05, 0.2, 0.55, 0.85];
const BONE_MEAT = [1, 0, 0, 0];
const NEST_IMG = new Map();
function nestImg(n) {
  const sp2 = SP[sim.nestSp[n]].key, yrs = Math.min(8, sim.nestYears[n] || 1);
  const key = n + ':' + sp2 + ':' + yrs;
  let c = NEST_IMG.get(key);
  if (c) return c;
  const eagle = sp2 === 'eagle';
  const w = eagle ? 26 + yrs * 2 : 19, h = eagle ? 9 + Math.round(yrs * 0.9) : 8;
  c = document.createElement('canvas'); c.width = w + 4; c.height = h + 4;
  const g = c.getContext('2d');
  let r = (n * 9301 + 49297) % 233280;
  const rnd = function () { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  g.fillStyle = '#140d07';
  g.beginPath(); g.ellipse(w / 2 + 2, h / 2 + 3, w / 2 + 1.5, h / 2 + 1.5, 0, 0, 6.2832); g.fill();
  g.fillStyle = '#5a4128';
  g.beginPath(); g.ellipse(w / 2 + 2, h / 2 + 3, w / 2, h / 2, 0, 0, 6.2832); g.fill();
  const cols = eagle ? ['#6b4f33', '#80613f', '#5a422b', '#93785a', '#a08865'] : ['#4a3a2a', '#5e4a35', '#6e583f'];
  const nst = eagle ? 26 + yrs * 6 : 14;
  for (let k = 0; k < nst; k++) {
    const yy = 3 + rnd() * h, len = 4 + rnd() * (eagle ? 9 : 5), ang = (rnd() - 0.5) * 0.9;
    const xx = 2 + rnd() * (w - len);
    g.strokeStyle = cols[(rnd() * cols.length) | 0]; g.lineWidth = 1;
    g.beginPath(); g.moveTo(Math.round(xx), Math.round(yy)); g.lineTo(Math.round(xx + Math.cos(ang) * len), Math.round(yy + Math.sin(ang) * len)); g.stroke();
  }
  g.fillStyle = eagle ? '#b49a74' : '#8e7656';
  for (let k = 0; k < w; k += 2) g.fillRect(2 + k, 3 + Math.round(Math.sin(k * 1.7 + n) * 0.8), 2, 1);
  g.fillStyle = eagle ? '#7d7348' : '#5a4f45';
  g.beginPath(); g.ellipse(w / 2 + 2, 4, w * 0.3, Math.max(1.5, h * 0.18), 0, 0, 6.2832); g.fill();
  NEST_IMG.set(key, c);
  return c;
}
function nestLift(n) {
  if (sim.nestCliff[n]) return 6;
  const b = sim.nestTree[n];
  if (b < 0) return 6;
  const img = (sim.trKind[b] ? CONIFER : TREE)[sim.season()][b & 1];
  return Math.round(img.height * (sim.trKind[b] ? 0.55 : 0.6));
}
function drawNest(g, n, sx, sy) {
  const img = nestImg(n), lift = nestLift(n);
  const nx = Math.round(sim.nestX[n] * TILE - sx), ny = Math.round(sim.nestY[n] * TILE - sy) - lift;
  g.drawImage(img, nx - (img.width >> 1), ny - (img.height >> 1));
  if (zoom <= 1) return;
  const key = SP[sim.nestSp[n]].key, eagle = key === 'eagle';
  let eggs = 0, chicks = [];
  for (let i = 0; i <= sim.hiIndex; i++) {
    if (!sim.aAlive[i] || sim.aNest[i] !== n || !sim.isYoung(i)) continue;
    if (sim.aEggT[i] > 0) eggs++; else if (sim.aState[i] === ECO.REST && Math.abs(sim.aX[i] - sim.nestX[n]) < 0.6) chicks.push(i);
  }
  let sitting = false;
  for (let i = 0; i <= sim.hiIndex && !sitting; i++)
    if (sim.aAlive[i] && sim.aNest[i] === n && !sim.isYoung(i) && sim.aState[i] === ECO.REST &&
        Math.abs(sim.aX[i] - sim.nestX[n]) < 0.8 && Math.abs(sim.aY[i] - sim.nestY[n]) < 0.8) sitting = true;
  const top = ny - (img.height >> 1) + 2;
  let feeding = false;
  for (let i = 0; i <= sim.hiIndex && !feeding; i++)
    if (sim.aAlive[i] && sim.aNest[i] === n && !sim.isYoung(i) && (sim.aIntent[i] === 10) &&
        Math.abs(sim.aX[i] - sim.nestX[n]) < 1.4 && Math.abs(sim.aY[i] - sim.nestY[n]) < 1.4) feeding = true;
  if (eggs && !sitting) {
    for (let k = 0; k < eggs; k++) {
      const ex = nx - (eggs - 1) * 2 + k * 4 - 1;
      g.fillStyle = eagle ? '#e9e3d2' : '#7fb0a2';
      g.fillRect(ex, top, 3, 2); g.fillRect(ex, top - 1, 2, 1);
      if (!eagle) { g.fillStyle = '#3d4d40'; g.fillRect(ex + 1, top, 1, 1); }
    }
  }
  const shown = chicks.slice(0, 4), gap = Math.min(5, Math.max(3, Math.floor((img.width - 8) / Math.max(1, shown.length))));
  shown.forEach(function (i, k) {
    const age = sim.aAge[i] / (sim.species[sim.aSp[i]].mature || 1);
    const big = Math.min(1, age * 18);
    const beg = feeding ? 2 + Math.round(Math.abs(Math.sin(clockT * 7 + k)) * 1.5) : 0;
    const cx = nx - Math.round((shown.length - 1) * gap / 2) + k * gap - 1, cy = top + 1 - Math.round(big) - beg;
    g.fillStyle = eagle ? (big > 0.6 ? '#4e3b28' : '#cfc9bd') : '#2f2f36';
    g.fillRect(cx - 1, cy, 4, 3 + Math.round(big));
    g.fillStyle = eagle ? '#e0b43a' : (feeding || (clockT * 3 + k) % 2 < 1 ? '#d8505e' : '#2f2f36');
    g.fillRect(cx + 2, cy + 1, 2, 1);
    g.fillStyle = '#0b0b0b'; g.fillRect(cx + 1, cy + 1, 1, 1);
  });
}
const DEAD_IMG = new WeakMap(), DEAD_UP = new WeakMap();
function bellyUp(img) {
  let c = DEAD_UP.get(img);
  if (c) return c;
  const w = img.width, h = img.height;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.translate(0, h); g.scale(1, -1); g.drawImage(img, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let k = 0; k < p.length; k += 4) {
    const lum = p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11;
    p[k] = p[k] * 0.5 + lum * 0.5 + 18; p[k + 1] = p[k + 1] * 0.5 + lum * 0.5 + 14; p[k + 2] = p[k + 2] * 0.5 + lum * 0.5 + 6;
  }
  g.putImageData(d, 0, 0);
  DEAD_UP.set(img, c);
  return c;
}
function deadFrame(img) {
  let c = DEAD_IMG.get(img);
  if (c) return c;
  const w = img.width, h = img.height;
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const tg = t.getContext('2d'); tg.drawImage(img, 0, 0);
  const p = tg.getImageData(0, 0, w, h).data;
  const on = (x, y) => p[(y * w + x) * 4 + 3] > 20;
  let top = h, bot = -1, lft = w, rgt = -1;
  const rowN = new Array(h).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { rowN[y]++; if (y < top) top = y; if (y > bot) bot = y; if (x < lft) lft = x; if (x > rgt) rgt = x; }
  if (bot < 0) { DEAD_IMG.set(img, img); return img; }
  const bw = rgt - lft + 1;
  const run = y => { let best = 0, n = 0; for (let x = lft; x <= rgt; x++) { if (on(x, y)) { n++; if (n > best) best = n; } else n = 0; } return best; };
  let belly = bot;
  while (belly > top && run(belly) < 0.42 * bw) belly--;
  const colTop = x => { for (let y = top; y <= belly; y++) if (on(x, y)) return y; return -1; };
  let hiL = h, hiR = h;
  for (let x = lft; x < lft + bw * 0.35; x++) { const y = colTop(x); if (y >= 0 && y < hiL) hiL = y; }
  for (let x = rgt; x > rgt - bw * 0.35; x--) { const y = colTop(x); if (y >= 0 && y < hiR) hiR = y; }
  const headR = hiR <= hiL;
  const mids = [];
  for (let x = Math.round(lft + bw * 0.3); x <= lft + bw * 0.7; x++) { const y = colTop(x); if (y >= 0) mids.push(y); }
  mids.sort((a, b) => a - b);
  const back = mids.length ? mids[mids.length >> 1] : top;
  const legLen = bot - belly;
  const pad = Math.max(2, Math.round(legLen * 0.9));
  const ow = w + pad * 2, oh = (belly - Math.min(top, back)) + 4 + Math.ceil(legLen * 0.55);
  c = document.createElement('canvas'); c.width = ow; c.height = oh;
  const g = c.getContext('2d');
  const o = g.createImageData(ow, oh), q = o.data;
  const base = Math.min(top, back);
  const put = (x, y, si) => {
    if (x < 0 || y < 0 || x >= ow || y >= oh) return;
    const r = p[si], gg = p[si + 1], b = p[si + 2], lum = r * 0.3 + gg * 0.59 + b * 0.11, di = (y * ow + x) * 4;
    q[di] = (r * 0.55 + lum * 0.45) * 0.8; q[di + 1] = (gg * 0.55 + lum * 0.45) * 0.78; q[di + 2] = (b * 0.55 + lum * 0.45) * 0.78; q[di + 3] = 255;
  };
  const mid = lft + bw / 2;
  for (let y = belly + 1; y <= bot; y++) for (let x = lft; x <= rgt; x++) if (on(x, y)) {
    const d = y - belly, fwd = (x > mid) ? 1 : -1;
    put(x + pad + fwd * Math.round(d * 0.7), belly - base + 1 + Math.round(d * 0.5), (y * w + x) * 4);
  }
  const step = headR ? 1 : -1;
  let neck = -1;
  for (let x = Math.round(mid); x >= lft && x <= rgt; x += step) { const ct = colTop(x); if (ct >= 0 && ct < back - 1) { neck = x; break; } }
  const inHead = (x, y) => neck >= 0 && (headR ? x >= neck : x <= neck) && y < back + 2;
  for (let y = top; y <= belly; y++) for (let x = lft; x <= rgt; x++) if (on(x, y) && !inHead(x, y)) put(x + pad, y - base + 1, (y * w + x) * 4);
  if (neck >= 0) {
    const px = neck, py = back + 2, th = 1.15 * step, co = Math.cos(th), si = Math.sin(th);
    const R = Math.max(h, w);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const sx = Math.round(px + co * dx + si * dy), sy = Math.round(py - si * dx + co * dy);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h || !on(sx, sy) || !inHead(sx, sy)) continue;
      const oy = py + dy - base + 1; if (oy > belly - base + 2) continue;
      put(px + dx + pad, oy, (sy * w + sx) * 4);
    }
  }
  g.putImageData(o, 0, 0);
  const d2 = g.getImageData(0, 0, ow, oh).data;
  let t2 = oh, b2 = -1;
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) if (d2[(y * ow + x) * 4 + 3]) { if (y < t2) t2 = y; b2 = y; break; }
  let bb = -1; for (let y = oh - 1; y >= 0 && bb < 0; y--) for (let x = 0; x < ow; x++) if (d2[(y * ow + x) * 4 + 3]) { bb = y; break; }
  const f = document.createElement('canvas'); f.width = ow; f.height = Math.max(1, bb - t2 + 1);
  f.getContext('2d').drawImage(c, 0, -t2);
  DEAD_IMG.set(img, f);
  return f;
}
const DEN_IMG = {};
function denImg(kind, se) {
  if (kind === 'bear') return bearDenImg(se);
  const key = kind + (kind === 'fox' ? se : '');
  if (DEN_IMG[key]) return DEN_IMG[key];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const W2 = kind === 'fox' ? 34 : 34, H2 = kind === 'fox' ? 20 : 17;
  c.width = W2; c.height = H2;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const inEll = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const hsh = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;
  if (kind === 'fox') {
    const snow = se === 3, autumn = se === 2;
    const top = snow ? ['#eef3f8', '#d3dde8'] : autumn ? ['#8a7a3c', '#6f6230'] : ['#5f7a36', '#4d662b'];
    const bank = (x, y) => inEll(x, y, 17, 14.5, 14.5, 11) && y <= 13;
    let topY = [];
    for (let x = 0; x < W2; x++) { topY[x] = 99; for (let y = 0; y < H2; y++) if (bank(x, y)) { topY[x] = y; break; } }
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      if (!bank(x, y)) continue;
      const dy = y - topY[x];
      let col;
      if (dy < 2 + (hsh(x, 1) % 3 === 0 ? 1 : 0)) col = hsh(x, y) < 25 ? top[1] : top[0];
      else col = y < 9 ? '#7d5a36' : y < 12 ? '#6b4b2c' : '#5a3e24';
      if (dy >= 2 && hsh(x, y) < 8) col = '#94704a';
      px(x, y, col);
    }
    { const d0 = g.getImageData(0, 0, W2, H2), p0 = d0.data;
      const op = (x, y) => x >= 0 && y >= 0 && x < W2 && y < H2 && p0[(y * W2 + x) * 4 + 3] > 200;
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++)
        if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y + 1)) && y < 13) px(x, y, '#181410'); }
    for (let y = 11; y < H2; y++) for (let x = 0; x < W2; x++) {
      const r = ((x + 0.5 - 15) / 13) ** 2 + ((y + 0.5 - 15.5) / 4.6) ** 2;
      if (r > 1 || (r > 0.62 && hsh(x, y) < 45 + (r - 0.62) * 120)) continue;
      let col = y < 14 ? '#a5804f' : y < 17 ? '#b18c5a' : '#9c7748';
      if (hsh(x, y) < 12) col = '#c49e6a'; else if (hsh(x, y) > 90) col = '#7e5d39';
      if (snow && r > 0.45 && hsh(x, y) < 75) col = hsh(x, y) < 30 ? '#d3dde8' : '#e7edf3';
      px(x, y, col);
    }
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      if (!inEll(x, y, 12, 12.2, 3.5, 4.4) || y > 12) continue;
      px(x, y, y < 10 ? '#1c130b' : '#0c0805');
    }
    for (let x = 9; x <= 15; x++) px(x, 13, '#c19a66');
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (inEll(x, y, 25.5, 11.6, 1.8, 2.1) && y <= 12) px(x, y, '#120c07');
    px(5, 15, '#ece4d0'); px(6, 15, '#e0d6bf'); px(7, 15, '#ece4d0'); px(4, 14, '#ece4d0'); px(8, 16, '#ece4d0');
    px(21, 17, '#d8cdb4'); px(22, 17, '#d8cdb4');
    if (!snow) for (const tx of [7, 13, 22, 27]) { const ty = topY[tx]; if (ty < 99) { px(tx, ty - 1, top[1]); px(tx + 1, ty - 2, top[1]); } }
    DEN_IMG[key] = c;
    return c;
  } else {
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      if (!inEll(x, y, 17, 16, 16.5, 14) || y > 14) continue;
      px(x, y, y < 5 ? '#6e5236' : y < 10 ? '#5c4329' : '#4a341f');
    }
    const st = ['#a78a62', '#8f7450', '#b89a70'];
    const sticks = [[6,9,7,-1],[13,4,8,1],[20,8,7,-1],[9,12,9,1],[17,11,8,0],[11,6,5,0],[23,12,6,1],[4,13,5,0],[15,2,4,0]];
    sticks.forEach(function (q, k) { for (let t = 0; t < q[2]; t++) { const x = q[0] + t, y = q[1] + Math.round(t * q[3] * 0.25); if (inEll(x, y, 17, 16, 16.5, 14) && y <= 14) px(x, y, st[k % 3]); } });
    g.fillStyle = 'rgba(190,225,245,.55)'; g.fillRect(1, 15, W2 - 2, 1);
    g.fillStyle = 'rgba(40,80,115,.5)'; g.fillRect(0, 16, W2, 1);
  }
  const d = g.getImageData(0, 0, W2, H2), p = d.data, o = new Uint8ClampedArray(p);
  const op = (x, y) => x >= 0 && y >= 0 && x < W2 && y < H2 && p[(y * W2 + x) * 4 + 3] > 200;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (op(x, y)) continue;
    if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1)) { const k = (y * W2 + x) * 4; o[k] = 24; o[k + 1] = 20; o[k + 2] = 14; o[k + 3] = 255; }
  }
  g.putImageData(new ImageData(o, W2, H2), 0, 0);
  return (DEN_IMG[kind] = c);
}
function bearDenImg(snowy) {
  const key = 'bear' + (snowy ? 1 : 0);
  if (DEN_IMG[key]) return DEN_IMG[key];
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const W2 = 30, H2 = 18; c.width = W2; c.height = H2;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const inEll = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const hsh = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (!inEll(x, y, 15, 15, 14, 11) || y > 15) continue;
    let col = y < 8 ? '#5b4630' : y < 12 ? '#4c3a27' : '#3f2f1f';
    if (hsh(x, y) < 10) col = '#6d5639';
    if (snowy) {
      const top = ((x + 0.5 - 15) / 14) ** 2 + ((y + 0.5 - 15) / 11) ** 2;
      if (y < 11 || top > 0.72) col = hsh(x, y) < 22 ? '#d3dde8' : '#edf2f7';
    }
    px(x, y, col);
  }
  const root = snowy ? '#6a5338' : '#7a6142';
  for (const q of [[6, 6, 1], [9, 4, 1], [20, 4, -1], [23, 6, -1]]) {
    for (let t = 0; t < 7; t++) { const x = q[0] + t * q[2], y = q[1] + Math.round(Math.abs(t - 3) * 0.6); if (x >= 0 && x < W2) px(x, y, root); }
  }
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (!inEll(x, y, 15, 13.5, 4.2, 4.6) || y > 14) continue;
    px(x, y, y < 11 ? '#1a120a' : '#0b0704');
  }
  if (snowy) { for (let x = 11; x <= 19; x++) px(x, 15, hsh(x, 15) < 40 ? '#d3dde8' : '#f3f6fa'); px(13, 9, '#f6f9fc'); px(16, 8, '#f6f9fc'); }
  else for (let x = 10; x <= 20; x++) px(x, 15, '#7d6a4c');
  const d = g.getImageData(0, 0, W2, H2), p = d.data, o = new Uint8ClampedArray(p);
  const op = (x, y) => x >= 0 && y >= 0 && x < W2 && y < H2 && p[(y * W2 + x) * 4 + 3] > 200;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (op(x, y)) continue;
    if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1)) { const k = (y * W2 + x) * 4; o[k] = 24; o[k + 1] = 20; o[k + 2] = 14; o[k + 3] = 255; }
  }
  g.putImageData(new ImageData(o, W2, H2), 0, 0);
  return (DEN_IMG[key] = c);
}
function siteImg(kind, snowy, fresh, vr) {
  const key = 'site' + kind + (snowy ? 's' : '') + (fresh ? 'f' : '') + vr;
  if (DEN_IMG[key]) return DEN_IMG[key];
  if (kind === 1) {
    const base = denImg('fox', snowy ? 3 : 1);
    if (fresh) return (DEN_IMG[key] = base);
    const c0 = document.createElement('canvas'); c0.width = base.width; c0.height = base.height;
    const g0 = c0.getContext('2d'); g0.drawImage(base, 0, 0);
    g0.globalCompositeOperation = 'source-atop';
    g0.fillStyle = snowy ? 'rgba(236,242,248,.55)' : 'rgba(96,120,58,.55)'; g0.fillRect(0, 12, c0.width, c0.height - 12);
    return (DEN_IMG[key] = c0);
  }
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const W2 = 32, H2 = 20; c.width = W2; c.height = H2;
  const px = (x, y, col) => { if (x >= 0 && y >= 0 && x < W2 && y < H2) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } };
  const inEll = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const hsh = (x, y) => (((x * 73856093) ^ (y * 19349663) ^ (vr * 83492791)) >>> 0) % 100;
  const SN = ['#eef3f8', '#d3dde8'];
  if (kind === 0) {
    const rocks = [[9 + vr, 12, 7.5, 6], [21 - vr, 11, 8, 6.5], [15, 7, 6, 5]];
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      for (let r = 0; r < rocks.length; r++) {
        const q = rocks[r];
        if (!inEll(x, y, q[0], q[1], q[2], q[3])) continue;
        const top = ((x + 0.5 - q[0]) / q[2]) ** 2 + ((y + 0.5 - q[1] + q[3] * 0.4) / q[3]) ** 2 < 0.55;
        let col = y < q[1] - 1 ? '#9a9a90' : y < q[1] + 2 ? '#84847b' : '#6c6c64';
        if (hsh(x, y) < 12) col = '#a8a89e'; else if (hsh(x, y) > 92) col = '#5e5e57';
        if (snowy && top) col = hsh(x, y) < 25 ? SN[1] : SN[0];
        px(x, y, col);
      }
    }
    for (let y = 9; y < 17; y++) for (let x = 13; x < 19; x++) if (inEll(x, y, 15.5, 14, 2.6, 3.6)) px(x, y, y < 13 ? '#16120d' : '#0a0806');
    if (fresh) for (let x = 11; x <= 20; x++) px(x, 17 + (x & 1), hsh(x, 3) < 50 ? '#9c7a50' : '#86683f');
  } else if (kind === 2) {
    const fl = vr & 1;
    const X = (x) => fl ? W2 - 1 - x : x;
    for (let x = 12; x < 31; x++) for (let y = 12; y < 16; y++) {
      const col = y === 12 ? '#7a5a3a' : y === 15 ? '#3e2b1a' : '#5e432a';
      px(X(x), y, (snowy && y === 12) ? SN[0] : col);
    }
    for (let x = 14; x < 31; x += 4) px(X(x), 13 + (x % 3 === 0 ? 1 : 0), '#4a3420');
    for (let y = 0; y < H2; y++) for (let x = 0; x < 16; x++) {
      if (!inEll(x, y, 8, 9, 7.5, 8.5) || y > 15) continue;
      let col = hsh(x, y) < 30 ? '#4a3826' : hsh(x, y) < 60 ? '#5a4530' : '#3c2c1d';
      if (hsh(x, y) > 93) col = '#7d6a55';
      if (snowy && ((x + 0.5 - 8) / 7.5) ** 2 + ((y + 0.5 - 4) / 5) ** 2 < 0.7 && y < 6) col = SN[0];
      px(X(x), y, col);
    }
    for (const q of [[1, 3], [0, 8], [2, 13], [6, 0], [12, 2], [14, 7]]) px(X(q[0]), q[1], '#2c1f13');
    for (let y = 12; y < H2; y++) for (let x = 3; x < 14; x++) if (inEll(x, y, 8.5, 16.5, 5, 3)) px(X(x), y, y < 16 ? '#120d08' : '#1d150d');
    if (fresh) for (let x = 2; x < 15; x++) px(X(x), 19, hsh(x, 9) < 50 ? '#8b6b45' : '#76583a');
  } else {
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++)
      if (inEll(x, y, 16, 14, 13, 7.5) && y <= 17) px(x, y, hsh(x, y) < 50 ? '#4f3f2e' : '#43352626'.slice(0, 7));
    for (let k = 0; k < 70; k++) {
      const a = (hsh(k, 1) / 100) * Math.PI, len = 6 + hsh(k, 2) % 8;
      const cx = 5 + hsh(k, 3) % 22, cy = 8 + hsh(k, 4) % 9;
      for (let t = 0; t < len; t++) {
        const x = Math.round(cx + Math.cos(a) * (t - len / 2)), y = Math.round(cy + Math.sin(a) * (t - len / 2) * 0.5);
        if (!inEll(x, y, 16, 14, 14, 8.5) || y > 17) continue;
        px(x, y, k % 3 === 0 ? '#8a7458' : k % 3 === 1 ? '#6e5a42' : '#a08a6a');
      }
    }
    for (let y = 10; y < 18; y++) for (let x = 12; x < 21; x++) if (inEll(x, y, 16, 15, 3.4, 3.2)) px(x, y, '#100b07');
    if (snowy) for (let x = 3; x < 29; x++) { const y = 5 + Math.round(Math.abs(x - 16) * 0.42); px(x, y, SN[0]); px(x, y + 1, SN[1]); }
    if (fresh) for (let x = 12; x <= 20; x++) px(x, 18, '#8b6b45');
  }
  const d = g.getImageData(0, 0, W2, H2), p2 = d.data, o = new Uint8ClampedArray(p2);
  const op = (x, y) => x >= 0 && y >= 0 && x < W2 && y < H2 && p2[(y * W2 + x) * 4 + 3] > 200;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    if (op(x, y)) continue;
    if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1)) { const k = (y * W2 + x) * 4; o[k] = 24; o[k + 1] = 20; o[k + 2] = 14; o[k + 3] = 255; }
  }
  g.putImageData(new ImageData(o, W2, H2), 0, 0);
  return (DEN_IMG[key] = c);
}
function onSite(x, y) {
  for (let k = 0; k < sim.dsN; k++) if (sim.dsX[k] === x && sim.dsY[k] === y) return true;
  return false;
}
function siteInUse(k) {
  const x = sim.dsX[k], y = sim.dsY[k];
  for (let i = 0; i <= sim.hiIndex; i++) if (sim.aAlive[i] && sim.aDenX[i] === x && sim.aDenY[i] === y) return true;
  return false;
}
const SITE_IMG = new Map();
function siteArt(k, snowy, fresh, season) {
  const key = k + ':' + (snowy ? 1 : 0) + (fresh ? 1 : 0) + season + ':' + seed;
  let c = SITE_IMG.get(key);
  if (c) return c;
  if (SITE_IMG.size > 300) SITE_IMG.clear();
  let rs = ((sim.dsVar[k] + 1) * 2654435761 ^ (k + 1) * 40503 ^ seed * 97) >>> 0;
  const R = function () { rs ^= rs << 13; rs >>>= 0; rs ^= rs >> 17; rs ^= rs << 5; rs >>>= 0; return rs / 4294967296; };
  const kind = sim.dsKind[k];
  const W2 = 44, H2 = 30;
  c = document.createElement('canvas'); c.width = W2; c.height = H2;
  const g = c.getContext('2d');
  const px = (x, y, col, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W2 || y >= H2) return; g.globalAlpha = a === undefined ? 1 : a; g.fillStyle = col; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; };
  const ti = Math.min(sim.H - 1, sim.dsY[k] | 0) * sim.W + Math.min(sim.W - 1, sim.dsX[k] | 0);
  const ground = terrColour(sim.terrain[ti], 1, season);
  const shade = (hex, f) => mixHex(hex, f > 0 ? '#ffffff' : '#000000', Math.abs(f));
  const SNOW = ['#f2f6fa', '#e2eaf1', '#cfdae4'];
  const blob = function (cx, cy, rx, ry, rough) {
    const ph = [R() * 6.28, R() * 6.28, R() * 6.28], am = [rough * R(), rough * 0.6 * R(), rough * 0.4 * R()];
    return function (x, y) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, a = Math.atan2(dy, dx);
      const rr = 1 + am[0] * Math.sin(a * 2 + ph[0]) + am[1] * Math.sin(a * 3 + ph[1]) + am[2] * Math.sin(a * 5 + ph[2]);
      return dx * dx + dy * dy <= rr * rr;
    };
  };
  const base = H2 - 4;
  for (let y = base - 2; y < H2; y++) for (let x = 0; x < W2; x++) {
    const d = ((x + 0.5 - W2 / 2) / 17) ** 2 + ((y + 0.5 - base) / 3.2) ** 2;
    if (d < 1) px(x, y, '#0b0d08', 0.22 * (1 - d));
  }
  if (kind === 0) {
    const n = 2 + (R() * 4 | 0), rocks = [];
    for (let q = 0; q < n; q++) {
      const rx = 4 + R() * 7, ry = rx * (0.6 + R() * 0.3);
      rocks.push([W2 / 2 + (R() - 0.5) * 18, base - ry * 0.8 - (q === 0 ? 0 : R() * 4), rx, ry, R()]);
    }
    rocks.sort(function (a, b) { return (a[1] + a[3]) - (b[1] + b[3]); });
    const hue = R() < 0.5 ? '#8e8b80' : '#868c8e';
    for (const q of rocks) {
      const inR = blob(q[0], q[1], q[2], q[3], 0.18);
      const col0 = shade(hue, (q[4] - 0.5) * 0.25);
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
        if (!inR(x, y)) continue;
        const ny = (y + 0.5 - (q[1] - q[3])) / (2 * q[3]);
        let col = shade(col0, 0.18 - ny * 0.42);
        const h = R();
        if (h < 0.05) col = '#9aa86e'; else if (h < 0.075) col = '#c99a52';
        if (snowy && ny < 0.32 + R() * 0.12) col = SNOW[(R() * 3) | 0];
        px(x, y, col);
      }
    }
    const a = rocks[rocks.length - 1], b = rocks[rocks.length - 2] || a;
    const cx = Math.round((a[0] + b[0]) / 2), cw = 2 + (R() * 2.5 | 0), chh = 3 + (R() * 3 | 0);
    for (let y = base - chh; y <= base; y++) for (let x = cx - cw; x <= cx + cw; x++)
      if (((x + 0.5 - cx) / (cw + 0.5)) ** 2 + ((y + 0.5 - base) / (chh + 0.5)) ** 2 < 1) px(x, y, y < base - 1 ? '#151209' : '#0a0806');
    if (fresh) for (let q = 0; q < 10; q++) px(cx + (R() - 0.5) * 10, base + R() * 2, R() < 0.5 ? '#8a6c46' : '#9d7d52');
  } else if (kind === 1) {
    const rx = 12 + R() * 6, ry = 2.6 + R() * 1.8, cx = W2 / 2 + (R() - 0.5) * 4;
    const inB = blob(cx, base, rx, ry * 1.6, 0.22);
    const soil = R() < 0.5 ? '#7a5a38' : '#6e5434', sand = mixHex('#b89566', soil, R() * 0.4);
    for (let y = 0; y < base + 1; y++) for (let x = 0; x < W2; x++) {
      if (!inB(x, y)) continue;
      const depth = (base - y) / (ry * 1.6);
      let col = depth > 0.45 - R() * 0.1 ? mixHex(ground, '#000000', 0.05 + R() * 0.06) : (R() < 0.3 ? shade(soil, 0.12) : shade(soil, -0.05 + R() * 0.1));
      if (snowy && depth > 0.5 - R() * 0.12) col = SNOW[(R() * 3) | 0];
      px(x, y, col);
    }
    const holes = R() < 0.4 ? 2 : 1;
    for (let hq = 0; hq < holes; hq++) {
      const hx = cx + (hq ? (R() < 0.5 ? -1 : 1) * (5 + R() * 3) : (R() - 0.5) * 4), hw = hq ? 1.6 : 2.4 + R(), hh = hq ? 2 : 3 + R();
      for (let y = base - hh - 1; y <= base; y++) for (let x = hx - hw - 1; x <= hx + hw + 1; x++)
        if (((x + 0.5 - hx) / hw) ** 2 + ((y + 0.5 - base) / hh) ** 2 < 1) px(x, y, y < base - 1 ? '#161009' : '#0b0805');
    }
    const ar = 7 + R() * 7;
    for (let q = 0; q < 120; q++) {
      const a = R() * Math.PI, d = Math.sqrt(R()) * ar;
      const x = cx + Math.cos(a) * d * 1.25, y = base + Math.sin(a) * d * 0.32;
      if (fresh) px(x, y, R() < 0.5 ? sand : shade(sand, -0.12));
      else if (R() < 0.35) px(x, y, mixHex(sand, ground, 0.6), 0.8);
    }
  } else if (kind === 2) {
    const flip = R() < 0.5 ? 1 : -1, len = 14 + R() * 12, tilt = (R() - 0.5) * 0.35;
    const bark = R() < 0.5 ? '#5e432a' : '#6b5038', moss = '#5d7a3a';
    const px0 = W2 / 2 - flip * 7;
    for (let t = 0; t < len; t++) for (let w = -2; w <= 1; w++) {
      const x = px0 + flip * t, y = base - 2 + t * tilt + w;
      let col = w === -2 ? shade(bark, 0.18) : w === 1 ? shade(bark, -0.25) : bark;
      if (R() < 0.08) col = moss;
      if (snowy && w === -2) col = SNOW[0];
      px(x, y, col);
    }
    const rx = 5 + R() * 3, ry = 6 + R() * 3.5, cx = px0 - flip * 1, cy = base - ry + 1;
    const inP = blob(cx, cy, rx, ry, 0.22);
    for (let q = 0; q < 4 + (R() * 4 | 0); q++) {
      const a = -Math.PI * (0.1 + R() * 0.8) + (R() < 0.3 ? Math.PI * 0.5 : 0), L = rx * 0.95 + 1 + R() * 2.5;
      for (let t = rx * 0.8; t < L; t += 0.7) px(cx + Math.cos(a) * t * 0.9, cy + Math.sin(a) * t, '#3a2a1b', 0.75);
    }
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      if (!inP(x, y)) continue;
      const h = R();
      let col = h < 0.3 ? '#4a3826' : h < 0.6 ? '#57422c' : '#3e2e1f';
      if (h > 0.95) col = '#82786a';
      if (snowy && y < cy - ry * 0.45 + R() * 2) col = SNOW[(R() * 3) | 0];
      px(x, y, col);
    }
    const hx = cx + flip * 2, hw = 3 + R() * 2;
    for (let y = base - 3; y <= base + 1; y++) for (let x = hx - hw - 1; x <= hx + hw + 1; x++)
      if (((x + 0.5 - hx) / hw) ** 2 + ((y + 0.5 - base + 0.5) / 2.6) ** 2 < 1) px(x, y, '#120d08');
    if (fresh) for (let q = 0; q < 12; q++) px(hx + (R() - 0.5) * 12, base + 1 + R() * 2, R() < 0.5 ? '#86663f' : '#735634');
  } else {
    const rx = 9 + R() * 6, ry = 5 + R() * 3, cx = W2 / 2 + (R() - 0.5) * 3;
    const inH = blob(cx, base, rx, ry * 1.5, 0.2);
    for (let y = 0; y <= base; y++) for (let x = 0; x < W2; x++) if (inH(x, y)) px(x, y, R() < 0.5 ? '#3f3224' : '#4a3b2a');
    const SC = ['#8a7458', '#6e5a42', '#a08a6a', '#5c4a36', '#958067'];
    for (let q = 0; q < 55 + (R() * 30 | 0); q++) {
      const a = (R() - 0.5) * 2.4, L = 4 + R() * 9, x0 = cx + (R() - 0.5) * rx * 1.6, y0 = base - R() * ry * 1.3;
      const col = SC[(R() * SC.length) | 0];
      for (let t = -L / 2; t < L / 2; t++) { const x = x0 + Math.cos(a) * t, y = y0 + Math.sin(a) * t * 0.45; if (inH(x | 0, y | 0)) px(x, y, col); }
    }
    if (R() < 0.7) for (let q = 0; q < 14; q++) px(cx + (R() - 0.5) * rx * 1.6, base - R() * ry, R() < 0.5 ? '#9b6a32' : '#7c5a2c');
    const hx = cx + (R() - 0.5) * 6;
    for (let y = base - 3; y <= base; y++) for (let x = hx - 3; x <= hx + 3; x++) if (((x + 0.5 - hx) / 2.6) ** 2 + ((y + 0.5 - base) / 3) ** 2 < 1) px(x, y, '#0f0a06');
    if (snowy) for (let x = 0; x < W2; x++) for (let y = 0; y < base; y++) if (inH(x, y) && !inH(x, y - 1)) { px(x, y, SNOW[0]); px(x, y + 1, SNOW[1]); if (R() < 0.5) px(x, y + 2, SNOW[2]); }
  }
  if (!snowy && season !== 3) for (let q = 0; q < 6 + (R() * 8 | 0); q++) {
    const x = 2 + R() * (W2 - 4), y = base - R() * 2;
    const col = season === 2 ? '#a98f4e' : '#5f8a3a';
    px(x, y, col); if (R() < 0.6) px(x, y - 1, col); if (R() < 0.3) px(x + (R() < 0.5 ? -1 : 1), y - 2, col);
  }
  SITE_IMG.set(key, c);
  return c;
}
function drawSite(g, k, sx, sy) {
  const snowy = sim.snowNow > 0.08;
  const img = siteArt(k, snowy, siteInUse(k) || sitePack(k), sim.season());
  const x = Math.round(sim.dsX[k] * TILE - sx - img.width / 2), y = Math.round(sim.dsY[k] * TILE - sy - img.height + 7);
  g.drawImage(img, x, y);
}
function sitePack(k) {
  if (!sim.packDenX) return false;
  for (let p = 0; p < 96; p++) if (sim.packDenX[p] === sim.dsX[k] && sim.packDenY[p] === sim.dsY[k]) return true;
  return false;
}
function drawDen(g, i, sx, sy) {
  const key0 = SP[sim.aSp[i]].key;
  const kind = key0 === 'beaver' ? 'beaver' : key0 === 'bear' ? 'bear' : 'fox';
  const img = kind === 'bear' ? bearDenImg(sim.snowNow > 0.08) : denImg(kind, sim.season()), s = 1;
  const x = Math.round(sim.aDenX[i] * TILE - sx - img.width * s / 2 - (kind === 'fox' ? 5 : 0)), y = Math.round(sim.aDenY[i] * TILE - sy - img.height * s + (kind === 'fox' ? 6 : 3));
  g.drawImage(img, x, y, img.width * s, img.height * s);
}
const COND_IMG = new WeakMap();
function condFrame(img, blind, hump) {
  let m = COND_IMG.get(img);
  if (!m) { m = new Map(); COND_IMG.set(img, m); }
  const key = blind * 4 + hump;
  let c = m.get(key);
  if (c) return c;
  const w = img.width, h = img.height;
  c = document.createElement('canvas'); c.width = w; c.height = h + 2;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 2);
  const d = g.getImageData(0, 0, w, h + 2), p = d.data, H2 = h + 2;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < H2 ? p[(y * w + x) * 4 + 3] : 0;
  let lft = w, rgt = -1, top = H2;
  for (let y = 0; y < H2; y++) for (let x = 0; x < w; x++) if (A(x, y) > 20) { if (x < lft) lft = x; if (x > rgt) rgt = x; if (y < top) top = y; }
  if (rgt < 0) { m.set(key, img); return img; }
  const bw = rgt - lft + 1;
  const colTop = x => { for (let y = 0; y < H2; y++) if (A(x, y) > 20) return y; return -1; };
  let hiL = H2, hiR = H2;
  for (let x = lft; x < lft + bw * 0.3; x++) { const y = colTop(x); if (y >= 0 && y < hiL) hiL = y; }
  for (let x = rgt; x > rgt - bw * 0.3; x--) { const y = colTop(x); if (y >= 0 && y < hiR) hiR = y; }
  const headR = hiR <= hiL;
  if (blind) {
    let best = -1, bs = -1e9;
    for (let y = top; y < H2; y++) for (let x = lft; x <= rgt; x++) {
      const inHead = headR ? x > rgt - bw * 0.42 : x < lft + bw * 0.42;
      if (!inHead) continue;
      const k = (y * w + x) * 4;
      if (p[k + 3] < 200) continue;
      if (A(x - 1, y) < 200 || A(x + 1, y) < 200 || A(x, y - 1) < 200 || A(x, y + 1) < 200) continue;
      const lum = p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11;
      if (lum > 70) continue;
      const sc = (headR ? x : -x) - y * 0.6;
      if (sc > bs) { bs = sc; best = k; }
    }
    if (best >= 0) { p[best] = 214; p[best + 1] = 230; p[best + 2] = 236; }
  }
  if (hump) {
    const x0 = Math.round(lft + bw * (headR ? 0.3 : 0.38)), x1 = Math.round(lft + bw * (headR ? 0.62 : 0.7));
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 || 1;
    for (let x = x0; x <= x1; x++) {
      const t0 = colTop(x); if (t0 < 1) continue;
      const lift = Math.max(0, Math.round(hump * (1 - Math.abs(x - mid) / half) + 0.35));
      for (let s = 0; s < lift; s++) {
        const y = t0 - s;
        const kT = (y * w + x) * 4, kU = ((y - 1) * w + x) * 4, kB = ((y + 1) * w + x) * 4;
        for (let q = 0; q < 4; q++) { p[kU + q] = p[kT + q]; p[kT + q] = p[kB + q]; }
      }
    }
  }
  g.putImageData(d, 0, 0);
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  out.getContext('2d').drawImage(c, 0, -2);
  let used = 0;
  for (let y = 0; y < 2 && !used; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 20) { used = 2 - y; break; }
  out.eye = img.eye;
  if (used) { c.eye = img.eye && [img.eye[0], img.eye[1] + 2]; m.set(key, c); return c; }
  m.set(key, out);
  return out;
}
const WOUND_IMG = new WeakMap();
const WOUND_CUT = [0.55, 0.5, 0.5, 0.55, 0.6, 0.55, 0.5];
function woundLevel(v, cut) { return v <= 0.04 ? 0 : v < 0.18 ? 1 : v < cut ? 2 : 3; }
function damageMap(i, spec) {
  if (!sim.aInj || spec.aquatic || spec.key === 'grasshopper') return null;
  const img = sheetOf(spec.key, sim.aSex[i] ? 1 : 0)[0][0];
  if (!img || !img.eye) return null;
  const w = img.width, h = img.height;
  const src = document.createElement('canvas'); src.width = w; src.height = h;
  const sg = src.getContext('2d'); sg.drawImage(img, 0, 0);
  const sd = sg.getImageData(0, 0, w, h).data;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? sd[(y * w + x) * 4 + 3] : 0;
  let lft = w, rgt = -1, top = h, bot = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A(x, y) > 100) { if (x < lft) lft = x; if (x > rgt) rgt = x; if (y < top) top = y; if (y > bot) bot = y; }
  if (rgt < 0) return null;
  const ex = img.eye[0], ey = img.eye[1], headR = ex > (lft + rgt) / 2, bw = Math.max(1, rgt - lft);
  let belly = bot;
  for (let y = bot; y > top; y--) {
    let run = 0, best = 0;
    for (let x = lft; x <= rgt; x++) { if (A(x, y) > 100) { run++; if (run > best) best = run; } else run = 0; }
    if (best >= bw * 0.4) { belly = y; break; }
  }
  if (spec.flies) belly = bot + 1;
  const B = i * sim.INJ, inj = q => sim.aInj[B + q], open = q => !!(sim.aOpen && (sim.aOpen[i] & (1 << q)));
  const hind = (sim.aInjSide[i] & 2) !== 0;
  const partAt = function (x, y) {
    const u = headR ? (x - lft) / bw : (rgt - x) / bw;
    if (Math.abs(x - ex) <= 1 && Math.abs(y - ey) <= 1) return 6;
    if (y > belly) return ((u <= 0.5) === hind) ? 0 : -1;
    if (u > 0.82) return y > ey ? 5 : -1;
    if (u > 0.64) return 2;
    if (y < top + (belly - top) * 0.32 && u > 0.18) return 4;
    if (u > 0.34) return 3;
    return 1;
  };
  const PN = 7, cx = new Float32Array(PN), cy = new Float32Array(PN), cn = new Float32Array(PN);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (A(x, y) <= 100) continue;
    const q = partAt(x, y);
    if (q >= 0) { cx[q] += x + 0.5; cy[q] += y + 0.5; cn[q]++; }
  }
  if (!cn[6]) { cx[6] = ex + 0.5; cy[6] = ey + 0.5; cn[6] = 1; }
  const S = Math.max(3, Math.min(9, Math.floor(220 / Math.max(w, h * 1.25))));
  const pad = 3 * S, W2 = w * S + pad * 2, H2 = h * S + pad * 2, DPR = 2;
  const c = document.createElement('canvas'); c.width = W2 * DPR; c.height = H2 * DPR;
  c.style.cssText = 'display:block;width:' + W2 + 'px;max-width:100%;margin:6px auto 4px;border-radius:10px;' +
    'background:radial-gradient(ellipse at 50% 60%, rgba(255,255,255,0.07), rgba(0,0,0,0) 70%)';
  const g = c.getContext('2d'); g.scale(DPR, DPR); g.imageSmoothingEnabled = false;
  const mask = document.createElement('canvas'); mask.width = w; mask.height = h;
  const mg = mask.getContext('2d'), md = mg.createImageData(w, h);
  for (let k = 0; k < w * h; k++) if (sd[k * 4 + 3] > 100) { md.data[k * 4] = 255; md.data[k * 4 + 1] = 255; md.data[k * 4 + 2] = 255; md.data[k * 4 + 3] = 255; }
  mg.putImageData(md, 0, 0);
  const tint = function (col) {
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    const tg = t.getContext('2d'); tg.drawImage(mask, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, w, h);
    return t;
  };
  const rim = tint('#8b927f'), fill = tint('#3c4238');
  for (const o of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(rim, pad + o[0] * Math.max(1, S / 2), pad + o[1] * Math.max(1, S / 2), w * S, h * S);
  g.drawImage(fill, pad, pad, w * S, h * S);
  const body = document.createElement('canvas'); body.width = W2 * DPR; body.height = H2 * DPR;
  const bg2 = body.getContext('2d'); bg2.scale(DPR, DPR);
  const sh = bg2.createLinearGradient(0, pad + top * S, 0, pad + bot * S);
  sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)');
  bg2.fillStyle = sh; bg2.fillRect(0, 0, W2, H2);
  const PARTW = [0.9, 1.1, 0.9, 1.3, 1.1, 0.7, 0.5];
  const hurt = [];
  for (let q = 0; q < PN; q++) {
    let v = inj(q);
    if (q === 0 && sim.aCond && sim.aCond[i * 5 + 1] > 0) v -= 0.15 + 0.4 * sim.aCond[i * 5 + 1];
    if (v <= 0.04 || !cn[q]) continue;
    hurt.push([q, v]);
    const px = pad + cx[q] / cn[q] * S, py = pad + cy[q] / cn[q] * S;
    const r = S * (1.4 + 2.8 * Math.sqrt(Math.min(1, v))) * PARTW[q];
    const isOpen = open(q);
    const gr = bg2.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, isOpen ? 'rgba(255,80,56,' + (0.7 + 0.3 * v).toFixed(2) + ')' : 'rgba(178,120,236,' + (0.65 + 0.3 * v).toFixed(2) + ')');
    gr.addColorStop(0.6, isOpen ? 'rgba(214,44,32,' + (0.45 + 0.3 * v).toFixed(2) + ')' : 'rgba(136,82,196,' + (0.4 + 0.3 * v).toFixed(2) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    bg2.fillStyle = gr; bg2.beginPath(); bg2.arc(px, py, r, 0, 6.2832); bg2.fill();
  }
  bg2.globalCompositeOperation = 'destination-in';
  bg2.imageSmoothingEnabled = false;
  bg2.drawImage(mask, pad, pad, w * S, h * S);
  g.drawImage(body, 0, 0, W2, H2);
  for (const hq of hurt) {
    const q = hq[0], px = pad + cx[q] / cn[q] * S, py = pad + cy[q] / cn[q] * S;
    g.fillStyle = open(q) ? '#ffd2c8' : '#e6d4ff';
    g.beginPath(); g.arc(px, py, Math.max(1.5, S * 0.4), 0, 6.2832); g.fill();
  }
  const box = document.createElement('div');
  box.appendChild(c);
  if (!hurt.length) {
    const ok = document.createElement('div'); ok.className = 'meta'; ok.textContent = 'Not hurt anywhere right now.';
    box.appendChild(ok);
  }
  const lg = document.createElement('div'); lg.className = 'meta dmglegend';
  lg.innerHTML = '<span style="color:#e8402f">\u25cf</span> bleeding &nbsp; <span style="color:#9b5ad0">\u25cf</span> bruised or broken, skin not cut';
  box.appendChild(lg);
  return box;
}
function woundCode(i) {
  const b = i * sim.INJ;
  let code = 0;
  for (let q = 0; q < 7; q++) {
    let v = sim.aInj[b + q];
    if (sim.aOpen && !(sim.aOpen[i] & (1 << q))) v = 0;
    if (q === 0 && sim.aCond && sim.aCond[i * 5 + 1] > 0) v -= 0.15 + 0.4 * sim.aCond[i * 5 + 1];
    code |= woundLevel(v, WOUND_CUT[q]) << (q * 2);
  }
  if (!code) return 0;
  code |= (sim.aInjSide[i] & 3) << 14;
  if (sim.aBleed[i] > 0.05) code |= 1 << 16;
  if (sim.aInfect[i] > 0.05) code |= 1 << 17;
  return code;
}
function woundFrame(img, code, body) {
  let m = WOUND_IMG.get(img);
  if (!m) { m = new Map(); WOUND_IMG.set(img, m); }
  let c = m.get(code);
  if (c) return c;
  if (m.size > 40) m.clear();
  const w = img.width, h = img.height;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h ? p[(y * w + x) * 4 + 3] : 0;
  const lum = (x, y) => { const k = (y * w + x) * 4; return p[k] * 0.3 + p[k + 1] * 0.59 + p[k + 2] * 0.11; };
  const inner = (x, y) => A(x, y) > 200 && A(x - 1, y) > 200 && A(x + 1, y) > 200 && A(x, y - 1) > 200 && A(x, y + 1) > 200;
  let lft = w, rgt = -1, top = h, bot = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A(x, y) > 20) {
    if (x < lft) lft = x; if (x > rgt) rgt = x; if (y < top) top = y; if (y > bot) bot = y;
  }
  if (rgt < 0) { m.set(code, img); return img; }
  const bw = rgt - lft + 1;
  const colTop = x => { for (let y = 0; y < h; y++) if (A(x, y) > 20) return y; return -1; };
  let hiL = h, hiR = h;
  for (let x = lft; x < lft + bw * 0.3; x++) { const y = colTop(x); if (y >= 0 && y < hiL) hiL = y; }
  for (let x = rgt; x > rgt - bw * 0.3; x--) { const y = colTop(x); if (y >= 0 && y < hiR) hiR = y; }
  const headR = hiR <= hiL, fw = headR ? 1 : -1;
  const ux = u => Math.round(headR ? lft + u * (bw - 1) : rgt - u * (bw - 1));
  let belly = bot;
  if (body === 'q') {
    for (let y = bot; y > top; y--) {
      let n = 0; for (let x = lft; x <= rgt; x++) if (A(x, y) > 200) n++;
      if (n >= bw * 0.42) { belly = y; break; }
    }
  }
  const snap = (tx, ty) => {
    let best = null, bd = 1e9;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = tx + dx, y = ty + dy;
      if (!inner(x, y) || lum(x, y) < 30) continue;
      const dd = dx * dx + dy * dy * 1.3;
      if (dd < bd) { bd = dd; best = [x, y]; }
    }
    return best;
  };
  const put = (x, y, r, gg, bb, a) => {
    if (A(x, y) < 200) return false;
    const k = (y * w + x) * 4;
    if (a === undefined) a = 1;
    p[k] = p[k] + (r - p[k]) * a; p[k + 1] = p[k + 1] + (gg - p[k + 1]) * a; p[k + 2] = p[k + 2] + (bb - p[k + 2]) * a;
    return true;
  };
  const coatOnly = (x, y) => A(x, y) > 200 && lum(x, y) >= 30;
  const lvl = q => (code >> (q * 2)) & 3;
  const bleeding = (code >> 16) & 1, infected = (code >> 17) & 1;
  const opens = [];
  const wound = (pt, lv, rake) => {
    if (!pt) return;
    const x = pt[0], y = pt[1];
    if (lv === 1) {
      put(x, y, 92, 38, 30);
      if (coatOnly(x - fw, y)) put(x - fw, y, 104, 58, 44, 0.7);
      return;
    }
    if (rake) {
      const n = lv === 3 ? 3 : 2;
      for (let r = 0; r < n; r++) for (let s = 0; s < (lv === 3 ? 3 : 2); s++) {
        const xx = x + (r * 2 - n + 1) - s * fw, yy = y - 1 + s;
        if (coatOnly(xx, yy)) put(xx, yy, s === 0 ? 196 : 150, s === 0 ? 56 : 22, s === 0 ? 44 : 24);
      }
    } else {
      put(x, y, 150, 22, 24);
      if (coatOnly(x + fw, y)) put(x + fw, y, 132, 18, 20);
      if (coatOnly(x, y - 1)) put(x, y - 1, 204, 66, 50);
      if (lv === 3) {
        if (coatOnly(x - fw, y)) put(x - fw, y, 120, 12, 16);
        if (coatOnly(x, y + 1)) put(x, y + 1, 112, 14, 18);
        if (coatOnly(x + fw, y + 1)) put(x + fw, y + 1, 168, 34, 30);
        if (coatOnly(x - fw, y - 1)) put(x - fw, y - 1, 206, 128, 112, 0.8);
      }
    }
    opens.push([x, y, lv]);
  };
  const runDown = (x, y0) => { let y = y0; while (y + 1 < h && A(x, y + 1) > 200) y++; return y; };

  if (body === 'q') {
    if (lvl(1)) {
      const x = ux(0.13), t = colTop(x);
      if (t >= 0) wound(snap(x, Math.round(t + (belly - t) * 0.35)), lvl(1), lvl(1) === 3);
    }
    if (lvl(3)) {
      const x = ux(0.47), t = colTop(x);
      if (t >= 0) {
        const pt = snap(x, Math.round((t + belly) / 2));
        if (lvl(3) === 2 && pt) {
          for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++)
            if (Math.abs(dx) + Math.abs(dy) < 3 && coatOnly(pt[0] + dx, pt[1] + dy)) put(pt[0] + dx, pt[1] + dy, 70, 40, 44, 0.42);
          put(pt[0], pt[1], 150, 30, 30);
          opens.push([pt[0], pt[1], 2]);
        } else wound(pt, lvl(3), lvl(3) === 3);
      }
    }
    if (lvl(4)) {
      const n = lvl(4) === 1 ? 2 : lvl(4) === 2 ? 3 : 5;
      for (let k = 0; k < n; k++) {
        const x = ux(0.42 + (k - n / 2) * 0.035), t = colTop(x);
        if (t < 0) continue;
        const y = t + 1;
        if (coatOnly(x, y)) put(x, y, lvl(4) === 3 && k === (n >> 1) ? 150 : 74, lvl(4) === 3 && k === (n >> 1) ? 26 : 46, lvl(4) === 3 && k === (n >> 1) ? 26 : 38, 0.75);
      }
    }
  } else if (lvl(3) || lvl(1) || lvl(4)) {
    const x = Math.round((lft + rgt) / 2), t = colTop(x);
    if (t >= 0) wound(snap(x, Math.round((t + runDown(x, t)) / 2)), Math.max(lvl(3), lvl(1), lvl(4)), false);
  }
  if (lvl(2)) {
    const x = ux(body === 'q' ? 0.77 : 0.72), t = colTop(x);
    if (t >= 0) {
      const b2 = Math.min(runDown(x, t), body === 'q' ? belly : bot);
      wound(snap(x, Math.round(t + (b2 - t) * 0.62)), lvl(2), false);
    }
  }
  if (lvl(5)) {
    const x = ux(0.91), t = colTop(x);
    if (t >= 0) {
      const hb = runDown(x, t);
      const yb = Math.min(hb, t + Math.max(2, Math.round((belly - t) * 0.5)));
      const pt = snap(x, yb - 1);
      if (pt) {
        put(pt[0], pt[1], 132, 62, 74);
        if (coatOnly(pt[0] - fw, pt[1])) put(pt[0] - fw, pt[1], 116, 58, 70, 0.7);
        if (lvl(5) >= 2) {
          const yo = runDown(pt[0], pt[1]) + 1;
          if (yo < h && A(pt[0], yo) < 20) { const k = (yo * w + pt[0]) * 4; p[k] = 36; p[k + 1] = 24; p[k + 2] = 22; p[k + 3] = 255; }
        }
        if (lvl(5) === 3) {
          put(pt[0] + fw, pt[1], 160, 30, 30);
          const yo = runDown(pt[0] + fw, pt[1]) + 1;
          if (yo < h && A(pt[0] + fw, yo) < 20) { const k = (yo * w + pt[0] + fw) * 4; p[k] = 36; p[k + 1] = 24; p[k + 2] = 22; p[k + 3] = 255; }
        }
      }
    }
  }
  if (lvl(6)) {
    const best = img.eye && A(img.eye[0], img.eye[1]) > 200 ? 1 : -1;
    const ex = best > 0 ? img.eye[0] : 0, ey = best > 0 ? img.eye[1] : 0;
    if (best > 0) {
      const lv = lvl(6);
      if (lv === 1) { put(ex, ey - 1, 176, 150, 140, 0.8); }
      else if (lv === 2) { put(ex, ey, 176, 28, 30); put(ex - fw, ey, 128, 40, 40, 0.8); }
      else {
        put(ex, ey, 70, 30, 28); put(ex - fw, ey, 112, 40, 36);
        put(ex, ey - 1, 184, 156, 146, 0.85); put(ex, ey + 1, 184, 156, 146, 0.85);
      }
    }
  }
  if (lvl(0) && body === 'q' && bot - belly >= 2) {
    const side = (code >> 14) & 3, hind = side & 2;
    const ry = Math.min(bot - 1, belly + 2);
    const runs = [];
    for (let x = lft; x <= rgt; x++) {
      if (A(x, ry) > 200) { if (runs.length && runs[runs.length - 1][1] === x - 1) runs[runs.length - 1][1] = x; else runs.push([x, x]); }
    }
    const mid = (lft + rgt) / 2;
    const mine = runs.filter(r => ((r[0] + r[1]) / 2 < mid) === (headR ? !!hind : !hind));
    const pick = mine.length ? mine[(side & 1) % mine.length] : runs[0];
    if (pick) {
      const lx = Math.round((pick[0] + pick[1]) / 2);
      const lv = lvl(0);
      for (let yy = belly + 1; yy <= Math.min(bot - 2, belly + (lv === 3 ? 3 : 2)); yy++) {
        if (!coatOnly(lx, yy)) continue;
        put(lx, yy, lv === 1 ? 92 : 150, lv === 1 ? 38 : 22, lv === 1 ? 30 : 24);
        if (lv === 1) break;
      }
      if (lv === 3) {
        for (let x = pick[0]; x <= pick[1]; x++) {
          for (let yy = bot; yy > bot - 2; yy--) { const k = (yy * w + x) * 4; p[k + 3] = 0; }
          const yb = bot - 2;
          if (A(x, yb) > 200) { const k = (yb * w + x) * 4; p[k] = 36; p[k + 1] = 26; p[k + 2] = 22; }
        }
      }
    }
  }
  if (infected) for (const o of opens) {
    if (o[2] < 2) continue;
    const ring = [[-fw * 2, 0], [0, 1], [fw * 2, -1], [-fw, 1]];
    for (const r of ring) if (coatOnly(o[0] + r[0], o[1] + r[1])) put(o[0] + r[0], o[1] + r[1], 184, 170, 86, 0.65);
  }
  if (bleeding && opens.length) {
    let o = opens[0];
    for (const q of opens) if (q[2] > o[2]) o = q;
    const n = o[2] === 3 ? 4 : 2;
    for (let k = 1; k <= n; k++) {
      const x = o[0] + (k > 2 ? -fw : 0), y = o[1] + k;
      if (!coatOnly(x, y)) break;
      put(x, y, 128, 14, 18, 0.85 - k * 0.1);
    }
  }
  g.putImageData(d, 0, 0);
  c.eye = img.eye;
  m.set(code, c);
  return c;
}
let genesOpen = false;
const COND_SHORT = ['Sight', 'Leg', 'Heart', 'Spine', 'Palate'];
function geneRisk(i, c) {
  const r = sim.aLiab[i * sim.NCOND + c] / sim.C_T[c];
  return r < 0.12 ? ['low', '#8cc455'] : r < 0.45 ? ['some', '#d9b06a'] : r < 1 ? ['high', '#e8705c'] : ['very high', '#e8705c'];
}
function geneCell(on, col) {
  const s = document.createElement('span');
  s.style.cssText = 'display:inline-block;width:7px;height:7px;margin-right:1px;border-radius:1px;background:' + (on ? col : 'rgba(255,255,255,.13)');
  return s;
}
function genePairs(i, from, n, col) {
  const w = document.createElement('div');
  w.style.cssText = 'display:flex;flex-direction:column;gap:1px;flex:none';
  for (let h = 0; h < 2; h++) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex;line-height:0';
    for (let l = 0; l < n; l++) r.appendChild(geneCell(sim.hapBit(i, h, from + l), col));
    w.appendChild(r);
  }
  return w;
}
let chromMode = 'gp';
const GP_COL = ['#d9845f', '#ecc47a', '#6f9ed6', '#93d0bf'];
const GP_NAME = ["mother's mother", "mother's father", "father's mother", "father's father"];
function founderCol(lab) { return 'hsl(' + (30 + (lab * 137.508) % 300).toFixed(0) + ',50%,' + (46 + (lab % 3) * 9) + '%)'; }
function chromCanvas(i) {
  const C = sim.aChr[i], NC = sim.NCHR;
  const W = 236, rowH = 22, H = NC * rowH + 4, dpr = Math.min(3, window.devicePixelRatio || 1);
  const cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'width:100%;max-width:' + W + 'px;display:block;margin:4px 0';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  g.font = '10px ui-monospace, Menlo, Consolas, monospace'; g.textBaseline = 'middle';
  const x0 = 16, bw = W - x0 - 4, bh = 7;
  for (let c = 0; c < NC; c++) {
    const y0 = 2 + c * rowH;
    g.fillStyle = '#a9a492'; g.fillText(String(c + 1), 2, y0 + bh + 1);
    for (let h = 0; h < 2; h++) {
      const y = y0 + h * (bh + 2);
      const seg = C ? C.s[h * NC + c] : null, gp = C ? C.g[h * NC + c] : null;
      if (chromMode === 'gp') {
        if (!gp) { g.fillStyle = '#5b5e52'; g.fillRect(x0, y, bw, bh); }
        else {
          let st = gp[0], a = 0;
          for (let k = 1; k <= gp.length; k++) {
            const b = k < gp.length ? gp[k] : 1;
            g.fillStyle = GP_COL[h * 2 + st]; g.fillRect(x0 + Math.round(a * bw), y, Math.max(1, Math.round(b * bw) - Math.round(a * bw)), bh);
            a = b; st ^= 1;
          }
        }
      } else if (chromMode === 't') {
        g.fillStyle = '#3c4036'; g.fillRect(x0, y, bw, bh);
        for (let tg2 = 0; tg2 < 6; tg2++) for (const e of sim.T_EFF[tg2]) {
          if (sim.LOC_CHR[e[0]] !== c || (tg2 === 0 && e[0] >= sim.TLOC0 + sim.LPT)) continue;
          const lx = x0 + Math.round(sim.LOC_POS[e[0]] * bw), up = sim.hapBit(i, h, e[0]);
          g.fillStyle = GENE_COL[tg2]; g.globalAlpha = up ? 1 : 0.28;
          const wd = Math.abs(e[1]) > 0.025 ? 3 : 2;
          g.fillRect(lx - (wd >> 1), y, wd, bh); g.globalAlpha = 1;
        }
      } else if (seg) {
        for (let k = 0; k < seg.length; k += 2) {
          const a = seg[k], b = k + 2 < seg.length ? seg[k + 2] : 1;
          g.fillStyle = founderCol(seg[k + 1]); g.fillRect(x0 + Math.round(a * bw), y, Math.max(1, Math.round(b * bw) - Math.round(a * bw)), bh);
        }
      }
      for (let l = 0; l < 46; l++) {
        if (sim.LOC_CHR[l] !== c || !sim.hapBit(i, h, l)) continue;
        const lx = x0 + Math.round(sim.LOC_POS[l] * bw);
        g.fillStyle = '#1a0806'; g.fillRect(lx - 1, y - 1, 3, bh + 2);
        g.fillStyle = '#ff5a4a'; g.fillRect(lx, y, 1, bh);
      }
    }
    g.fillStyle = 'rgba(20,24,16,1)';
    for (let h = 0; h < 2; h++) {
      const y = y0 + h * (bh + 2), cx = x0 + Math.round(bw * (0.3 + 0.1 * c));
      g.fillRect(x0, y, 1, 1); g.fillRect(x0, y + bh - 1, 1, 1); g.fillRect(x0 + bw - 1, y, 1, 1); g.fillRect(x0 + bw - 1, y + bh - 1, 1, 1);
      g.fillRect(cx, y, 2, 1); g.fillRect(cx, y + bh - 1, 2, 1);
    }
  }
  return cv;
}
function geneDeep(i, spec) {
  const box = document.createElement('div');
  box.style.cssText = 'margin:4px 0 8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.04);font-size:11.5px;line-height:1.45;color:var(--ink2)';
  const para = function (t) { const p = document.createElement('p'); p.style.margin = '0 0 6px'; p.textContent = t; box.appendChild(p); return p; };
  const head = function (t) { const h = document.createElement('div'); h.style.cssText = 'color:var(--ink);font-weight:600;margin:8px 0 3px'; h.textContent = t; box.appendChild(h); };
  const row = function (label, pairs, note, noteCol) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:8px;margin:3px 0';
    const l = document.createElement('span'); l.style.cssText = 'width:44px;flex:none;color:var(--ink)'; l.textContent = label;
    r.append(l, pairs);
    if (note) { const n2 = document.createElement('span'); n2.style.cssText = 'flex:1;text-align:right;color:' + (noteCol || 'var(--ink2)'); n2.textContent = note; r.appendChild(n2); }
    box.appendChild(r);
  };
  para('Every animal has two copies of each gene. One came from its mother and one from its father.');
  head('Chromosomes');
  para('Its genes are on four pairs of chromosomes. In each pair the top bar came from its mother and the bottom one from its father. ' +
       'When a parent makes an egg or sperm, its two copies swap chunks with each other first (crossing over), so each copy it passes on is part grandma and part grandpa.');
  const tg = document.createElement('div'); tg.style.cssText = 'display:flex;gap:6px;margin:2px 0 4px';
  [['gp', 'Grandparent'], ['f', 'Founder'], ['t', 'Trait genes']].forEach(function (m) {
    const b = document.createElement('button'); b.textContent = m[1]; b.className = chromMode === m[0] ? 'on' : '';
    b.style.cssText = 'flex:1;padding:4px 6px;font-size:11px';
    b.onclick = function () { chromMode = m[0]; updateInspector(); };
    tg.appendChild(b);
  });
  box.appendChild(tg);
  box.appendChild(chromCanvas(i));
  const lg = document.createElement('div'); lg.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px 10px;margin:2px 0 6px;font-size:11px';
  const sw = function (col, t) { const s2 = document.createElement('span'); s2.style.cssText = 'display:inline-flex;align-items:center;gap:4px';
    const q = document.createElement('i'); q.style.cssText = 'display:inline-block;width:9px;height:9px;border-radius:2px;background:' + col; s2.append(q, document.createTextNode(t)); lg.appendChild(s2); };
  if (chromMode === 't') {
    for (let tg2 = 0; tg2 < 6; tg2++) sw(GENE_COL[tg2], sim.GENE_NAMES[tg2]);
    const t = document.createElement('span'); t.textContent = 'Each mark is a gene for that trait. Bright means that copy adds to it and faint means it takes away. Wider marks matter more.';
    lg.appendChild(t);
  } else if (chromMode === 'gp') {
    const C = sim.aChr[i];
    if (C && C.g[0]) { GP_COL.forEach(function (c2, k) { if (k < 2 || C.g[sim.NCHR]) sw(c2, GP_NAME[k]); }); if (!C.g[sim.NCHR]) sw('#5b5e52', 'father unknown'); }
    else sw('#5b5e52', 'a founder, so no grandparents on record');
  } else {
    const C = sim.aChr[i], labs = new Set();
    if (C) for (const sgm of C.s) for (let k = 1; k < sgm.length; k += 2) labs.add(sgm[k]);
    const t = document.createElement('span'); t.textContent = 'Each colour is one of the animals the valley started with (or one that moved in later). This one has pieces from ' + labs.size + '.';
    lg.appendChild(t);
  }
  sw('#ff5a4a', 'a harmful copy');
  box.appendChild(lg);
  head('Traits');
  para('Each of its six traits comes from twelve genes plus some luck, like how well it ate growing up. ' +
       'Only the gene part gets passed on to its babies, so the bar only shows the genes.');
  { const hr = document.createElement('div'); hr.style.cssText = 'display:flex;justify-content:flex-end;font-size:10.5px;color:var(--ink3);margin-top:2px';
    hr.textContent = 'genes \u00b7 luck, vs average'; box.appendChild(hr); }
  for (let tg2 = 0; tg2 < 6; tg2++) {
    const total = (sim.GENES[tg2][i] - 1) * 100, gen = sim.aBV[i * 6 + tg2] * 100, luck = total - gen;
    const r = document.createElement('div'); r.style.cssText = 'display:flex;align-items:center;gap:6px;margin:2px 0';
    const l = document.createElement('span'); l.style.cssText = 'width:62px;flex:none;color:var(--ink)'; l.textContent = sim.GENE_NAMES[tg2];
    const bar = document.createElement('span'); bar.style.cssText = 'flex:1;height:8px;position:relative;background:rgba(255,255,255,.07);border-radius:2px;min-width:60px';
    const mid = document.createElement('span'); mid.style.cssText = 'position:absolute;left:50%;top:-2px;width:1px;height:12px;background:rgba(242,236,220,.55)';
    const f1 = document.createElement('span'), w1 = Math.min(50, Math.abs(gen) * 2.5);
    f1.style.cssText = 'position:absolute;top:0;height:8px;width:' + w1 + '%;background:' + GENE_COL[tg2] + ';' + (gen >= 0 ? 'left:50%' : 'right:50%');
    bar.append(f1, mid);
    const v = document.createElement('span'); v.style.cssText = 'width:74px;flex:none;text-align:right;font-size:11px;white-space:nowrap';
    const f = function (x) { const r2 = Math.round(x); return (r2 > 0 ? '+' : r2 < 0 ? '\u2212' : '') + Math.abs(r2) + '%'; };
    v.textContent = f(gen) + ' \u00b7 ' + f(luck);
    r.append(l, bar, v); box.appendChild(r);
  }
  head('Born defects');
  para('Six genes decide the risk of each defect. Each square is one copy (top line from its mother, bottom from its father) and red means a bad copy. ' +
       'One bad copy barely does anything, but bad copies on both lines add up fast. If the mother was starving while pregnant that raises the risk too.');
  for (let c = 0; c < 5; c++) {
    if (spec.aquatic && c === 1) continue;
    const has = sim.aCond[i * sim.NCOND + c] > 0;
    const rk = geneRisk(i, c);
    row(COND_SHORT[c], genePairs(i, c * sim.CLOC, sim.CLOC, '#e8705c'), has ? 'has it' : 'risk ' + rk[0], has ? '#e8705c' : rk[1]);
  }
  head('Hidden harmful genes');
  let one = 0, two = 0;
  for (let l = 30; l < 46; l++) { const n = sim.locusCopies(i, l); if (n === 1) one++; else if (n === 2) two++; }
  para('These 16 genes are fine with one bad copy but really weaken an animal that gets two. Almost every animal carries a few. ' +
       'Related parents tend to carry the same ones, and that is why inbreeding is bad.');
  row('', genePairs(i, 30, 16, '#f0a040'), two ? two + ' doubled' : 'none doubled', two ? '#e8705c' : '#8cc455');
  head('Relatedness');
  let same = 0;
  for (let l = 46; l < 64; l++) if (sim.hapBit(i, 0, l) === sim.hapBit(i, 1, l)) same++;
  para('18 genes that do nothing. If the parents were unrelated about half of them match up, and if they were related more of them do.');
  const mk2 = document.createElement('div'); mk2.style.cssText = 'display:flex;flex-direction:column;gap:1px;line-height:0';
  for (let h = 0; h < 2; h++) {
    const r = document.createElement('div'); r.style.cssText = 'display:flex';
    for (let l = 46; l < 64; l++) r.appendChild(geneCell(true, sim.hapBit(i, h, l) ? '#6f9ccf' : '#cdb98a'));
    mk2.appendChild(r);
  }
  row('', mk2, same + ' of 18 match');
  head('Coat');
  const lc = sim.genoCopies(i, 2);
  para('Leucism (a pale coat) only shows up with two copies. ' + (lc === 2 ? 'It has two, so it is pale.' : lc === 1 ? 'It has one, so it looks normal but can still pass it on.' : 'It has none.') +
       (spec.key === 'wolf' ? ' In wolves a black coat only needs one copy. ' + (sim.genoCopies(i, 3) ? 'It has ' + (sim.genoCopies(i, 3) === 2 ? 'two' : 'one') + ', so it is black.' : 'It has none, so it is grey.') : ''));
  return box;
}
const COND_WHAT = [
  ['Partly blind. It only sees about half as far.', 'Almost blind, so it gets by on hearing and smell.'],
  ['One leg is shorter and set wrong, so it limps its whole life.', 'It can barely put weight on the leg, so it is slow when it runs.'],
  ['Gets tired faster and needs more food.', 'Its heart could give out during a hard chase.'],
  ['Hunched back. It breaks more easily if something hits it.', 'Hunched back and weak back legs, so it can\u2019t run full speed.'],
  ['It has trouble eating, so it stays skinny.', 'It could barely nurse as a baby and it is still skinny.']];
function condLines(i) {
  const out = [], T = sim.C_T;
  for (let c = 0; c < 5; c++) {
    const v = sim.aCond[i * 5 + c];
    if (!(v > 0)) continue;
    const sev = v >= 0.7 ? 'severe' : v >= 0.45 ? 'moderate' : 'mild';
    const gpct = Math.round(sim.aLiab[i * 5 + c] / T[c] * 100);
    const env = sim.aEnvL[i];
    let why = 'Its genes got it ' + gpct + '% of the way to having this';
    why += env > 0.05 ? ', and its mother going hungry while pregnant pushed it over.' : (gpct >= 100 ? '.' : ', and bad luck while it was growing did the rest.');
    if (sim.aF[i] >= 0.0625) why += ' Its parents were related (F ' + sim.aF[i].toFixed(2) + '), which makes getting two bad copies more likely.';
    out.push({ name: sim.COND_INFO[c].name, sev: sev, what: COND_WHAT[c][v >= 0.6 ? 1 : 0], why: why });
  }
  return out;
}
function fText(F) {
  return F >= 0.375 ? 'more inbred than brother and sister parents' : F >= 0.24 ? 'about like a parent and its young, or brother and sister' :
         F >= 0.11 ? 'about like half siblings' : F >= 0.055 ? 'about like first cousins' : 'parents were distantly related';
}
function bonesOf(key, stage) {
  let set = BONES[key];
  if (!set) {
    const spec = SP[KEYI[key]];
    const rest = sheetOf(key, 0)[3][0];
    const ds = spec.drawScale || 1;
    const L = Math.max(7, Math.round(rest.width * ds * 0.95));
    const Hh = Math.max(6, Math.round(rest.height * ds * 0.62));
    const plan = spec.flies ? 1 : spec.aquatic ? 2 : key === 'grasshopper' ? 3 : 0;
    const horns = key === 'deer' || key === 'moose';
    set = BONES[key] = BONE_WEAR.map(function (wv, k) {
      return bake(SC.skeleton(L, Hh, plan, wv, horns, BONE_MEAT[k]));
    });
  }
  return set[stage];
}
const NEST = [0, 1].map(function (big) {
  return [0, 1].map(function (v) { return bake(SC.nest(big, v)); });
});
const CARCASS = [0, 1].map(function (big) {
  return [0, 1, 2].map(function (st) { return bake(SC.carcass(st * 0.45 + 0.1, big)); });
});
const ICONN = {};
for (const s of SP) ICONN[s.key] = buildVariant(s.key, s.key === 'deer' || s.key === 'moose' ? 1 : 0)[0][0];

const ICONS = {
  alarm: ['.#.', '.#.', '.#.', '...', '.#.'],
  heart: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  leaf:  ['..#..', '.###.', '#####', '.###.', '..#..'],
  sleep: ['####.', '...#.', '..#..', '.#...', '####.'],
  drop:  ['..#..', '.###.', '#####', '#####', '.###.'],
  anger: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  hurt:  ['..#..', '..#..', '#####', '..#..', '..#..'],
  look:  ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  howl:  ['#...#', '.#.#.', '..#..', '.###.', '#...#'],
  sick:  ['.###.', '#.#.#', '#####', '.#.#.', '#.#.#']
};
const ICONC = { alarm: '#ffd54a', heart: '#ff8fb0', leaf: '#9ee04a', sleep: '#bfd8ff',
                drop: '#7fc8f0', anger: '#ff6a4a', hurt: '#e05a5a',
                look: '#cfe6ff', howl: '#d8c4ff', sick: '#b6d36a' };
function drawIcon(g, name, x, y, alpha) {
  const rows = ICONS[name], c = ICONC[name];
  g.save(); if (alpha) g.globalAlpha = alpha;
  if (name !== 'sleep') { g.fillStyle = 'rgba(12,16,8,.7)'; g.fillRect(x - 1, y - 1, rows[0].length + 2, rows.length + 2); }
  g.fillStyle = c;
  for (let r = 0; r < rows.length; r++) for (let q = 0; q < rows[r].length; q++)
    if (rows[r][q] === '#') g.fillRect(x + q, y + r, 1, 1);
  g.restore();
}

const TOPPAD = { moose: 7 / 44, deer: 4 / 30 };
let sim, seed = 10, speed = 1, running = true, picked = -1, follow = false, pickBar = null;
let W, H, WPX, HPX;
let miniBase, shortDecor, tallDecor, tallByRow, animPhase, flyHt, sinkV, lastHead, headT, bankT, bankV, paintedSeason = -1, seenTerrain = -1;
let camX = 0, camY = 0, zoom = 2;
const hidden = new Array(NSP).fill(false);

const world = document.getElementById('world');
const wctx = world.getContext('2d', { alpha: false });
const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');

const CHUNK = 24, CPX = CHUNK * TILE;
const FALL_TICKS = 110;
const MAXCHUNKS = 80;
let chunks = null, chunkUse = null, chunkTick = 0, chunkW = 0, chunkH = 0;
let shortByChunk = null, dirtyChunks = null;

const GROUND = [
  [['#3f77a8', '#4079aa', '#3e75a6'], ['#5f7a4a', '#627e4e', '#5c7547'], ['#6fae40', '#72b242', '#6caa3e'],
   ['#3a601e', '#3d6520', '#385c1b'], ['#6e6a5f', '#726e62', '#6a665c']],
  [['#3d74a8', '#3e76aa', '#3c72a6'], ['#5c7647', '#5f7a4a', '#587244'], ['#6aa43c', '#6da83e', '#67a03a'],
   ['#355c1c', '#38601e', '#32581a'], ['#6e6a5f', '#726e62', '#6a665c']],
  [['#3b6f9c', '#3c709e', '#3a6e9a'], ['#6b7246', '#6e7649', '#686e44'], ['#8a9636', '#8e9b38', '#869234'],
   ['#55551f', '#585921', '#52521d'], ['#70695c', '#746c60', '#6c665a']],
  [['#3f6f92', '#407094', '#3e6e90'], ['#9db0ae', '#a2b4b2', '#99acaa'], ['#cedde4', '#d2e0e7', '#cadae1'],
   ['#7c8c84', '#809088', '#788880'], ['#b2b9c0', '#b6bdc4', '#aeb5bc']]
];
const BLEND_STEPS = 15;
let seasonA = 0, seasonB = 0, seasonMix = 0, seasonStep = 0;
function updateSeasonBlend() {
  const a = sim.season(), p = sim.seasonPhase();
  seasonA = a;
  seasonB = (a + 1) % 4;
  const raw = a === 3 ? Math.max(0, Math.min(1, (p * 3 - 2.2) / 0.8)) : p > 0.45 ? (p - 0.45) / 0.55 : 0;
  seasonStep = Math.round(raw * BLEND_STEPS);
  seasonMix = seasonStep / BLEND_STEPS;
}
const MIXCACHE = new Map();
const DEPTH_STOPS = [[0, '#7db4c4'], [0.9, '#5c99bc'], [1.8, '#4687b4'], [2.8, '#3a77a8'],
                     [4.0, '#30699b'], [5.5, '#295d8e'], [8, '#245384']];
function depthColour(d) {
  if (d <= 0) return DEPTH_STOPS[0][1];
  for (let k = 1; k < DEPTH_STOPS.length; k++) {
    if (d <= DEPTH_STOPS[k][0]) {
      const a = DEPTH_STOPS[k - 1], b = DEPTH_STOPS[k];
      return mixHex(a[1], b[1], (d - a[0]) / (b[0] - a[0]));
    }
  }
  return DEPTH_STOPS[DEPTH_STOPS.length - 1][1];
}
function mixHex(ca, cb, t) {
  if (t <= 0) return ca;
  if (t >= 1) return cb;
  const key = ca + cb + t;
  let got = MIXCACHE.get(key);
  if (got) return got;
  const pa = parseInt(ca.slice(1), 16), pb = parseInt(cb.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g2 = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const b2 = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  got = '#' + (((1 << 24) + (r << 16) + (g2 << 8) + b2).toString(16).slice(1));
  MIXCACHE.set(key, got);
  return got;
}
function terrColour(t, v, se) {
  const pal = GROUND[se] || GROUND[0];
  const row = pal[t], c = row[v % 3];
  if (seasonMix <= 0 || se !== seasonA) return c;
  return mixHex(c, GROUND[seasonB][t][v % 3], seasonMix);
}

function chunkIndex(cx, cy) { return cy * chunkW + cx; }

function paintIce(g, X, Y, tx, ty, ti, W, H) {
  const stage = sim.iceStage ? sim.iceStage[ti] : 2;
  const h = function (a, b) { return (((a * 73856093) ^ (b * 19349663)) >>> 0) % 1000; };
  if (stage === 1) {
    g.fillStyle = '#6f8ea6'; g.fillRect(X, Y, TILE, TILE);
    const hb = h(tx + 7, ty + 3);
    g.fillStyle = 'rgba(235,244,250,.55)';
    for (let k = 0; k < 3; k++) g.fillRect(X + (hb * (k + 3)) % TILE, Y + (hb * (k + 7) >> 2) % TILE, 1, 1);
    g.fillStyle = 'rgba(220,235,245,.35)'; g.fillRect(X + (hb % TILE), Y + ((hb >> 3) % TILE), Math.min(4, TILE), 1);
    return;
  }
  if (stage === 3) {
    g.fillStyle = '#a9b8c1'; g.fillRect(X, Y, TILE, TILE);
    const hr = h(tx + 11, ty + 5);
    g.fillStyle = 'rgba(70,100,125,.28)';
    const pw = 2 + hr % Math.max(1, TILE >> 1), px = hr % Math.max(1, TILE - pw), py = (hr >> 4) % Math.max(1, TILE - 2);
    g.fillRect(X + px, Y + py, pw, 2);
    g.fillStyle = 'rgba(230,238,242,.35)'; g.fillRect(X + (hr >> 2) % TILE, Y + (hr >> 6) % TILE, 2, 1);
    return;
  }
  g.fillStyle = '#d5e1e8'; g.fillRect(X, Y, TILE, TILE);
  const hs = h(tx, ty);
  if (hs % 4 === 0) {
    const len = 3 + (hs % 7), ox = hs % Math.max(1, TILE - len), oy = (hs >> 3) % TILE;
    g.fillStyle = 'rgba(248,251,253,.55)'; g.fillRect(X + ox, Y + oy, len, 1);
  }
  if (hs % 13 === 0) {
    g.fillStyle = 'rgba(120,148,170,.35)';
    let cx = 0, cy = (hs >> 4) % TILE;
    for (let k = 0; k < TILE; k++) {
      g.fillRect(X + cx, Y + cy, 1, 1);
      cx++; if (h(tx * 97 + k, ty) % 3 === 0) cy += (h(k, tx + ty) & 1) ? 1 : -1;
      if (cy < 0 || cy >= TILE) break;
    }
  }
}

function paintChunk(ci, season) {
  let rec = chunks.get(ci);
  if (!rec) {
    if (chunks.size >= MAXCHUNKS) {
      let oldest = -1, oldestT = Infinity;
      chunks.forEach(function (r, k) { if (r.used < oldestT) { oldestT = r.used; oldest = k; } });
      if (oldest >= 0) chunks.delete(oldest);
    }
    const cv = document.createElement('canvas');
    cv.width = CPX; cv.height = CPX;
    rec = { cv: cv, season: -1, used: 0 };
    chunks.set(ci, rec);
  }
  rec.used = ++chunkTick;
  const key = season * 100 + seasonStep + (sim.iceVer || 0) * 1000;
  const fresh = rec.season !== key;
  const isDirty = dirtyChunks.has(ci);
  if (!fresh && !isDirty) return rec;
  if (!fresh && repaintBudget <= 0) return rec;
  if (isDirty) dirtyChunks.delete(ci);
  if (!fresh) repaintBudget--;
  rec.season = key;

  const cx = (ci % chunkW) | 0, cy = (ci / chunkW) | 0;
  const tx0 = cx * CHUNK, ty0 = cy * CHUNK;
  const g = rec.cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, CPX, CPX);
  const rng = ECO.makeRng(seed * 7919 + ci * 131 + 13);

  for (let dy = 0; dy < CHUNK; dy++) for (let dx = 0; dx < CHUNK; dx++) {
    const tx = tx0 + dx, ty = ty0 + dy;
    if (tx >= W || ty >= H) continue;
    const ti = ty * W + tx, t = sim.terrain[ti];
    const jy = ((ty * 2654435761) >>> 0) % 3, jx = ((tx * 2246822519) >>> 0) % 3;
    const hx = (tx + jy) >> 1, hy = (ty + jx) >> 1;
    const v = (((hx * 73856093) ^ (hy * 19349663) ^ ((hx + hy) * 83492791)) >>> 0) % 3;
    const X = dx * TILE, Y = dy * TILE;
    let fillC = terrColour(t, v, season);
    let smooth = 0;
    if (t === ECO.WATER && sim.wkind) {
      let acc = sim.wkind[ti], cnt = 1;
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = tx + d[0], ny = ty + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nj = ny * W + nx;
        if (sim.terrain[nj] !== ECO.WATER) continue;
        acc += sim.wkind[nj]; cnt++;
      }
      smooth = acc / cnt;
      if (smooth > 0.05) {
        fillC = mixHex(fillC, terrColour(t, 1, season), Math.min(1, smooth * 0.55));
        fillC = mixHex(fillC, '#b9d6e6', Math.min(0.42, smooth * 0.10));
      }
    }
    g.fillStyle = fillC;
    g.fillRect(X, Y, TILE, TILE);
    const tileIced = !!(t === ECO.WATER && sim.iceOn && sim.iceT && sim.iceT[ti]);
    if (t === ECO.WATER && sim.shoreDist && smooth < 2) {
      const cd = function (cx2, cy2) {
        let acc = 0, n = 0;
        for (let oy = -1; oy <= 0; oy++) for (let ox = -1; ox <= 0; ox++) {
          const nx = cx2 + ox, ny = cy2 + oy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const nj = ny * W + nx;
          acc += sim.terrain[nj] === ECO.WATER ? Math.min(8, sim.shoreDist[nj]) : 0; n++;
        }
        return n ? acc / n : 0;
      };
      const c00 = cd(tx, ty), c10 = cd(tx + 1, ty), c01 = cd(tx, ty + 1), c11 = cd(tx + 1, ty + 1);
      {
        const PX = Math.max(1, Math.round(TILE / 8)) * 2;
        const fade = 1 - Math.max(0, Math.min(1, (smooth - 1.1) / 0.9));
        const iceK = 0, ice = false;
        const iceBase = GROUND[3][t][v % 3];
        for (let by = 0; by < TILE; by += PX) for (let bx = 0; bx < TILE; bx += PX) {
          const u = (bx + PX / 2) / TILE, w2 = (by + PX / 2) / TILE;
          let dv = (c00 * (1 - u) + c10 * u) * (1 - w2) + (c01 * (1 - u) + c11 * u) * w2;
          const hn = ((((tx * 8 + bx) * 73856093) ^ ((ty * 8 + by) * 19349663)) >>> 0) % 100;
          dv += (hn - 50) / 220;
          dv = Math.round(dv / 0.45) * 0.45;
          const open = depthColour(dv);
          let frozen = mixHex('#dce8ef', '#b3c8d6', Math.max(0, Math.min(1, (dv - 0.4) / 5)));
          {
            const gx = tx * 8 + bx, gy = ty * 8 + by;
            const dr = Math.sin(gx * 0.11 + gy * 0.045) + Math.sin(gx * 0.031 - gy * 0.083 + 1.7);
            const q = Math.round(Math.max(-1, Math.min(1, dr * 0.6)) * 2) / 2;
            if (q > 0) frozen = mixHex(frozen, '#eef4f8', q * 0.6);
            else if (q < 0) frozen = mixHex(frozen, '#97afc1', -q * 0.35);
          }
          let col = iceK <= 0 ? open : iceK >= 1 ? frozen : mixHex(open, frozen, iceK);
          if (fade < 1) col = mixHex(fillC, col, fade);
          g.fillStyle = col;
          g.fillRect(X + bx, Y + by, Math.min(PX, TILE - bx), Math.min(PX, TILE - by));
        }
        if (!ice && sim.deep && sim.deep[ti] === 2) for (let k = 0; k < 2; k++) {
          const P1 = Math.max(1, Math.round(TILE / 8));
          g.fillStyle = 'rgba(10,30,55,.18)';
          g.fillRect(X + rng.int(TILE - 4 * P1), Y + rng.int(TILE - P1), P1 * (2 + rng.int(3)), P1);
        }
      }
    }
    if (tileIced) paintIce(g, X, Y, tx, ty, ti, W, H);
    if (t !== ECO.WATER && sim.elev) {
      const E = sim.elev;
      const sh = function (cx2, cy2) {
        const x = Math.max(1, Math.min(W - 2, cx2)), y = Math.max(1, Math.min(H - 2, cy2)), i = y * W + x;
        return Math.max(-1, Math.min(1, (-(E[i + 1] - E[i - 1]) - (E[i + W] - E[i - W])) / 2 / 0.016));
      };
      const s00 = sh(tx, ty), s10 = sh(tx + 1, ty), s01 = sh(tx, ty + 1), s11 = sh(tx + 1, ty + 1);
      const Q = 4;
      for (let by = 0; by < TILE; by += Q) for (let bx = 0; bx < TILE; bx += Q) {
        const u = (bx + Q / 2) / TILE, w2 = (by + Q / 2) / TILE;
        let v = (s00 * (1 - u) + s10 * u) * (1 - w2) + (s01 * (1 - u) + s11 * u) * w2;
        v = Math.round(v * 3) / 3;
        if (v > 0) { g.fillStyle = 'rgba(255,248,226,' + (v * 0.10).toFixed(3) + ')'; g.fillRect(X + bx, Y + by, Q, Q); }
        else if (v < 0) { g.fillStyle = 'rgba(16,22,30,' + (-v * 0.13).toFixed(3) + ')'; g.fillRect(X + bx, Y + by, Q, Q); }
      }
    }
    for (let k = 0; k < (t === ECO.ROCK ? 7 : 5); k++) {
      g.fillStyle = rng.chance(0.5) ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)';
      g.fillRect(X + rng.int(TILE), Y + rng.int(TILE), 1 + (t === ECO.ROCK ? 1 : 0), 1);
    }
    if (t === ECO.FOREST && season !== 3) for (let k = 0; k < 4; k++) {
      g.fillStyle = ['rgba(138,101,64,.28)', 'rgba(94,66,40,.26)', 'rgba(196,175,70,.16)'][rng.int(3)];
      g.fillRect(X + rng.int(TILE), Y + rng.int(TILE), 2, 1);
    }
    if (t === ECO.WATER) {
      const wk = sim.wkind ? sim.wkind[ti] : 0;
      if (wk > 0 && !tileIced) {
        const sm = smooth;
        const streaks = Math.round(sm * 3.4);
        for (let k = 0; k < streaks; k++) {
          const ln = 3 + rng.int(TILE - 3), ox = rng.int(TILE - 2), oy = rng.int(TILE);
          g.fillStyle = 'rgba(255,255,255,' + (0.18 + sm * 0.17).toFixed(2) + ')';
          g.fillRect(X + ox, Y + oy, Math.min(ln, TILE - ox), 1);
        }
        if (wk === 4) {
          const oy = 1 + rng.int(TILE - 3), lw = 4 + rng.int(TILE - 4);
          g.fillStyle = 'rgba(252,254,255,.62)';
          g.fillRect(X + rng.int(TILE - lw), Y + oy, lw, 2);
        }
      }
      if (sim.ford && sim.ford[ti] && !tileIced) {
        g.fillStyle = season === 3 ? 'rgba(206,228,240,.42)' : 'rgba(186,196,170,.40)';
        g.fillRect(X, Y, TILE, TILE);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = 'rgba(214,202,170,.5)';
          g.fillRect(X + rng.int(TILE), Y + rng.int(TILE), 1, 1);
        }
      }
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      if (!tileIced && sim.iceOn && sim.wkind) for (const d of nb) {
        const nx = tx + d[0], ny = ty + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nj = ny * W + nx;
        if (sim.terrain[nj] !== ECO.WATER || !sim.iceT[nj]) continue;
        for (let k = 0; k < TILE; k++) {
          const dep = 1 + ((((tx * 31 + ty * 17 + k * 7) * 2654435761) >>> 0) % 3);
          g.fillStyle = '#d7e3ea';
          if (d[0] > 0) g.fillRect(X + TILE - dep, Y + k, dep, 1);
          else if (d[0] < 0) g.fillRect(X, Y + k, dep, 1);
          else if (d[1] > 0) g.fillRect(X + k, Y + TILE - dep, 1, dep);
          else g.fillRect(X + k, Y, 1, dep);
        }
      }
      for (const d of nb) {
        const nx = tx + d[0], ny = ty + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (sim.terrain[ny * W + nx] === ECO.WATER) continue;
        g.fillStyle = season === 3 ? 'rgba(200,222,234,.75)' : 'rgba(203,179,138,.55)';
        if (d[0]) g.fillRect(X + (d[0] > 0 ? TILE - 3 : 0), Y, 3, TILE);
        else g.fillRect(X, Y + (d[1] > 0 ? TILE - 3 : 0), TILE, 3);
      }
    }
    if (t !== ECO.WATER) {
      const bkt = Math.max(0, Math.min(5, Math.round(sim.grass[ti] * 5)));
      if (bkt > 0) {
        g.fillStyle = season === 3 ? 'rgba(236,244,248,' + (bkt / 5 * 0.22) + ')'
                    : season === 2 ? 'rgba(196,170,60,' + (bkt / 5 * 0.24) + ')'
                    : 'rgba(122,186,70,' + (bkt / 5 * 0.28) + ')';
        g.fillRect(X, Y, TILE, TILE);
        const sheet = TUFT[season][bkt];
        g.drawImage(sheet[(tx + ty) & 1], X + 1, Y + 5);
        if (bkt >= 3) g.drawImage(sheet[(tx * 3 + ty) & 1], X + 6, Y + 6);
        if (seasonMix > 0) {
          const nx = TUFT[seasonB][bkt];
          g.globalAlpha = seasonMix;
          g.drawImage(nx[(tx + ty) & 1], X + 1, Y + 5);
          if (bkt >= 3) g.drawImage(nx[(tx * 3 + ty) & 1], X + 6, Y + 6);
          g.globalAlpha = 1;
        }
      }
    }
  }
  const list = shortByChunk[ci];
  if (list) for (let k = 0; k < list.length; k++) {
    const d = list[k], img = d[0][season][d[1]];
    if (img.width <= 1) continue;
    if (d[0] === LILYSET) {
      const mo = sim.monthNow ? sim.monthNow() : 6;
      if (mo < 4.8 || mo > 9.2) continue;
      const lt = Math.min(H - 1, Math.max(0, ((d[3] + 6) / TILE) | 0)) * W + Math.min(W - 1, Math.max(0, (d[2] / TILE) | 0));
      if (sim.iceT && sim.iceT[lt]) continue;
    }
    const dx0 = Math.round(d[2] - tx0 * TILE - img.width / 2);
    g.drawImage(img, dx0, Math.round(d[3] - ty0 * TILE - img.height));
    if (seasonMix > 0) {
      const nx = d[0][seasonB][d[1]];
      if (nx.width > 1) {
        g.globalAlpha = seasonMix;
        g.drawImage(nx, Math.round(d[2] - tx0 * TILE - nx.width / 2),
                    Math.round(d[3] - ty0 * TILE - nx.height));
        g.globalAlpha = 1;
      }
    }
  }
  return rec;
}

let lastBucket = null;
function markGrassChanges() {
  let scanned = 0;
  const step = 7;
  for (let k = 0; k < 2600; k++) {
    grassCursor = (grassCursor + step) % (W * H);
    const ti = grassCursor;
    if (sim.terrain[ti] === ECO.WATER) continue;
    const b = Math.max(0, Math.min(5, Math.round(sim.grass[ti] * 5)));
    if (lastBucket[ti] === b) continue;
    lastBucket[ti] = b;
    const tx = ti % W, ty = (ti / W) | 0;
    dirtyChunks.add(chunkIndex((tx / CHUNK) | 0, (ty / CHUNK) | 0));
    scanned++;
    if (scanned > 90) break;
  }
}
let grassCursor = 0;

function paintMiniBase(season) {
  const g = miniBase.getContext('2d');
  const img = g.createImageData(W, H);
  const ICEC = ['', '#6f8ea6', '#d5e1e8', '#a9b8c1'];
  for (let i = 0; i < W * H; i++) {
    const c = (sim.iceT && sim.iceT[i]) ? ICEC[sim.iceStage[i] || 2] : terrColour(sim.terrain[i], 1, season);
    img.data[i * 4] = parseInt(c.slice(1, 3), 16);
    img.data[i * 4 + 1] = parseInt(c.slice(3, 5), 16);
    img.data[i * 4 + 2] = parseInt(c.slice(5, 7), 16);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

function buildWorld(fresh) {
  W = sim.W; H = sim.H; WPX = W * TILE; HPX = H * TILE;
  fogBias = null; firstWx = true;
  const rng = ECO.makeRng(seed * 104729 + 7);
  chunkW = Math.ceil(W / CHUNK); chunkH = Math.ceil(H / CHUNK);
  chunks = new Map(); dirtyChunks = new Set(); chunkTick = 0;
  lastBucket = new Int8Array(W * H).fill(-1);
  grassCursor = 0;
  miniBase = document.createElement('canvas'); miniBase.width = W; miniBase.height = H;
  if (fresh) {
    mini.width = W; mini.height = H;
    mini.style.width = Math.min(208, Math.round(W * 0.62)) + 'px';
  }

  shortDecor = []; tallDecor = [];
  const simTreeTile = new Uint8Array(W * H);
  for (let b = 0; b < sim.trN; b++) {
    const tix = Math.min(W - 1, sim.trX[b] | 0), tiy = Math.min(H - 1, sim.trY[b] | 0);
    simTreeTile[tiy * W + tix] = 1;
  }
  let rs = 0;
  const rnd = function () {
    rs ^= rs << 13; rs >>>= 0; rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0;
    return rs / 4294967296;
  };
  const rint = function (n) { return (rnd() * n) | 0; };
  const rchance = function (pp) { return rnd() < pp; };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    const t = sim.terrain[ty * W + tx];
    if (simTreeTile[ty * W + tx]) continue;
    rs = ((seed * 374761393) ^ (tx * 668265263) ^ (ty * 2246822519)) >>> 0;
    if (!rs) rs = 1;
    rnd(); rnd();
    const cx = tx * TILE + TILE / 2 + rint(13) - 6, by = ty * TILE + TILE + 3 + rint(9) - 4;
    if (t === ECO.FOREST) {
      if (rchance(0.27)) {
        tallDecor.push([rchance(0.42) ? CONIFER : TREE, rint(2), cx, by + 2, 1, 1]);
        if (rchance(0.16)) tallDecor.push([rchance(0.5) ? CONIFER : TREE, rint(2),
          cx + rint(15) - 7, by + rint(11) - 5, 1, 1]);
      } else if (rchance(0.34)) tallDecor.push([SHRUB, rint(2), cx, by, 0, 0.5]);
      else if (rchance(0.42)) shortDecor.push([[FERN, LOG][rint(2)], rint(2), cx, by]);
    } else if (t === ECO.ROCK) {
      if (rchance(0.2)) tallDecor.push([ROCKS, rint(2), cx, by, 0, 0]);
      else if (rchance(0.42)) shortDecor.push([SCREE, rint(2), cx, by]);
    } else if (t === ECO.MARSH) {
      if (rchance(0.32)) tallDecor.push([REED, rint(2), cx, by, 0, 1.5]);
      else if (rchance(0.14)) shortDecor.push([FERN, rint(2), cx, by]);
    } else if (t === ECO.MEADOW) {
      if (rchance(0.09)) shortDecor.push([FLOWER, rint(4), cx, by]);
      else if (rchance(0.05)) tallDecor.push([SHRUB, rint(2), cx, by, 0, 0.5]);
      else if (rchance(0.03)) tallDecor.push([TREE, rint(2), cx, by + 2, 1, 1]);
    } else if (t === ECO.WATER && rchance(0.05)) {
      if ((!sim.wkind || sim.wkind[ty * W + tx] <= 1) && (!sim.shoreDist || sim.shoreDist[ty * W + tx] <= 2)) shortDecor.push([LILYSET, rint(2), cx, by - 6]);
    }
  }
  shortByChunk = [];
  for (let i = 0; i < chunkW * chunkH; i++) shortByChunk.push(null);
  for (const d of shortDecor) {
    const x0 = ((d[2] - 16) / CPX) | 0, x1 = ((d[2] + 16) / CPX) | 0;
    const y0 = ((d[3] - 32) / CPX) | 0, y1 = ((d[3] + 4) / CPX) | 0;
    for (let cy = Math.max(0, y0); cy <= Math.min(chunkH - 1, y1); cy++)
      for (let cx2 = Math.max(0, x0); cx2 <= Math.min(chunkW - 1, x1); cx2++) {
        const ci = chunkIndex(cx2, cy);
        if (!shortByChunk[ci]) shortByChunk[ci] = [];
        shortByChunk[ci].push(d);
      }
  }
  for (const list of shortByChunk) if (list) list.sort(function (p, q) { return p[3] - q[3]; });

  tallByRow = [];
  for (let r = 0; r <= H + 4; r++) tallByRow.push([]);
  for (const d of tallDecor) {
    const r = Math.max(0, Math.min(H + 3, Math.floor(d[3] / TILE)));
    tallByRow[r].push(d);
  }
  for (const rowList of tallByRow) rowList.sort(function (p, q) { return p[3] - q[3]; });

  if (fresh || !animPhase) {
    animPhase = new Float32Array(sim.MAX);
    flyHt = new Float32Array(sim.MAX);
    sinkV = new Float32Array(sim.MAX).fill(1);
    lastHead = new Float32Array(sim.MAX);
    headT = new Int32Array(sim.MAX); bankT = new Float32Array(sim.MAX); bankV = new Float32Array(sim.MAX);
  }
  paintedSeason = -1;
  updateSeasonBlend();
  paintMiniBase(sim.season());
  if (!fresh) return;
  let bx = WPX / 2, by = HPX / 2, bestN = -1;
  for (let i = 0; i <= sim.hiIndex; i += 1) {
    if (!sim.aAlive[i] || SP[sim.aSp[i]].bodyE < 50 || SP[sim.aSp[i]].aquatic || SP[sim.aSp[i]].flies) continue;
    let n = 0;
    for (let j = 0; j <= sim.hiIndex; j += 3) {
      if (!sim.aAlive[j]) continue;
      const dx = sim.aX[j] - sim.aX[i], dy = sim.aY[j] - sim.aY[i];
      if (dx * dx + dy * dy < 400) n++;
    }
    if (n > bestN) { bestN = n; bx = sim.aX[i] * TILE; by = sim.aY[i] * TILE; }
  }
  camX = bx - viewW() / 2;
  camY = by - viewH() / 2;
  clampCam();
}

function viewW() { return world.width; }
function viewH() { return world.height; }
function resizeCanvas() {
  const vw = Math.max(320, window.innerWidth), vh = Math.max(380, window.innerHeight);
  world.width = Math.ceil(vw / zoom);
  world.height = Math.ceil(vh / zoom);
  wctx.imageSmoothingEnabled = false;
  clampCam();
}
function clampCam() {
  camX = WPX <= viewW() ? (WPX - viewW()) / 2 : Math.max(0, Math.min(WPX - viewW(), camX));
  camY = HPX <= viewH() ? (HPX - viewH()) / 2 : Math.max(0, Math.min(HPX - viewH(), camY));
}

function lightTint(L, season) {
  let r, g, b;
  if (L > 0.72) { const k = (L - 0.72) / 0.28; r = 255; g = 216 + 39 * k; b = 182 + 73 * k; }
  else if (L > 0.42) { const k = (L - 0.42) / 0.30; r = 196 + 59 * k; g = 154 + 62 * k; b = 152 + 30 * k; }
  else { const k = Math.max(0, (L - 0.20) / 0.22); r = 104 + 96 * k; g = 118 + 40 * k; b = 172 - 20 * k; }
  if (season === 3) { r = r * 0.95 + 16; g = g * 0.97 + 15; b = b * 1.0 + 18; }
  if (season === 2) { r = Math.min(255, r * 1.04); g = g * 0.99; b = b * 0.92; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}

const CRMAX = 9000;
const CR = { n: 0, x: new Float32Array(CRMAX), y: new Float32Array(CRMAX), tx: new Float32Array(CRMAX),
  ty: new Float32Array(CRMAX), cell: new Int32Array(CRMAX), mode: new Uint8Array(CRMAX),
  t: new Float32Array(CRMAX), flip: new Uint8Array(CRMAX), ph: new Float32Array(CRMAX),
  own: new Float32Array(CRMAX), a: new Float32Array(CRMAX), cnt: null, lastTick: -1, simRef: null, lastWake: 0 };
const CR_HAB = [0, 0.55, 0.12, 1, 0.05];
const CR_PRED = { fox: 1, lynx: 1, wolf: 1, bear: 1 };
function crowdSpot(c) {
  const SC = sim.SCELL, cx = c % sim.SW, cy = (c / sim.SW) | 0;
  let dry = null;
  for (let k = 0; k < 40; k++) {
    const tx = cx * SC + Math.random() * SC, ty = cy * SC + Math.random() * SC;
    if (tx >= W - 0.5 || ty >= H - 0.5) continue;
    const t = sim.terrain[(ty | 0) * W + (tx | 0)];
    if (Math.random() < (CR_HAB[t] || 0)) return [tx, ty];
    if (!dry && t !== ECO.WATER) dry = [tx, ty];
  }
  return dry;
}
function crowdSync() {
  if (CR.simRef !== sim) { CR.simRef = sim; CR.n = 0; CR.cnt = new Int32Array(sim.SW * sim.SH); CR.lastTick = sim.tick; }
  if (!sim.hareN) return;
  const cnt = CR.cnt, N = cnt.length;
  const over = new Int32Array(N);
  let anyOver = false;
  for (let c = 0; c < N; c++) {
    const want = sim.hareN[c];
    if (cnt[c] > want + 0.5) { over[c] = cnt[c] - Math.round(want); anyOver = true; }
  }
  if (anyOver) {
    for (let k = 0; k < CR.n; k++) {
      const c = CR.cell[k];
      if (over[c] <= 0) continue;
      over[c]--; cnt[c]--;
      const L = --CR.n;
      if (k !== L) {
        CR.x[k] = CR.x[L]; CR.y[k] = CR.y[L]; CR.tx[k] = CR.tx[L]; CR.ty[k] = CR.ty[L]; CR.cell[k] = CR.cell[L];
        CR.mode[k] = CR.mode[L]; CR.t[k] = CR.t[L]; CR.flip[k] = CR.flip[L]; CR.ph[k] = CR.ph[L];
        CR.own[k] = CR.own[L]; CR.a[k] = CR.a[L];
      }
      k--;
    }
  }
  for (let c = 0; c < N && CR.n < CRMAX; c++) {
    const want = sim.hareN[c];
    let tries = 0;
    while (cnt[c] < want - 0.5 && CR.n < CRMAX && tries < 400) {
      tries++;
      const p = crowdSpot(c);
      if (!p) break;
      const k = CR.n++;
      CR.x[k] = CR.tx[k] = p[0]; CR.y[k] = CR.ty[k] = p[1]; CR.cell[k] = c;
      CR.mode[k] = 0; CR.t[k] = Math.random() * 300; CR.flip[k] = Math.random() < 0.5 ? 1 : 0;
      CR.ph[k] = Math.random() * 8; CR.own[k] = Math.random(); CR.a[k] = 0;
      cnt[c]++;
    }
  }
}
function crowdMove(x0, x1, y0, y1, dt) {
  const el = Math.max(0, Math.min(60, sim.tick - CR.lastTick));
  CR.lastTick = sim.tick;
  const L = sim.light ? sim.light() : 1, active = L < 0.45 ? 0.55 : L < 0.75 ? 0.3 : 0.1;
  const preds = [];
  for (let i = 0; i <= sim.hiIndex; i++) {
    if (!sim.aAlive[i] || !CR_PRED[SP[sim.aSp[i]].key] || sim.isYoung(i)) continue;
    if (sim.aX[i] < x0 - 6 || sim.aX[i] > x1 + 6 || sim.aY[i] < y0 - 6 || sim.aY[i] > y1 + 6) continue;
    if (sim.aState[i] === ECO.REST) continue;
    preds.push(sim.aX[i], sim.aY[i]);
  }
  const SC = sim.SCELL;
  const now = performance.now();
  if (sim.promoteHare && now - CR.lastWake > 250 && sim.pop[SPK_RABBIT] < 160) {
    CR.lastWake = now;
    for (let i = 0; i <= sim.hiIndex; i++) {
      if (!sim.aAlive[i] || sim.isYoung(i)) continue;
      const key = SP[sim.aSp[i]].key;
      if (key !== 'lynx' && key !== 'fox') continue;
      const ax = sim.aX[i], ay = sim.aY[i];
      if (ax < x0 || ax > x1 || ay < y0 || ay > y1) continue;
      const st = sim.aState[i];
      if (st === ECO.REST || st === ECO.HUNT || st === ECO.SCAVENGE || st === ECO.CARRY || st === ECO.FLEE) continue;
      if (sim.aE[i] > SP[sim.aSp[i]].maxE * (key === 'lynx' ? 0.85 : 0.6)) continue;
      let bk = -1, bd = key === 'lynx' ? 64 : 36;
      for (let k = 0; k < CR.n; k++) {
        if (CR.a[k] < 1) continue;
        const dx = CR.x[k] - ax, dy = CR.y[k] - ay, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; bk = k; }
      }
      if (bk >= 0 && sim.promoteHare(CR.x[bk], CR.y[bk], false) >= 0) { crowdDrop(bk); break; }
    }
  }
  for (let k = 0; k < CR.n; k++) {
    const x = CR.x[k], y = CR.y[k];
    if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    if (CR.a[k] < 1) CR.a[k] = Math.min(1, CR.a[k] + dt * 1.5);
    if (CR.mode[k] !== 3) {
      for (let q = 0; q < preds.length; q += 2) {
        const dx = x - preds[q], dy = y - preds[q + 1], d2 = dx * dx + dy * dy;
        if (d2 < 12) {
          const d = Math.sqrt(d2) || 1;
          CR.tx[k] = x + dx / d * (4 + Math.random() * 3); CR.ty[k] = y + dy / d * (4 + Math.random() * 3);
          CR.mode[k] = 3; CR.t[k] = 40; break;
        }
      }
    }
    if (el <= 0) continue;
    const m = CR.mode[k];
    if (m === 1 || m === 3) {
      const sp = m === 3 ? 0.32 : 0.05;
      const dx = CR.tx[k] - x, dy = CR.ty[k] - y, d = Math.sqrt(dx * dx + dy * dy);
      const step = Math.min(d, sp * el);
      let nx = x, ny = y;
      if (d > 0.01) { nx = x + dx / d * step; ny = y + dy / d * step; CR.flip[k] = dx < 0 ? 1 : 0; }
      const tt = sim.terrain[Math.min(H - 1, Math.max(0, ny | 0)) * W + Math.min(W - 1, Math.max(0, nx | 0))];
      const cx = CR.cell[k] % sim.SW, cy = (CR.cell[k] / sim.SW) | 0;
      if (tt === ECO.WATER || nx < cx * SC - 2 || nx > (cx + 1) * SC + 2 || ny < cy * SC - 2 || ny > (cy + 1) * SC + 2) {
        CR.mode[k] = 0; CR.t[k] = 30 + Math.random() * 120;
      } else {
        CR.x[k] = nx; CR.y[k] = ny;
        CR.ph[k] += dt * (m === 3 ? 16 : 7);
        if (d <= step + 0.01) { CR.mode[k] = Math.random() < 0.6 ? 2 : 0; CR.t[k] = 40 + Math.random() * 200; }
      }
      if (m === 3 && (CR.t[k] -= el) <= 0) { CR.mode[k] = 0; CR.t[k] = 60 + Math.random() * 120; }
    } else {
      CR.t[k] -= el;
      if (CR.t[k] <= 0) {
        const r = Math.random();
        if (r < active) {
          const a = Math.random() * 6.2832, d = 0.8 + Math.random() * 2.5;
          CR.tx[k] = x + Math.cos(a) * d; CR.ty[k] = y + Math.sin(a) * d; CR.mode[k] = 1;
        } else if (r < active + 0.25) { CR.mode[k] = 2; CR.t[k] = 40 + Math.random() * 160; }
        else { CR.mode[k] = 0; CR.t[k] = 80 + Math.random() * 400; }
      }
    }
  }
}
function crowdDrop(k) {
  CR.cnt[CR.cell[k]]--;
  const L = --CR.n;
  if (k === L) return;
  CR.x[k] = CR.x[L]; CR.y[k] = CR.y[L]; CR.tx[k] = CR.tx[L]; CR.ty[k] = CR.ty[L]; CR.cell[k] = CR.cell[L];
  CR.mode[k] = CR.mode[L]; CR.t[k] = CR.t[L]; CR.flip[k] = CR.flip[L]; CR.ph[k] = CR.ph[L];
  CR.own[k] = CR.own[L]; CR.a[k] = CR.a[L];
}
function crowdWinter(own) {
  const se = sim.season(), ph = sim.seasonPhase();
  if (se === 2) return ph > 0.45 && own < (ph - 0.45) / 0.45;
  if (se === 3) return ph < 0.70 || own > (ph - 0.70) / 0.30;
  if (se === 0) return ph < 0.10 && own > ph / 0.10;
  return false;
}

const dOrder = [], dY = [], dKind = [], dIdx = [], dObj = [];
let dN = 0;
function pushDraw(y, kind, idx, obj) {
  dY[dN] = y; dKind[dN] = kind; dIdx[dN] = idx; dObj[dN] = obj;
  dOrder.push(dN); dN++;
}
let flakes = [], flakeW = 0, flakeH = 0, clockT = 0, subTick = 0, repaintBudget = 0;
let drops = [], dropW = 0, dropH = 0, miniIceVer = -1, miniIceT = -9;
let wxCast = 0, wxFog = 0, firstWx = true;
const FOGC = 32;
let fogCv = null, fogCx = null, fogImg = null, fogBias = null, fogBW = 0, fogBH = 0, fogDX = 0, fogDY = 0;
function fogHash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function fogNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = fogHash(xi, yi), b = fogHash(xi + 1, yi), c = fogHash(xi, yi + 1), d = fogHash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function buildFogBias() {
  fogBW = Math.ceil(W / 2); fogBH = Math.ceil(H / 2); fogBias = new Float32Array(fogBW * fogBH);
  let lo = 9, hi = -9; for (let t = 0; t < W * H; t++) { const e = sim.elev[t]; if (e < lo) lo = e; if (e > hi) hi = e; }
  for (let by = 0; by < fogBH; by++) for (let bx = 0; bx < fogBW; bx++) {
    let e = 0, wet = 0, n = 0;
    for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 3; dx++) {
      const tx = bx * 2 + dx, ty = by * 2 + dy; if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
      const t = ty * W + tx; e += sim.elev[t]; if (sim.terrain[t] === ECO.WATER) wet++; n++;
    }
    const low = 1 - (e / n - lo) / Math.max(0.01, hi - lo);
    fogBias[by * fogBW + bx] = Math.min(1, 0.15 + low * low * 0.9 + (wet / n) * 0.55);
  }
}
function drawFog(g, sx, sy, vw, vh, dt) {
  if (!fogBias || fogBW !== Math.ceil(W / 2)) buildFogBias();
  const cw = Math.ceil(vw / FOGC) + 2, ch = Math.ceil(vh / FOGC) + 2;
  if (!fogCv || fogCv.width !== cw || fogCv.height !== ch) {
    fogCv = document.createElement('canvas'); fogCv.width = cw; fogCv.height = ch;
    fogCx = fogCv.getContext('2d'); fogImg = fogCx.createImageData(cw, ch);
  }
  const wa = sim.windAng !== undefined ? sim.windAng : 0.6;
  if (running) { fogDX += Math.cos(wa) * dt * speed * 0.004; fogDY += Math.sin(wa) * dt * speed * 0.004; }
  const gx0 = Math.floor(sx / FOGC) - 1, gy0 = Math.floor(sy / FOGC) - 1;
  const L = sim.light(), dayF = Math.max(0, Math.min(1, (L - 0.2) / 0.6));
  const cr = 128 + dayF * 104, cg = 138 + dayF * 98, cb = 156 + dayF * 84;
  const d = fogImg.data, F = wxFog;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const gx = gx0 + i, gy = gy0 + j;
    const bx = Math.max(0, Math.min(fogBW - 1, gx)), by = Math.max(0, Math.min(fogBH - 1, gy));
    const nz = fogNoise(gx * 0.11 + fogDX, gy * 0.11 + fogDY) * 0.65 + fogNoise(gx * 0.31 - fogDY * 1.7, gy * 0.31 + fogDX * 1.7) * 0.35;
    let a = (fogBias[by * fogBW + bx] * (0.6 + F * 0.7) + (nz - 0.5) * 1.1) * (0.35 + F * 0.95) - 0.06;
    a = Math.max(0, Math.min(0.9, a * 1.5));
    const o = (j * cw + i) * 4; d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = a * 255;
  }
  fogCx.putImageData(fogImg, 0, 0);
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  g.drawImage(fogCv, (gx0 * FOGC - sx), (gy0 * FOGC - sy), cw * FOGC, ch * FOGC);
  g.imageSmoothingEnabled = sm;
}

function render(dt) {
  const g = wctx, vw = viewW(), vh = viewH();
  const season = sim.season();
  updateSeasonBlend();
  sunForFrame();
  const mark = season * 100 + seasonStep;
  if (sim.terrainVersion !== seenTerrain) {
    seenTerrain = sim.terrainVersion;
    buildWorld(false);
    chunks.clear(); dirtyChunks.clear(); paintMiniBase(season);
  }
  if (mark !== paintedSeason) {
    paintedSeason = mark; chunks.clear(); dirtyChunks.clear(); paintMiniBase(season);
  }
  if (sim.iceVer !== miniIceVer && clockT - miniIceT > 1) { miniIceVer = sim.iceVer; miniIceT = clockT; paintMiniBase(season); }
  clockT += dt;
  repaintBudget = 2;
  markGrassChanges();

  const sx = Math.round(camX), sy = Math.round(camY);
  g.fillStyle = '#17200f'; g.fillRect(0, 0, vw, vh);

  const c0x = Math.max(0, (sx / CPX) | 0), c1x = Math.min(chunkW - 1, ((sx + vw) / CPX) | 0);
  const c0y = Math.max(0, (sy / CPX) | 0), c1y = Math.min(chunkH - 1, ((sy + vh) / CPX) | 0);
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const rec = paintChunk(chunkIndex(cx, cy), season);
    g.drawImage(rec.cv, cx * CPX - sx, cy * CPX - sy);
  }

  const x0 = sx / TILE - 4, x1 = (sx + vw) / TILE + 4;
  const y0 = sy / TILE - 6, y1 = (sy + vh) / TILE + 6;

  g.fillStyle = 'rgba(214,240,255,.22)';
  for (let ty = Math.max(0, y0 | 0); ty <= Math.min(H - 1, y1 | 0); ty++)
    for (let tx = Math.max(0, x0 | 0); tx <= Math.min(W - 1, x1 | 0); tx++) {
      if (sim.terrain[ty * W + tx] !== ECO.WATER) continue;
      const pz = (tx * 7 + ty * 13) % 10;
      const wk = sim.wkind ? sim.wkind[ty * W + tx] : 0;
      if (wk >= 1) {
        const ti2 = ty * W + tx;
        let fx = sim.wdirX ? sim.wdirX[ti2] : 0, fy = sim.wdirY ? sim.wdirY[ti2] : 1;
        if (!fx && !fy) fy = 1;
        const n = wk, sp2 = 0.55 + wk * 0.5;
        const ox = tx * TILE - sx, oy = ty * TILE - sy;
        for (let k = 0; k < n; k++) {
          const ph2 = pz * 0.7 + k * 2.4;
          const t2 = ((clockT * sp2 + ph2) % 1 + 1) % 1;
          const across = ((ph2 * 3.7) % 1) - 0.5;
          const cx3 = TILE * 0.5 + (-fy * across - fx * (0.5 - t2)) * TILE;
          const cy3 = TILE * 0.5 + (fx * across - fy * (0.5 - t2)) * TILE;
          const a = Math.sin(t2 * 3.14159) * (0.22 + wk * 0.14);
          if (a <= 0.02) continue;
          g.fillStyle = 'rgba(252,254,255,' + a.toFixed(2) + ')';
          const ln = 1 + Math.round(wk * 0.8);
          g.fillRect(ox + Math.round(cx3 - Math.abs(fx) * ln * 0.5),
                     oy + Math.round(cy3), ln + Math.round(Math.abs(fx) * ln), 1);
        }
      } else if (Math.sin(clockT * 1.1 + pz) > 0.55)
        g.fillRect(tx * TILE + 3 - sx + ((pz * 3) % 9), ty * TILE + 6 - sy + (pz % 6), 3, 1);
    }

  const BPX = Math.max(1, Math.round(TILE / 8));
  if (sim.fpX && sim.snowNow > 0.02 && TILE >= 5) {
    const life = sim.cfg.ticksPerDay * 2.5, now = sim.trackClock !== undefined ? sim.trackClock : sim.tick;
    for (let k = 0; k < sim.FPN; k++) {
      const s2 = sim.fpSp[k];
      if (s2 < 0) continue;
      const age = now - sim.fpT[k];
      if (age > life || age < 0) continue;
      const px = sim.fpX[k], py = sim.fpY[k];
      if (px < x0 - 1 || px > x1 + 1 || py < y0 - 1 || py > y1 + 1) continue;
      if (sim.terrain[(py | 0) * W + (px | 0)] === ECO.WATER) continue;
      const key = SP[s2].key, h = sim.fpH[k];
      const nx2 = -Math.sin(h), ny2 = Math.cos(h);
      const big = key === 'moose' || key === 'bear' ? 2 : 1;
      const gap = (key === 'moose' ? 0.32 : key === 'deer' || key === 'wolf' || key === 'bear' ? 0.24 : 0.17);
      g.fillStyle = 'rgba(96,118,150,' + (0.55 * (1 - age / life)).toFixed(3) + ')';
      for (let side = -1; side <= 1; side += 2) {
        const qx = Math.round((px + nx2 * gap * side) * TILE / BPX) * BPX - sx;
        const qy = Math.round((py + ny2 * gap * side) * TILE / BPX) * BPX - sy;
        if (key === 'rabbit') g.fillRect(qx, qy, BPX, BPX * 2);
        else if (key === 'deer' || key === 'moose') g.fillRect(qx, qy, BPX * big, BPX * (big + 1));
        else g.fillRect(qx, qy, BPX * big, BPX * big);
      }
    }
  }
  if (sim.kE && zoom >= 3) for (let k = 0; k < sim.KMAX; k++) {
    if (sim.kE[k] <= 0.5) continue;
    const cx = sim.kX[k], cy = sim.kY[k];
    if (cx < x0 - 1 || cx > x1 + 1 || cy < y0 - 1 || cy > y1 + 1) continue;
    const qx = Math.round(cx * TILE - sx), qy = Math.round(cy * TILE - sy);
    const snowy = sim.snowNow > 0.06;
    g.fillStyle = snowy ? 'rgba(170,186,200,.55)' : 'rgba(92,70,44,.6)';
    g.fillRect(qx - 2, qy - 1, 4, 2);
    g.fillStyle = snowy ? 'rgba(250,252,255,.7)' : 'rgba(128,100,64,.6)';
    g.fillRect(qx - 1, qy - 2, 2, 1); g.fillRect(qx + 2, qy, 1, 1);
  }
  for (let b = 0; b < sim.BMAX; b++) {
    const amt = sim.bAmt[b];
    if (amt <= 0) continue;
    const bx = sim.bX[b], by = sim.bY[b];
    if (bx < x0 - 2 || bx > x1 + 2 || by < y0 - 2 || by > y1 + 2) continue;
    if (sim.terrain[(by | 0) * W + (bx | 0)] === ECO.WATER) continue;
    const age = sim.bAge[b], fade = Math.max(0, 1 - age / 2600);
    const size = (sim.bSize ? sim.bSize[b] : 1) * TILE * 0.22;
    const spread = Math.min(1, 0.34 + age / 150);
    const rx = Math.max(1.1, size * spread), ry = Math.max(0.8, rx * 0.62);
    const fresh = age < 150;
    const cx2 = Math.round(bx * TILE / BPX) * BPX - sx;
    const cy2 = Math.round(by * TILE / BPX) * BPX - sy;
    const dark = (fresh ? 'rgba(158,22,24,' : 'rgba(96,27,24,') + (fade * 0.85).toFixed(3) + ')';
    const lite = 'rgba(196,48,40,' + (fade * 0.6).toFixed(3) + ')';
    const nx = Math.ceil(rx / BPX), ny = Math.ceil(ry / BPX);
    for (let iy = -ny; iy <= ny; iy++) for (let ix = -nx; ix <= nx; ix++) {
      const ox = ix * BPX, oy = iy * BPX;
      const q = (ox * ox) / (rx * rx) + (oy * oy) / (ry * ry);
      if (q > 1) continue;
      if (q > 0.52 && (((ix * 7 + iy * 13 + b * 5) & 3) === 0)) continue;
      g.fillStyle = (fresh && q < 0.3) ? lite : dark;
      g.fillRect(cx2 + ox, cy2 + oy, BPX, BPX);
    }
    const n = Math.min(14, Math.round(size * 1.3));
    g.fillStyle = dark;
    for (let k = 0; k < n; k++) {
      const h2 = (b * 37 + k * 101) % 97, ang = h2 * 0.618;
      const rr = rx * (1.15 + (h2 % 5) * 0.36);
      g.fillRect(cx2 + Math.round(Math.cos(ang) * rr / BPX) * BPX,
                 cy2 + Math.round(Math.sin(ang) * rr * 0.6 / BPX) * BPX, BPX, BPX);
    }
  }

  const nestSeen = new Set();
  for (let i = 0; i <= sim.hiIndex; i++) {
    if (!sim.aAlive[i] || hidden[sim.aSp[i]]) continue;
    const sp3 = SP[sim.aSp[i]];
    if (!sp3.flies || !sp3.terr) continue;
    const nx2 = sim.aHomeX[i], ny2 = sim.aHomeY[i];
    if (nx2 < 0) continue;
    if (nx2 < x0 - 2 || nx2 > x1 + 2 || ny2 < y0 - 2 || ny2 > y1 + 2) continue;
    const key3 = ((nx2 | 0) << 12) | (ny2 | 0);
    if (nestSeen.has(key3)) continue;
    nestSeen.add(key3);
    const big = sp3.key === 'eagle' ? 1 : 0;
    const img3 = NEST[big][(nx2 | 0) & 1];
    g.drawImage(img3, Math.round(nx2 * TILE - sx) - (img3.width >> 1),
                Math.round(ny2 * TILE - sy) - img3.height - (big ? 22 : 15));
  }

  const farView = zoom <= 1;
  dOrder.length = 0; dN = 0;
  const r0 = Math.max(0, (y0 | 0)), r1 = Math.min(tallByRow.length - 1, (y1 | 0) + 2);
  for (let r = r0; r <= r1; r++) {
    const list = tallByRow[r];
    for (let k = 0; k < list.length; k++) {
      const d = list[k];
      if (d[2] < x0 * TILE - 40 || d[2] > x1 * TILE + 40) continue;
      pushDraw(d[3], 0, 0, d);
    }
  }
  for (let c = 0; c < sim.CMAX; c++) {
    if (!sim.cAlive[c]) continue;
    if (sim.cX[c] < x0 || sim.cX[c] > x1 || sim.cY[c] < y0 || sim.cY[c] > y1) continue;
    pushDraw(sim.cY[c] * TILE - 1e7, 2, c, null);
  }
  if (sim.dsX) for (let k = 0; k < sim.dsN; k++) {
    if (sim.dsX[k] < x0 - 2 || sim.dsX[k] > x1 + 2 || sim.dsY[k] < y0 - 1 || sim.dsY[k] > y1 + 2) continue;
    pushDraw(sim.dsY[k] * TILE - 1e7 + 1, 8, k, null);
  }
  if (sim.aDenX) for (let i = 0; i <= sim.hiIndex; i++) {
    if (!sim.aAlive[i] || sim.aDenX[i] < 0) continue;
    if (onSite(sim.aDenX[i], sim.aDenY[i])) continue;
    if (sim.aDenX[i] < x0 || sim.aDenX[i] > x1 || sim.aDenY[i] < y0 || sim.aDenY[i] > y1) continue;
    pushDraw(sim.aDenY[i] * TILE - 1e7 + 1, 7, i, null);
  }
  for (let b = 0; b < sim.bushX.length; b++) {
    if (sim.bushX[b] < x0 || sim.bushX[b] > x1 || sim.bushY[b] < y0 || sim.bushY[b] > y1) continue;
    pushDraw(sim.bushY[b] * TILE, 3, b, null);
  }
  for (let b = 0; b < sim.trN; b++) {
    if (sim.trX[b] < x0 - 1 || sim.trX[b] > x1 + 1 || sim.trY[b] < y0 - 1 || sim.trY[b] > y1 + 2) continue;
    pushDraw(sim.trY[b] * TILE, 4, b, null);
  }
  if (sim.nestSp) for (let n = 0; n < sim.nestN; n++) {
    if (sim.nestSp[n] < 0 || sim.nestX[n] < x0 - 2 || sim.nestX[n] > x1 + 2 || sim.nestY[n] < y0 - 2 || sim.nestY[n] > y1 + 3) continue;
    const nt = sim.nestTree[n];
    if (!sim.nestCliff[n] && nt >= 0 && (sim.trDown[nt] || sim.trFall[nt] > 0)) continue;
    pushDraw(sim.nestY[n] * TILE + 0.5, 6, n, null);
  }
  for (let d = 0; d < sim.damN; d++) {
    if (sim.damX[d] < x0 - 2 || sim.damX[d] > x1 + 2 || sim.damY[d] < y0 - 2 || sim.damY[d] > y1 + 2) continue;
    pushDraw(sim.damY[d] * TILE + 2, 5, d, null);
  }
  const hi = sim.hiIndex;
  for (let i = 0; i <= hi; i++) {
    if (!sim.aAlive[i] && sim.aDying[i] <= 0) continue;
    if (sim.aSp[i] < 0 || hidden[sim.aSp[i]] || (sim.aAway && sim.aAway[i] > 0)) continue;
    if (sim.inDen && sim.aAlive[i] && sim.inDen(i) && sim.aState[i] === ECO.REST && sim.aAge[i] < sim.cfg.ticksPerDay * 8) continue;
    if (sim.denned && sim.aAlive[i] && SP[sim.aSp[i]].winterSleep && sim.aState[i] === ECO.REST &&
        (sim.denned(i) || (sim.aMother[i] >= 0 && sim.aAlive[sim.aMother[i]] && sim.denned(sim.aMother[i]) &&
         Math.abs(sim.aX[i] - sim.aDenX[sim.aMother[i]]) + Math.abs(sim.aY[i] - sim.aDenY[sim.aMother[i]]) < 2))) continue;
    if (sim.aNest && sim.aNest[i] >= 0 && sim.isYoung(i) && sim.aAlive[i] &&
        (sim.aEggT[i] > 0 || (sim.aState[i] === ECO.REST && Math.abs(sim.aX[i] - sim.nestX[sim.aNest[i]]) < 0.6))) continue;
    if (sim.aX[i] < x0 || sim.aX[i] > x1 || sim.aY[i] < y0 || sim.aY[i] > y1) continue;
    const iy = sim.aPY[i] + (sim.aY[i] - sim.aPY[i]) * subTick;
    pushDraw(iy * TILE + (sim.aTreed && sim.aTreed[i] > 0 ? 1e6 : 0), 1, i, null);
  }
  if (SPK_RABBIT >= 0 && !hidden[SPK_RABBIT]) {
    crowdSync();
    crowdMove(x0, x1, y0, y1, dt);
    for (let k = 0; k < CR.n; k++) {
      if (CR.x[k] < x0 || CR.x[k] > x1 || CR.y[k] < y0 || CR.y[k] > y1) continue;
      pushDraw(CR.y[k] * TILE, 9, k, null);
    }
  }
  dOrder.sort(function (p, q) { return dY[p] - dY[q]; });
  pickBar = null;

  for (let k = 0; k < dOrder.length; k++) {
    const e = dOrder[k], kind = dKind[e];
    if (kind === 0) {
      const d = dObj[e], img = d[0][season][d[1]];
      if (img.width <= 1) continue;
      const bx = Math.round(d[2] - sx), by = Math.round(d[3] - sy);
      if (d[4]) {
        g.fillStyle = 'rgba(14,20,10,.2)';
        g.beginPath(); g.ellipse(bx, by - 2, img.width * 0.26, img.width * 0.09, 0, 0, 6.2832); g.fill();
      }
      const nextImg = seasonMix > 0 ? d[0][seasonB][d[1]] : null;
      const swy = farView ? 0 : d[5];
      if (swy) {
        const a = Math.sin(clockT * 0.85 + d[2] * 0.07 + d[3] * 0.045) * 0.013 * swy
                + Math.sin(clockT * 2.3 + d[2] * 0.21) * 0.004 * swy;
        g.save();
        g.translate(bx, by);
        g.transform(1, 0, a, 1, 0, 0);
        g.drawImage(img, -Math.round(img.width / 2), -img.height);
        if (nextImg && nextImg.width > 1) {
          g.globalAlpha = seasonMix;
          g.drawImage(nextImg, -Math.round(nextImg.width / 2), -nextImg.height);
          g.globalAlpha = 1;
        }
        g.restore();
      } else {
        g.drawImage(img, bx - Math.round(img.width / 2), by - img.height);
        if (nextImg && nextImg.width > 1) {
          g.globalAlpha = seasonMix;
          g.drawImage(nextImg, bx - Math.round(nextImg.width / 2), by - nextImg.height);
          g.globalAlpha = 1;
        }
      }
      continue;
    }
    if (kind === 2) {
      const c = dIdx[e];
      const frac = sim.cE[c] / Math.max(1, sim.cE0[c]);
      const big = sim.cE0[c] > 120 ? 1 : 0;
      const cxp = Math.round(sim.cX[c] * TILE - sx), cyp = Math.round(sim.cY[c] * TILE - sy);
      const ctile = (sim.cY[c] | 0) * W + (sim.cX[c] | 0);
      const sunk = sim.terrain[ctile] === ECO.WATER && sim.shoreDist[ctile] >= 2;
      if (sunk) g.save();
      if (c === pickedC) { g.strokeStyle = 'rgba(255,214,102,.85)'; g.lineWidth = 1; g.strokeRect(cxp - 10, cyp - 12, 20, 15); }
      if (frac > 0.56) {
        const key = SP[sim.cSp[c]].key;
        const spc = SP[sim.cSp[c]];
        const img0 = spc.aquatic || key === 'grasshopper' ? bellyUp(sheetOf(key, 0)[3][0]) : deadFrame(sheetOf(key, 0)[0][0]);
        const ds0 = SP[sim.cSp[c]].drawScale || 1;
        const swell = frac > 0.78 ? 1 : 1.18;
        const cs0 = sim.cSize ? sim.cSize[c] : 1;
        const w0 = Math.max(3, Math.round(img0.width * ds0 * cs0));
        const h0 = Math.max(3, Math.round(img0.height * ds0 * swell * cs0));
        g.save();
        g.translate(cxp, cyp);
        g.drawImage(img0, -Math.round(w0 / 2), -h0 + 3, w0, h0);
        g.restore();
        if (frac <= 0.78) {
          g.fillStyle = 'rgba(122,26,22,.5)';
          g.fillRect(cxp - 3, cyp - 1, 7, 2);
        }
      } else {
        const key2 = SP[sim.cSp[c]].key;
        const stage = frac > 0.36 ? 0 : frac > 0.2 ? 1 : frac > 0.09 ? 2 : 3;
        const bi = bonesOf(key2, stage);
        const cs1 = Math.min(1, sim.cSize ? sim.cSize[c] : 1);
        const bw = Math.max(2, Math.round(bi.width * cs1)), bh = Math.max(2, Math.round(bi.height * cs1));
        g.drawImage(bi, cxp - (bw >> 1), cyp - bh + 3, bw, bh);
        if (frac < 0.14) {
          const cover = Math.min(1, (0.14 - frac) / 0.12);
          const hs = (c * 2654435761) >>> 0;
          const n = Math.round(2 + cover * 16);
          const snowy = sim.snowNow > 0.06;
          for (let k = 0; k < n; k++) {
            const r = ((hs >>> (k % 24)) ^ (k * 40503)) >>> 0;
            const ox = (r % Math.max(1, bw)) - (bw >> 1), oy = -((r >> 5) % Math.max(1, bh)) + 2;
            if (snowy) {
              g.fillStyle = k & 1 ? 'rgba(238,244,250,.95)' : 'rgba(214,226,236,.9)';
              g.fillRect(cxp + ox - 1, cyp + oy, 3 + (r & 1), 2);
            } else {
              g.fillStyle = k % 3 === 0 ? 'rgba(92,128,58,.95)' : k % 3 === 1 ? 'rgba(70,104,46,.95)' : 'rgba(126,156,72,.9)';
              if (k % 4 === 3) g.fillRect(cxp + ox, cyp + oy - 2, 1, 3);
              else g.fillRect(cxp + ox, cyp + oy, 2, 1 + (r & 1));
            }
          }
        }
      }
      if (!sunk && !farView && frac > 0.2 && sim.airTemp) {
        const tC = sim.airTemp();
        if (tC > 6) {
          const nF = Math.round(Math.min(12, (tC - 6) * 0.6 * (frac > 0.78 ? 0.5 : 1.2)));
          g.fillStyle = 'rgba(22,26,20,.85)';
          for (let k = 0; k < nF; k++) {
            const a = clockT * (3 + (k % 3)) + k * 2.4 + c;
            const rr = 3 + (k % 4) * 1.6;
            g.fillRect(Math.round(cxp + Math.cos(a) * rr), Math.round(cyp - 5 + Math.sin(a * 1.3) * rr * 0.5), 1, 1);
          }
        }
      }
      if (!sunk && sim.cCover && sim.cCover[c] > 0.05) {
        const cv = sim.cCover[c], snowy = sim.snowNow > 0.06, hs = (c * 2654435761) >>> 0;
        const rw = 9 + (hs % 4), n = Math.round(cv * 40);
        for (let k = 0; k < n; k++) {
          const r = ((hs >>> (k % 23)) ^ (k * 2246822519)) >>> 0;
          const ox = (r % (rw * 2)) - rw, oy = -((r >> 6) % 7);
          g.fillStyle = snowy ? (k & 1 ? '#eef3f8' : '#d6e0ea') : (k % 3 === 0 ? '#6b5236' : k % 3 === 1 ? '#8a6f45' : '#5c6e34');
          g.fillRect(cxp + ox, cyp + oy, 2, 2);
        }
      }
      if (sunk) {
        g.restore();
        g.fillStyle = 'rgba(38,84,120,.55)';
        g.fillRect(cxp - 8, cyp - 8, 16, 10);
      }
      continue;
    }
    if (kind === 6) { drawNest(g, dIdx[e], sx, sy); continue; }
    if (kind === 7) { drawDen(g, dIdx[e], sx, sy); continue; }
    if (kind === 8) { drawSite(g, dIdx[e], sx, sy); continue; }
    if (kind === 5) {
      const d = dIdx[e], prog = sim.damProg[d], done = sim.damDone[d];
      let dxp = sim.damX[d] * TILE - sx, dyp = sim.damY[d] * TILE - sy;
      const dti = (sim.damY[d] | 0) * W + (sim.damX[d] | 0);
      let ax = sim.damAx ? sim.damAx[d] : 1, ay = sim.damAy ? sim.damAy[d] : 0;
      if (!ax && !ay) ax = 1;
      const fx2 = ay, fy2 = -ax;
      const reach = function (sg) {
        const hw0 = sim.damHalf ? sim.damHalf[d] : 1.2;
        let k = 0.5;
        for (; k < hw0 + 2.5; k += 0.5) {
          const qx3 = (sim.damX[d] + ax * k * sg) | 0, qy3 = (sim.damY[d] + ay * k * sg) | 0;
          if (qx3 < 0 || qy3 < 0 || qx3 >= W || qy3 >= sim.H) break;
          if (sim.terrain[qy3 * W + qx3] !== 0) return k + 0.35;
        }
        return Math.min(k, hw0);
      };
      const endA = reach(1), endB = reach(-1);
      const grow = done ? 1 : 0.25 + prog * 0.75;
      const span = TILE * (endA + endB) / 2;
      const midOff = TILE * (endA - endB) / 2;
      const rot = sim.damRot ? sim.damRot[d] : 0, broke = sim.damBreached ? sim.damBreached[d] : 0;
      let gapLo = done ? 0 : span * (1 - grow), gapOn = !done && grow < 0.98;
      if (broke) { gapOn = true; gapLo = Math.max(gapLo, span * (0.18 + rot * 0.45)); }
      dxp = Math.round(dxp + ax * midOff); dyp = Math.round(dyp + ay * midOff);
      const inGap = function (t) { return gapOn && Math.abs(t) < gapLo; };
      let sd = d * 9176 + 1543;
      const rr = function () { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >>> 9) / 4194304; };
      const blk = function (px5, py5, w5, h5, col) {
        g.fillStyle = col; g.fillRect(Math.round(px5), Math.round(py5), w5, h5);
      };
      const PXg = Math.max(1, Math.round(TILE / 8));
      const thick = TILE * (done ? 0.95 : 0.55 + prog * 0.4) * (1 - 0.35 * rot);
      const crown = TILE * (done ? 0.26 : 0.1 + prog * 0.16) * (1 - 0.65 * rot);
      const snapX = function (v) { return Math.round((v + sx) / PXg) * PXg - sx; };
      const snapY = function (v) { return Math.round((v + sy) / PXg) * PXg - sy; };
      const half = thick / 2;
      for (let t = -span; t <= span; t += PXg) {
        if (inGap(t)) continue;
        for (let q = 0; q < 2; q++) {
          const s0 = half + PXg * (0.5 + q);
          blk(snapX(dxp + ax * t + fx2 * s0), snapY(dyp + ay * t + fy2 * s0), PXg, PXg,
              q ? 'rgba(10,24,30,.18)' : 'rgba(10,24,30,.32)');
        }
      }
      const ns = Math.max(2, Math.round(thick / PXg));
      for (let k = 0; k <= ns; k++) {
        const s0 = -half + k * PXg;
        const u = s0 / half;
        const lift = crown * Math.max(0, 1 - u * u);
        for (let t = -span; t <= span; t += PXg) {
          if (inGap(t)) continue;
          const hsh = ((Math.round(t / PXg) * 73856093) ^ (k * 19349663) ^ (d * 83492791)) >>> 0;
          const jag = (hsh % 97) / 97;
          if (Math.abs(u) > 0.8 && jag < 0.35) continue;
          if (Math.abs(t) > span - PXg * 1.5 && jag < 0.5) continue;
          if (jag < rot * 0.42) continue;
          let col;
          if (u < -0.55) col = jag < 0.5 ? '#2f2619' : '#3a2e1f';
          else if (u > 0.55) col = jag < 0.5 ? '#2a2117' : '#33281b';
          else col = jag < 0.3 ? '#57452d' : jag < 0.7 ? '#4b3b27' : '#625035';
          if (rot > 0) col = mixHex(col, jag < 0.5 ? '#5d5a4c' : '#4f6236', Math.min(0.75, rot * 0.9));
          blk(snapX(dxp + ax * t + fx2 * s0), snapY(dyp + ay * t + fy2 * s0 - lift), PXg, PXg, col);
        }
      }
      const area = (span * 2) * thick / (PXg * PXg);
      const nst = Math.round(area * (0.05 + prog * 0.07));
      for (let k = 0; k < nst; k++) {
        let t3 = (rr() * 2 - 1) * (span - PXg);
        if (inGap(t3)) t3 = (t3 < 0 ? -1 : 1) * (gapLo + rr() * (span - gapLo));
        const s3 = (rr() * 2 - 1) * half * 0.85;
        const u3 = s3 / half;
        const across = rr() < 0.25;
        const lean = across ? 1.2 + (rr() - 0.5) * 0.8 : (rr() - 0.5) * 0.7;
        const ca = Math.cos(lean), sa = Math.sin(lean);
        const ux2 = ax * ca + fx2 * sa, uy2 = ay * ca + fy2 * sa;
        const ln = TILE * (0.16 + rr() * 0.3);
        const tone = rr();
        let col = tone > 0.72 ? '#ddd0ad' : tone > 0.45 ? '#b9a682' : tone > 0.2 ? '#8e8068' : '#5c4a33';
        if (rot > 0) { if (rr() < rot * 0.6) continue; col = mixHex(col, '#7b766a', Math.min(0.8, rot)); }
        const steps = Math.max(2, Math.round(ln / PXg));
        for (let q = 0; q < steps; q++) {
          const tt = (q / (steps - 1) - 0.5) * ln;
          const sq = s3 + (ux2 * fx2 + uy2 * fy2) * tt;
          const uq = Math.max(-1, Math.min(1, sq / half));
          const lift = crown * Math.max(0, 1 - uq * uq) + PXg * 0.5;
          blk(snapX(dxp + ax * t3 + fx2 * s3 + ux2 * tt),
              snapY(dyp + ay * t3 + fy2 * s3 + uy2 * tt - lift), PXg, PXg, col);
        }
        if (u3 > 0.4 && tone > 0.6)
          blk(snapX(dxp + ax * t3 + fx2 * s3), snapY(dyp + ay * t3 + fy2 * s3 - crown - PXg), PXg, PXg, '#efe6cc');
      }
      if (done) for (let k = 0; k < Math.max(4, Math.round(span / TILE * (4 + rot * 14))); k++) {
        const t3 = (rr() * 2 - 1) * span * 0.85;
        const s3 = (rr() - 0.5) * half;
        blk(snapX(dxp + ax * t3 + fx2 * s3), snapY(dyp + ay * t3 + fy2 * s3 - crown - PXg), PXg, PXg * 2, '#4b7f2a');
      }
      if (done && broke) {
        for (let k = 0; k < 6; k++) {
          const t3 = Math.round(((rr() * 2 - 1) * gapLo * 0.8) / PXg) * PXg;
          const ph4 = ((clockT * 1.6 + k * 0.29) % 1);
          const s4 = -half + ph4 * (thick + TILE * 0.8);
          blk(snapX(dxp + ax * t3 + fx2 * s4), snapY(dyp + ay * t3 + fy2 * s4), PXg, PXg,
              'rgba(236,247,255,' + (0.75 - ph4 * 0.55).toFixed(2) + ')');
        }
      }
      if (done && !broke) {
        for (let t = -span; t <= span; t += PXg)
          blk(snapX(dxp + ax * t - fx2 * (half + PXg)), snapY(dyp + ay * t - fy2 * (half + PXg)), PXg, PXg,
              'rgba(170,210,228,.35)');
        for (let k = 0; k < 4; k++) {
          const t3 = Math.round((((k * 37 + d * 11) % 100) / 100 * 2 - 1) * span * 0.7 / PXg) * PXg;
          const ph4 = ((clockT * 1.2 + k * 0.37) % 1);
          const s4 = half + PXg + ph4 * TILE * 0.6;
          blk(snapX(dxp + ax * t3 + fx2 * s4), snapY(dyp + ay * t3 + fy2 * s4), PXg, PXg,
              'rgba(240,250,255,' + (0.7 - ph4 * 0.6).toFixed(2) + ')');
        }
      }
      continue;
    }
    if (kind === 4) {
      const b = dIdx[e];
      const txp = Math.round(sim.trX[b] * TILE - sx), typ = Math.round(sim.trY[b] * TILE - sy);
      const cut = sim.trCut[b], falling = sim.trFall[b], downed = sim.trDown[b];
      if (downed) {
        const img = LOG[season][b & 1];
        g.drawImage(img, txp - (img.width >> 1), typ - img.height + 3);
        g.fillStyle = 'rgba(214,196,150,.85)';
        g.fillRect(txp - 2, typ - 4, 4, 4);
        continue;
      }
      const img = (sim.trKind[b] ? CONIFER : TREE)[season][b & 1];
      g.save();
      g.translate(txp, typ);
      if (falling > 0) {
        const t2 = 1 - falling / FALL_TICKS;
        const ang = t2 < 0.22 ? Math.sin(t2 * 52) * 0.05
                  : 0.06 + (t2 - 0.22) * (t2 - 0.22) * 2.5;
        g.rotate(Math.min(1.5, ang) * ((b & 1) ? -1 : 1));
      }
      const gr = sim.trGrow ? sim.trGrow[b] : 1;
      if (gr < 1) {
        const hw = Math.max(3, Math.round(img.width * (0.35 + 0.65 * gr))), hh = Math.max(4, Math.round(img.height * (0.22 + 0.78 * gr)));
        g.drawImage(img, -(hw >> 1), -hh + 3, hw, hh);
      } else g.drawImage(img, -(img.width >> 1), -img.height + 3);
      if (cut > 0.02 && falling <= 0) {
        const wdt = Math.max(2, Math.round(1.5 + cut * 6));
        const hgt = 4;
        g.fillStyle = '#efe0bc';
        g.fillRect(-4, -8, wdt, hgt);
        g.fillStyle = '#8a6a3c';
        g.fillRect(-4, -8, wdt, 1);
        g.fillStyle = 'rgba(58,38,20,.92)';
        g.fillRect(-4, -8 + hgt - 1, wdt, 1);
        if (cut > 0.55) { g.fillStyle = '#3a2614'; g.fillRect(-4, -7, Math.max(1, wdt - 2), 2); }
        if (cut > 0.85) {
          g.fillStyle = 'rgba(0,0,0,.18)';
          g.fillRect(-4, -9, wdt + 1, 1);
        }
      }
      g.restore();
      if (cut > 0.02 && falling <= 0) {
        for (let k = 0; k < 4 + (cut * 9 | 0); k++) {
          const a2 = (k * 2.4 + b) % 6.283, rr = 3 + (k % 3) * 2;
          g.fillStyle = (k & 1) ? '#efe0bc' : '#d2bd90';
          g.fillRect(txp + Math.round(Math.cos(a2) * rr), typ + Math.round(Math.sin(a2) * rr * 0.5), 2, 1);
        }
      }
      continue;
    }
    if (kind === 9) {
      const k = dIdx[e], m = CR.mode[k];
      const pose = m === 0 ? 3 : m === 2 ? 1 : 0;
      const img = sheetOf('rabbit', crowdWinter(CR.own[k]) ? 4 : 0)[pose][(m === 1 || m === 3 ? CR.ph[k] | 0 : (CR.ph[k] + clockT * 0.4) | 0) % NFRAMES];
      const ds = SP[SPK_RABBIT].drawScale || 1;
      const w = Math.max(2, Math.round(img.width * ds)), h = Math.max(2, Math.round(img.height * ds));
      const px = Math.round(CR.x[k] * TILE - sx), py = Math.round(CR.y[k] * TILE - sy);
      if (CR.a[k] < 1) g.globalAlpha = CR.a[k];
      g.fillStyle = 'rgba(14,20,10,.22)';
      g.fillRect(px - (w >> 2), py + 2, w >> 1, 1);
      if (CR.flip[k]) { g.save(); g.translate(px, py); g.scale(-1, 1); g.drawImage(img, -(w >> 1), -h + 4, w, h); g.restore(); }
      else g.drawImage(img, px - (w >> 1), py - h + 4, w, h);
      g.globalAlpha = 1;
      continue;
    }
    if (kind === 3) {
      const b = dIdx[e], img = BUSH[season][Math.max(0, Math.min(6, sim.bushN[b]))];
      g.drawImage(img, Math.round(sim.bushX[b] * TILE - sx - img.width / 2),
                       Math.round(sim.bushY[b] * TILE - sy - img.height + 4));
      continue;
    }

    const i = dIdx[e], sp2 = sim.aSp[i], spec = SP[sp2];
    const ix = sim.aPX[i] + (sim.aX[i] - sim.aPX[i]) * subTick;
    const iy = sim.aPY[i] + (sim.aY[i] - sim.aPY[i]) * subTick;
    const x = ix * TILE - sx, y = iy * TILE - sy;
    const dying = !sim.aAlive[i];
    animPhase[i] += dt * (3.0 + sim.aSpeed[i] * 3.2);

    let pose = sim.aPose[i];
    if (!dying && sim.aState[i] === ECO.REST) pose = 3;
    const drinking = !dying && pose === 1 && sim.aState[i] === ECO.DRINK;
    if (drinking) pose = 4;
    else if (!dying && pose === 0 &&
             (sim.aState[i] === ECO.COURT || sim.aMark[i] === 3 || sim.aState[i] === ECO.WARY)) pose = 5;
    const tileIdx = Math.min(H - 1, Math.max(0, iy | 0)) * W + Math.min(W - 1, Math.max(0, ix | 0));
    const onIce = !!(sim.iceT && sim.iceT[tileIdx]);
    const underIce = onIce && (spec.aquatic || spec.waterSafe);
    const overWater = sim.terrain[tileIdx] === ECO.WATER && (!onIce || underIce);
    const rr = (spec.radius || 0.4) + 0.3;
    const wAt = onIce && !underIce ? function () { return false; } : waterAt;
    const deepWater = overWater && wAt(ix - rr, iy) && wAt(ix + rr, iy) &&
                      wAt(ix, iy - rr) && wAt(ix, iy + rr);
    const rowing = spec.flies && !dying && overWater && sim.aState[i] === ECO.CARRY && sim.aIntent[i] === 13;
    const airborne = spec.flies && !dying && !rowing && (!sim.landed(i) || overWater);
    if (spec.flies && !airborne && pose === 0) pose = sim.aSpeed[i] > spec.walk * 0.08 ? 7 : 3;
    if (airborne && pose === 3) pose = 0;
    let fly = 0, bank = 0, stoop = 0;
    if (airborne) {
      const st = sim.aState[i];
      let want = 13;
      if (st === ECO.HUNT) {
        const tgt = sim.aTarget[i];
        if (tgt >= 0 && sim.aAlive[tgt]) {
          const dx2 = sim.aX[tgt] - sim.aX[i], dy2 = sim.aY[tgt] - sim.aY[i];
          const dd = Math.sqrt(dx2 * dx2 + dy2 * dy2);
          want = Math.max(1.5, Math.min(15, dd * 1.5));
          if (sim.species[sim.aSp[tgt]].aquatic) want = Math.max(0.6, Math.min(12, dd * 0.9));
          if (sim.aPassT && sim.aPassT[i] > 0) want = 8;
        } else want = 9;
      } else if (st === ECO.CARRY) want = 8;
      else if (st === ECO.FLEE) want = 17;
      const prev = flyHt[i];
      flyHt[i] += (want - prev) * 0.085;
      const drop = prev - flyHt[i];
      stoop = Math.max(0, Math.min(1, drop * 2.2));
      fly = -(flyHt[i] + Math.sin(animPhase[i] * 0.5) * (1.2 + stoop * 0.4));
      const tk = sim.tick;
      if (tk !== headT[i]) {
        let turn = sim.aHead[i] - lastHead[i];
        while (turn > Math.PI) turn -= 6.2831853;
        while (turn < -Math.PI) turn += 6.2831853;
        const el = tk - headT[i];
        bankT[i] = el > 0 && el < 40 ? Math.max(-0.45, Math.min(0.45, turn / el * 6)) : 0;
        lastHead[i] = sim.aHead[i]; headT[i] = tk;
      }
      bankV[i] += (bankT[i] - bankV[i]) * Math.min(1, dt * 4);
      bank = bankV[i] * (sim.aFlip[i] ? -1 : 1);
      if (pose === 0 || pose === 2) pose = (drop > 0.04 || stoop > 0.25) ? 0 : 2;
    }
    if (airborne && overWater && sim.aStrikeT && sim.aStrikeT[i] > 0.15 && !farView) {
      const sk2 = sim.aStrikeT[i], age2 = 1 - sk2;
      g.save();
      g.strokeStyle = 'rgba(236,247,255,' + (0.7 * sk2).toFixed(2) + ')'; g.lineWidth = 1;
      g.beginPath(); g.ellipse(Math.round(x), Math.round(y), 3 + age2 * 9, 1.5 + age2 * 3.5, 0, 0, 6.2832); g.stroke();
      g.fillStyle = 'rgba(244,250,255,' + (0.85 * sk2).toFixed(2) + ')';
      for (let q = 0; q < 7; q++) {
        const a3 = q * 0.9 + i, r3 = 2 + age2 * 7;
        g.fillRect(Math.round(x + Math.cos(a3) * r3), Math.round(y - Math.abs(Math.sin(a3)) * (3 + age2 * 6)), 1, 1);
      }
      g.restore();
      fly = Math.max(fly, -4);
    }
    if (spec.flies && !airborne && !dying && sim.aNest && sim.aNest[i] >= 0) {
      const n = sim.aNest[i];
      if (sim.nestSp[n] >= 0 && Math.abs(sim.nestX[n] - sim.aX[i]) < 1.4 && Math.abs(sim.nestY[n] - sim.aY[i]) < 1.4) {
        fly = -nestLift(n) + 2; pose = 3;
        if (sim.aIntent[i] === 10) bank = Math.sin(clockT * 6 + i) > 0 ? 0.35 : 0.05;
        if (!flyHt[i]) flyHt[i] = 0;
      }
    }
    let tdx = 0, tdy = 0, limb = 0;
    if (spec.flies && !dying && sim.aWait && sim.aWait[i] >= 0 && sim.aState[i] === ECO.REST && sim.nearestTree(sim.aX[i], sim.aY[i], 1.2) >= 0)
      tdy = -26 - (sim.aId[i] % 5) * 2;
    if (sim.aTreed && sim.aTreed[i] > 0 && !dying) {
      const T = sim.aTreed[i];
      const up = Math.max(0, Math.min(1, T > 250 ? (300 - T) / 50 : T < 40 ? T / 40 : 1));
      const side = sim.aFlip[i] ? -1 : 1, base = -0.15 * TILE;
      const PERCH = 21;
      if (up >= 1) { pose = 3; tdx = side * 7; tdy = base - PERCH; limb = side; }
      else { pose = 2; tdx = side * 1.5; tdy = base - 3 - up * (PERCH - 3); bank = T < 40 ? 1.4 : -1.4; }
    }
    const variant = (sim.aSex[i] ? 1 : (sim.aPreg[i] > 0 ? 2 : 0)) |
                    (inWinterCoat(i, spec.key) ? 4 : 0);
    let ctone = sim.gCoat ? Math.max(-2, Math.min(2, Math.round((sim.gCoat[i] - 1) / 0.09))) : 0;
    if (sim.aGeno && sim.aGeno[i]) { if (sim.genoHas(i, 2)) ctone = 5; else if (sim.genoHas(i, 3)) ctone = -5; }
    let img = coatFrame(sheetOf(spec.key, variant)[pose][(animPhase[i] | 0) % NFRAMES], ctone);
    if (!spec.flies && !spec.aquatic && spec.key !== 'grasshopper' && sim.bodyAge) {
      const ob = sim.bodyAge(i);
      if (ob > 0.62) img = oldFrame(img, ob > 0.85 ? 2 : 1);
    }
    const mg = sim.aMange ? sim.aMange[i] : 0, tk = sim.aTicks ? sim.aTicks[i] : 0;
    if (mg > 0.15) img = sickFrame(img, 1, mg > 0.65 ? 3 : mg > 0.38 ? 2 : 1);
    else if (tk > 0.4 && (season === 3 || season === 0)) img = sickFrame(img, 2, tk > 0.8 ? 3 : tk > 0.6 ? 2 : 1);
    if (sim.aCond) {
      const cb = sim.aCond[i * 5], cs = sim.aCond[i * 5 + 3];
      if (cb > 0 || cs > 0) img = condFrame(img, cb > 0 ? 1 : 0, cs > 0 ? (cs >= 0.6 ? 2 : 1) : 0);
    }
    if (sim.aInj && !dying && spec.key !== 'grasshopper') {
      const sv = sim.aInj[i * sim.INJ + 4];
      if (sv >= 0.25 && sv < 0.6 && !spec.aquatic && !spec.flies && !(sim.aCond && sim.aCond[i * 5 + 3] > 0)) img = condFrame(img, 0, 1);
      const wc = woundCode(i);
      if (wc) img = woundFrame(img, wc, spec.aquatic || spec.key === 'eagle' || spec.key === 'raven' ? 'o' : 'q');
    }
    const grow = sim.sizeOf(i);
    const ds = spec.drawScale || 1;
    const w = Math.max(2, Math.round(img.width * grow * ds)), h = Math.max(2, Math.round(img.height * grow * ds));
    let barTop = 1e9;

    if (spec.aquatic) {
      const leap = (!dying && sim.aLeap) ? sim.aLeap[i] : 0;
      if (leap > 0) {
        const t3 = 1 - leap / 30;
        const lift = Math.round(Math.sin(t3 * Math.PI) * TILE * 1.6);
        const px4 = Math.round(x), py4 = Math.round(y);
        g.fillStyle = 'rgba(248,252,255,' + (0.5 * (1 - Math.abs(t3 - 0.5) * 2) + 0.2).toFixed(2) + ')';
        for (let k = 0; k < 6; k++) {
          const a4 = k * 1.21 + i;
          g.fillRect(px4 + Math.round(Math.cos(a4) * (2 + k * 2)),
                     py4 - Math.round(Math.abs(Math.sin(a4)) * (1 + k)), 2, 1);
        }
        g.save();
        g.translate(px4, py4 - lift);
        if (sim.aFlip[i]) g.scale(-1, 1);
        g.rotate((sim.aFlip[i] ? -1 : 1) * (-0.55 + t3 * 1.1));
        g.drawImage(img, -Math.round(w / 2), -h + 4, w, h);
        g.restore();
      } else {
        g.save();
        g.translate(Math.round(x), Math.round(y));
        const surf = !dying && sim.aSurf && sim.aSurf[i] > 0;
        g.globalAlpha = dying ? Math.max(0, sim.aDying[i] / 30) * 0.8 : underIce ? 0.2 : surf ? 0.97 : 0.62;
        if (sim.aFlip[i]) g.scale(-1, 1);
        g.drawImage(img, -Math.round(w / 2), -h + 4, w, h);
        g.restore();
        if (surf && !farView) {
          const ph = (clockT * 0.9 + i * 0.37) % 1;
          g.strokeStyle = 'rgba(230,244,255,' + (0.4 * (1 - ph)).toFixed(2) + ')'; g.lineWidth = 1;
          g.beginPath(); g.ellipse(Math.round(x), Math.round(y) - 2, 2 + ph * w * 0.7, 1 + ph * w * 0.25, 0, 0, 6.2832); g.stroke();
        }
        if (!dying && sim.aSpeed[i] > 1.4) {
          g.fillStyle = 'rgba(226,244,255,.3)';
          g.fillRect(Math.round(x) - 2, Math.round(y) - h - 1, 5, 1);
        }
      }
    } else {
      const swimming = !dying && !airborne && (deepWater || rowing);
      const wading = !dying && !airborne && overWater && !deepWater;
      const stalking = !dying && !swimming && sim.aState[i] === ECO.HUNT && sim.aPose[i] !== 2;
      const dh = stalking ? Math.max(2, h - Math.max(1, Math.round(h * 0.08))) : h;
      const snowCut = (!swimming && !wading && !airborne && !dying && !tdy && sim.sinkOf) ? Math.min(0.3, sim.sinkOf(i) * 0.27) : 0;
      const showT = swimming ? 0.56 : wading ? 0.84 : 1 - snowCut;
      if (dying) sinkV[i] = showT;
      else sinkV[i] += Math.max(-0.035, Math.min(0.035, showT - sinkV[i]));
      const show = sinkV[i] > 0.995 ? 1 : sinkV[i];
      if (limb) {
        const lx0 = Math.round(x), ly = Math.round(y + tdy) - 1;
        const L = 17, a0 = limb > 0 ? lx0 - 1 : lx0 - L + 1;
        g.fillStyle = '#23170f'; g.fillRect(a0 - 1, ly - 1, L + 2, 5);
        g.fillStyle = '#5e4129'; g.fillRect(a0, ly, L, 3);
        g.fillStyle = '#7a5838'; g.fillRect(a0, ly, L, 1);
        const tip = limb > 0 ? a0 + L : a0 - 1;
        g.fillStyle = '#23170f'; g.fillRect(tip, ly - 2, 1, 2); g.fillRect(tip + limb, ly - 3, 1, 1);
        g.fillStyle = '#2f5a2a'; g.fillRect(tip - limb, ly - 4, 2, 2); g.fillRect(tip + limb * 2, ly - 3, 2, 2);
      }
      g.save();
      g.translate(Math.round(x + tdx), Math.round(y + tdy));
      if (dying) { const k8 = 1 - sim.aDying[i] / 30; g.globalAlpha = Math.max(0, sim.aDying[i] / 30); g.scale(1, Math.max(0.12, 1 - 1.6 * k8)); }
      else if (underIce) g.globalAlpha = 0.22;
      if (!dying && !swimming && !airborne && !tdy && !underIce && !farView) {
        const ry = Math.min(H - 1, (sim.aY[i] + 0.6) | 0), rx = Math.min(W - 1, Math.max(0, sim.aX[i] | 0)), rt = ry * W + rx;
        if (sim.terrain[rt] === ECO.WATER && !(sim.iceT && sim.iceT[rt]) && (!sim.wkind || sim.wkind[rt] <= 1)) {
          g.save();
          g.globalAlpha = 0.2;
          g.scale(sim.aFlip[i] ? -1 : 1, -1);
          const rh = Math.round(dh * 0.85);
          g.drawImage(img, -Math.round(w / 2), -2 - rh, w, rh);
          g.restore();
        }
      }
      if (!swimming && !tdy) {
        if (!farView || w > 10) stampShadow(g, airborne ? w * 0.2 : w * 0.3, airborne ? 0.15 : 0.26);
      }
      if (sim.aFlip[i]) g.scale(-1, 1);
      if (bank || stoop) g.rotate(bank + stoop * 0.55 * (sim.aFlip[i] ? -1 : 1));
      const wormS = (!dying && sim.aWorm && spec.key === 'moose') ? sim.aWorm[i] : 0;
      if (wormS > 0.3) {
        const down = wormS >= 0.85 && sim.aState[i] === ECO.REST;
        const moving = sim.aSpeed[i] > spec.walk * 0.2;
        const sev = Math.min(1, (wormS - 0.3) / 0.55);
        g.rotate(down ? 0.3 : -(0.05 + sev * 0.09) + (moving ? Math.sin(clockT * 4.3 + i * 1.7) * (0.04 + sev * 0.07) : 0));
      }
      if (show < 1) {
        const pad = TOPPAD[SP[sim.aSp[i]].key] || 0;
        const keep = 1 - (1 - show) * (1 - pad);
        const sh = Math.max(1, Math.round(img.height * keep));
        const dhs = Math.max(1, Math.round(dh * keep));
        g.drawImage(img, 0, 0, img.width, sh, -Math.round(w / 2), -dh + 2, w, dhs);
        const wl = -dh + 2 + dhs;
        const sw = Math.round(w * (swimming ? 0.62 : 0.5));
        if (!swimming && !wading) {
          g.fillStyle = 'rgba(244,248,252,.92)';
          g.fillRect(-sw, wl - 1, sw * 2, 2);
          g.fillStyle = 'rgba(214,226,238,.8)';
          g.fillRect(-sw + 1, wl + 1, sw * 2 - 2, 1);
        } else {
          g.fillStyle = 'rgba(226,242,252,.5)';
          g.fillRect(-sw, wl - 1, sw * 2, 1);
          g.fillStyle = 'rgba(226,242,252,.26)';
          const ph3 = clockT * 2.2 + i;
          for (let k = 0; k < 3; k++) {
            const off = Math.round(Math.sin(ph3 + k * 1.9) * w * 0.3);
            g.fillRect(-sw + off, wl + 1 + k, Math.max(2, Math.round(sw * 0.8)), 1);
          }
        }
      } else {
        let bounce = 0;
        if (sim.aMark[i] === 10) bounce = -Math.round(Math.abs(Math.sin(animPhase[i] * 0.9)) * 5);
        let limp = 0, tilt = 0, lunge = 0;
        const walking = sim.aSpeed[i] > SP[sim.aSp[i]].walk * 0.25;
        const IB = sim.aInj ? i * sim.INJ : -1;
        const legI = IB >= 0 ? Math.max(sim.aInj[IB], sim.aInj[IB + 1] * 0.8) : (sim.aHurtKind[i] === 2 ? 0.7 : 0);
        const hindI = IB >= 0 ? ((sim.aInjSide[i] & 2) || sim.aInj[IB + 1] > sim.aInj[IB]) : true;
        const para = IB >= 0 && sim.aInj[IB + 4] >= 0.6;
        if (para) {
          tilt = -0.24; limp = 3;
        } else if (legI > 0.08) {
          const ph = Math.sin(animPhase[i] * 0.8);
          const amt = 0.04 + legI * 0.12;
          if (walking) {
            const onBad = ph > 0.15;
            limp = onBad ? Math.round(1 + legI * 2) : 0;
            tilt = onBad ? (hindI ? -amt : amt) : (hindI ? amt * 0.3 : -amt * 0.3);
          } else tilt = (hindI ? -amt : amt) * 0.4;
        }
        if (IB >= 0 && sim.aInj[IB + 2] > 0.4 && !para) tilt += 0.07;
        const sk = sim.aStrikeT ? sim.aStrikeT[i] : 0;
        if (sk > 0) { lunge = Math.round(Math.sin(sk * Math.PI) * Math.max(2, w * 0.12)); tilt += 0.16 * Math.sin(sk * Math.PI); }
        let pounceY = 0;
        const pn = sim.aPounce ? sim.aPounce[i] : 0;
        if (pn > 0) {
          const t5 = 1 - pn / 14;
          pounceY = -Math.round(Math.sin(t5 * Math.PI) * Math.max(3, dh * 0.45));
          lunge += Math.round(t5 * Math.max(2, w * 0.18));
          tilt += t5 < 0.5 ? -0.35 * (1 - t5 * 2) : 0.55 * (t5 - 0.5) * 2;
        }
        if ((sim.aState[i] === ECO.EVICT && sim.aStage && sim.aStage[i] === 2) ||
            (sim.aState[i] === ECO.DEFEND && (spec.key === 'deer' || spec.key === 'moose'))) {
          tilt += 0.2; lunge += Math.round(Math.sin(clockT * 5.5 + i) * 1.6);
        }
        const hitNow = sim.aHitT[i];
        const jolt = hitNow > 0 ? Math.round(Math.sin(hitNow * 30) * hitNow * 3.2) : 0;
        if (tilt) g.rotate(tilt);
        g.drawImage(img, -Math.round(w / 2) + jolt + lunge, -dh + 2 + fly + limp + bounce + pounceY, w, dh);
        if (para && walking && !farView) {
          g.fillStyle = 'rgba(70,52,36,.45)';
          g.fillRect(-Math.round(w / 2) - 6, 1, 6, 1); g.fillRect(-Math.round(w / 2) - 4, 3, 5, 1);
        }
        if (sk > 0.55 && (spec.key === 'deer' || spec.key === 'moose') && !farView) {
          g.fillStyle = 'rgba(255,246,214,' + ((sk - 0.55) * 2).toFixed(2) + ')';
          const hx2 = Math.round(w / 2) + lunge - 2, hy2 = -dh + Math.round(dh * 0.2);
          g.fillRect(hx2, hy2, 2, 2); g.fillRect(hx2 + 3, hy2 - 2, 1, 1); g.fillRect(hx2 + 2, hy2 + 3, 1, 1); g.fillRect(hx2 - 2, hy2 - 1, 1, 1);
        }
        if (sim.aBleed && sim.aBleed[i] > 0.6 && !farView && Math.sin(clockT * 9 + i) > 0.3) {
          g.fillStyle = 'rgba(150,18,20,.9)';
          const nx3 = Math.round(w * 0.22), ny3 = -dh + Math.round(dh * 0.35);
          for (let q = 0; q < 3; q++) g.fillRect(nx3 + q * 2, ny3 + q, 1 + (q === 0 ? 1 : 0), 1);
        }
      }
      g.restore();
      const hitT = sim.aHitT[i];
      if (!dying && hitT > 0) {
        const cx = Math.round(x), cy = Math.round(y) - Math.round(dh * 0.5) + fly;
        const age = 1 - hitT;
        const sev = Math.max(0.35, hitT);
        g.save();
        g.strokeStyle = 'rgba(255,236,214,' + (hitT * 0.75).toFixed(3) + ')';
        g.lineWidth = Math.max(1, Math.round(2 * hitT));
        g.beginPath();
        g.arc(cx, cy, Math.max(2, w * 0.4 + age * w * 1.1), 0, 6.2831853);
        g.stroke();
        const n = 3 + Math.round(sev * 5);
        g.fillStyle = 'rgba(138,28,24,' + (hitT * 0.85).toFixed(3) + ')';
        for (let k = 0; k < n; k++) {
          const a2 = (k / n) * 6.2831853 + i * 0.7;
          const r2 = w * 0.3 + age * w * (0.9 + (k % 3) * 0.45);
          const px3 = cx + Math.cos(a2) * r2, py3 = cy + Math.sin(a2) * r2 * 0.7;
          const sz = Math.max(1, Math.round(sev * 2.4));
          g.fillRect(Math.round(px3), Math.round(py3), sz, sz);
        }
        g.restore();
      }
      if (!dying && i === picked) {
        const life = sim.health(i);
        const bw = Math.max(14, Math.round(w * 1.05)), bh = 3;
        const bx2 = Math.round(x + tdx - bw / 2);
        const by2 = Math.round(y + tdy) - dh - 6 + fly;
        barTop = by2 - 1;
        pickBar = [bx2, by2, bw, bh, life, sim.aHurt[i] > 0.04 ? (sim.aHurtKind[i] === 2 ? 2 : 1) : 0];
      }

      if (!dying && sim.aMeat && sim.aMeat[i] > 0 && img.eye) {
        const fx = sim.aFlip[i] ? -1 : 1;
        const sxk = w / img.width, syk = dh / img.height;
        const mx = Math.round(x + tdx + fx * ((img.eye[0] - img.width / 2) * sxk + 2.5 * sxk));
        const my = Math.round(y + tdy - dh + 2 + (img.eye[1] + 2) * syk) + fly;
        g.fillStyle = '#5a1712'; g.fillRect(mx - 2, my, 5, 3);
        g.fillStyle = '#9a2a20'; g.fillRect(mx - 1, my, 3, 2);
        g.fillStyle = '#e8dcc4'; g.fillRect(mx + fx * 2, my + 1, 2, 1);
      }
      if (!dying && sim.aLoad[i] >= 0) {
        const car = sheetOf(SP[sim.aLoad[i]].key, 0)[3][(animPhase[i] | 0) % NFRAMES];
        const cw = Math.max(3, Math.round(car.width * 0.78)), ch = Math.max(2, Math.round(car.height * 0.78));
        const hx = Math.round(x), hy = Math.round(y) - Math.round(dh * 0.3) + fly;
        g.strokeStyle = 'rgba(214,170,56,.95)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(hx - 2, hy - 2); g.lineTo(hx - 1, hy + 3);
        g.moveTo(hx + 2, hy - 2); g.lineTo(hx + 1, hy + 3);
        g.stroke();
        g.save();
        g.translate(hx, hy + 4);
        g.rotate(0.35 + Math.sin(animPhase[i] * 0.5) * 0.12);
        if (sim.aFlip[i]) g.scale(-1, 1);
        g.drawImage(car, -Math.round(cw / 2), -Math.round(ch / 2), cw, ch);
        g.restore();
        g.fillStyle = '#d6aa38';
        g.fillRect(hx - 2, hy + 3, 2, 1);
        g.fillRect(hx + 1, hy + 3, 2, 1);
        if (sim.aSpeed[i] > 1.2) {
          g.fillStyle = 'rgba(226,244,255,.45)';
          for (let k = 0; k < 3; k++)
            g.fillRect(hx - 3 + k * 3, hy + 7 + ((animPhase[i] * 2 + k * 3) | 0) % 4, 1, 1);
        }
      }
      if (!dying && spec.alarm > 0 && (sim.aState[i] === ECO.FLEE || sim.aMark[i] === 6)) {
        const back = sim.aFlip[i] ? 1 : -1;
        g.fillStyle = '#f4efe2';
        g.fillRect(Math.round(x) + back * Math.round(w * 0.42) - 1,
                   Math.round(y) - Math.round(dh * 0.78), 3, 4);
      }
      if (!dying && !airborne && !swimming && sim.aSpeed[i] > spec.walk * 1.7) {
        const back = sim.aFlip[i] ? 1 : -1;
        for (let k = 0; k < 2; k++) {
          const t = ((animPhase[i] * 0.5 + k * 0.5) % 1);
          g.fillStyle = 'rgba(206,190,154,' + (0.30 * (1 - t)).toFixed(3) + ')';
          const px2 = Math.round(x) + back * Math.round(w * 0.35 + t * w * 0.5);
          g.fillRect(px2, Math.round(y) - Math.round(t * 3), 2, 2);
        }
      }
      if (swimming && !underIce) {
        const sw = Math.round(w * 0.46), yy = Math.round(y) - Math.round(dh * 0.44) + 2;
        g.fillStyle = 'rgba(222,244,255,.34)';
        g.fillRect(Math.round(x) - sw, yy, sw * 2, 1);
        g.fillStyle = 'rgba(222,244,255,.18)';
        g.fillRect(Math.round(x) - sw + ((clockT * 9) | 0) % 4, yy + 2, Math.max(2, sw), 1);
      }
      if (drinking) {
        const t = (clockT * 1.5) % 1;
        g.strokeStyle = 'rgba(214,240,255,' + (0.45 * (1 - t)).toFixed(3) + ')';
        g.lineWidth = 1;
        g.beginPath();
        g.ellipse(Math.round(x) + (sim.aFlip[i] ? -w * 0.32 : w * 0.32), Math.round(y) - 1,
                  2 + t * 5, 1 + t * 2, 0, 0, 6.2832);
        g.stroke();
      }
    }

    if (!dying && i === picked) {
      g.strokeStyle = '#ffd54a'; g.lineWidth = 1;
      g.strokeRect(Math.round(x + tdx - w / 2) - 2, Math.round(y + tdy - h) + fly, w + 4, h + 3);
    }
    if (!dying && zoom >= 2 && !underIce) {
      const st = sim.aState[i], mk = sim.aMark[i];
      let ic = null;
      if (mk === 12) ic = 'drop';
      else if (mk === 11) ic = 'look';
      else if (mk === 9) ic = 'howl';
      else if (mk === 7 || st === ECO.DEFEND || st === ECO.EVICT) ic = 'anger';
      else if (st === ECO.FLEE || mk === 5 || mk === 6) ic = 'alarm';
      else if (mk === 4 || st === ECO.DRINK) ic = 'drop';
      else if ((mk === 3 || st === ECO.COURT) && spec.bodyE >= 40) ic = 'heart';
      else if (mk === 2) ic = 'leaf';
      else if (sim.aHurt[i] > 0.08 && i !== picked) ic = 'hurt';
      else if (sim.aTula && (sim.aTula[i] > 2 || (spec.key === 'moose' && sim.aWorm[i] > 0.35))) ic = 'sick';
      else if (st === ECO.REST) ic = 'sleep';
      if (ic) {
        let iy = Math.round(y) - h - 6 + fly;
        const ih = ICONS[ic].length;
        if (barTop < 1e9) iy = Math.min(iy, barTop - ih - 2);
        drawIcon(g, ic, Math.round(x) - 2, iy, ic === 'sleep' ? 0.42 : 1);
      }
    }
  }

  if (showTies) {
    const hiT = sim.hiIndex;
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(150,200,255,.30)';
    g.beginPath();
    for (let i = 0; i <= hiT; i++) {
      if (!sim.aAlive[i] || hidden[sim.aSp[i]] || (sim.aAway && sim.aAway[i] > 0)) continue;
      if (sim.aX[i] < x0 || sim.aX[i] > x1 || sim.aY[i] < y0 || sim.aY[i] > y1) continue;
      const p = sim.aPack[i];
      if (p < 0 || SP[sim.aSp[i]].social !== 'pack') continue;
      for (let k = i + 1; k <= hiT; k++) {
        if (!sim.aAlive[k] || sim.aSp[k] !== sim.aSp[i] || sim.aPack[k] !== p) continue;
        const dx = sim.aX[k] - sim.aX[i], dy = sim.aY[k] - sim.aY[i];
        if (dx * dx + dy * dy > 900) continue;
        g.moveTo(sim.aX[i] * TILE - sx, sim.aY[i] * TILE - sy);
        g.lineTo(sim.aX[k] * TILE - sx, sim.aY[k] * TILE - sy);
      }
    }
    g.stroke();
    g.strokeStyle = 'rgba(255,190,120,.45)';
    g.beginPath();
    for (let i = 0; i <= hiT; i++) {
      if (!sim.aAlive[i] || hidden[sim.aSp[i]] || !sim.isYoung(i)) continue;
      const m = sim.aMother[i];
      if (m < 0 || !sim.aAlive[m]) continue;
      if (sim.aX[i] < x0 || sim.aX[i] > x1 || sim.aY[i] < y0 || sim.aY[i] > y1) continue;
      g.moveTo(sim.aX[i] * TILE - sx, sim.aY[i] * TILE - sy);
      g.lineTo(sim.aX[m] * TILE - sx, sim.aY[m] * TILE - sy);
    }
    g.stroke();
  }

  g.lineWidth = 1; g.strokeStyle = 'rgba(232,76,52,.6)'; g.setLineDash([3, 3]);
  g.beginPath();
  let lines = 0;
  for (let i = 0; i <= hi && lines < 60; i++) {
    if (!sim.aAlive[i] || sim.aState[i] !== ECO.HUNT) continue;
    const j = sim.aTarget[i];
    if (j < 0 || !sim.aAlive[j]) continue;
    if (sim.aX[i] < x0 || sim.aX[i] > x1 || sim.aY[i] < y0 || sim.aY[i] > y1) continue;
    g.moveTo(sim.aX[i] * TILE - sx, sim.aY[i] * TILE - sy);
    g.lineTo(sim.aX[j] * TILE - sx, sim.aY[j] * TILE - sy);
    lines++;
  }
  g.stroke(); g.setLineDash([]);

  const L = sim.light();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = lightTint(L, season);
  g.fillRect(0, 0, vw, vh);
  g.globalCompositeOperation = 'source-over';
  if (pickBar) {
    const b0 = pickBar, bx2 = b0[0], by2 = b0[1], bw = b0[2], bh = b0[3], life = b0[4];
    g.fillStyle = 'rgba(12,16,10,.85)';
    g.fillRect(bx2 - 1, by2 - 1, bw + 2, bh + 2);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(bx2, by2, bw, bh);
    g.fillStyle = life > 0.55 ? '#8cc455' : life > 0.28 ? '#ffd54a' : '#e8705c';
    g.fillRect(bx2, by2, Math.max(1, Math.round(bw * life)), bh);
    if (b0[5]) {
      g.fillStyle = 'rgba(12,16,10,.85)'; g.fillRect(bx2 - 5, by2 - 1, 4, bh + 2);
      g.fillStyle = b0[5] === 2 ? '#ff3b2f' : '#d4473c'; g.fillRect(bx2 - 4, by2, 2, bh);
    }
  }
  const wk = sim.wxKind || 0, wi = sim.wxInt || 0;
  const castT = wk === 2 ? 0.10 + wi * 0.12 : wk === 3 ? 0.04 + wi * 0.06 : wk === 1 ? 0.04 + wi * 0.05 : 0;
  const ease = Math.min(1, dt * speed / 2.5 * (running ? 1 : 0) + (firstWx ? 1 : 0));
  wxCast += (castT - wxCast) * ease; wxFog += ((wk === 4 ? wi : 0) - wxFog) * ease * 0.7; firstWx = false;
  if (wxCast > 0.004) { g.fillStyle = 'rgba(52,62,74,' + wxCast.toFixed(3) + ')'; g.fillRect(0, 0, vw, vh); }
  if (wxFog > 0.01) drawFog(g, sx, sy, vw, vh, dt);
  if (wk === 2) {
    const want = Math.round(60 + wi * 340);
    if (drops.length !== want || dropW !== vw || dropH !== vh) {
      drops = []; dropW = vw; dropH = vh;
      for (let i = 0; i < want; i++) drops.push([Math.random() * vw, Math.random() * vh, 0.7 + Math.random() * 0.6]);
    }
    g.strokeStyle = 'rgba(200,214,228,' + (0.28 + wi * 0.2).toFixed(2) + ')'; g.lineWidth = 1;
    g.beginPath();
    for (const d of drops) {
      d[1] += d[2] * dt * 420; d[0] -= d[2] * dt * 70;
      if (d[1] > vh) { d[1] = -8; d[0] = Math.random() * (vw + 60); }
      if (d[0] < -10) d[0] = vw + 5;
      g.moveTo(d[0] | 0, d[1] | 0); g.lineTo((d[0] - 2) | 0, (d[1] + 7) | 0);
    }
    g.stroke();
  } else drops = [];
  const fall = wk === 3 ? 1 : (wk === 2 ? 0 : season === 2 ? 2 : (season === 1 && seasonMix > 0) ? 2 : 0);
  const fallF = season === 2 && seasonMix > 0 ? 1
              : season === 1 ? seasonMix * 0.5
              : season === 3 ? 1 : seasonMix > 0 ? 1 : 1;
  if (fall) {
    const want = Math.max(8, Math.round((fall === 1 ? 40 + 300 * wi : 70) * (fall === 2 && season === 1 ? seasonMix : 1)));
    if (flakes.length !== want || flakeW !== vw || flakeH !== vh) {
      flakes = []; flakeW = vw; flakeH = vh;
      for (let i = 0; i < want; i++)
        flakes.push([Math.random() * vw, Math.random() * vh, 0.4 + Math.random(), (Math.random() * 3) | 0]);
    }
    const LEAF = ['rgba(198,126,48,.85)', 'rgba(172,92,40,.85)', 'rgba(206,166,58,.85)'];
    for (const f of flakes) {
      f[1] += f[2] * dt * (fall === 1 ? 24 : 15);
      f[0] += Math.sin(f[1] * (fall === 1 ? 0.03 : 0.06)) * (fall === 1 ? 0.3 : 0.8);
      if (f[1] > vh) { f[1] = -3; f[0] = Math.random() * vw; }
      if (f[0] > vw) f[0] = 0;
      if (f[0] < 0) f[0] = vw;
      g.fillStyle = fall === 1 ? 'rgba(238,244,252,.78)' : LEAF[f[3]];
      if (fall === 1) g.fillRect(f[0] | 0, f[1] | 0, 1, 1);
      else g.fillRect(f[0] | 0, f[1] | 0, 2, 1);
    }
  } else flakes = [];
}

const TAG = { grasshopper: 'Gh', perch: 'Pe', rabbit: 'Ha', deer: 'De', moose: 'Mo',
              fox: 'Fx', wolf: 'Wf', bear: 'Br', eagle: 'Eg', raven: 'Rv',
              lynx: 'Lx', beaver: 'Bv', smelt: 'Sm', trout: 'Tr', salmon: 'Sa', pike: 'Pk' };
function tagOf(i) {
  if (i < 0 || !sim.aAlive[i]) return '\u2014';
  return TAG[SP[sim.aSp[i]].key] + '-' + sim.aId[i];
}
function rankWord(i) {
  if (SP[sim.aSp[i]].social !== 'pack') return null;
  if (sim.isYoung(i)) return 'pup';
  return ['alpha', 'beta', 'omega', 'pup'][sim.aRole[i]];
}

const vane = document.getElementById('vane'), vctx = vane && vane.getContext('2d');
const COMPASS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
function drawVane(ang) {
  if (!vctx) return;
  vctx.clearRect(0, 0, 13, 13);
  vctx.save();
  vctx.translate(6.5, 6.5);
  vctx.rotate(ang);
  vctx.fillStyle = '#9fd0e8';
  vctx.fillRect(-5, 0, 10, 1);
  vctx.fillRect(2, -2, 1, 5);
  vctx.fillRect(3, -1, 1, 3);
  vctx.restore();
  const t = document.getElementById('windtxt');
  if (t) t.textContent = COMPASS[Math.round(ang / (Math.PI / 4)) & 7];
}

function drawMini() {
  mctx.drawImage(miniBase, 0, 0);
  for (let i = 0; i <= sim.hiIndex; i++) {
    if (!sim.aAlive[i] || (sim.aAway && sim.aAway[i] > 0)) continue;
    const s = sim.aSp[i];
    if (hidden[s]) continue;
    if (SP[s].bodyE < 30 && (i & 7)) continue;
    mctx.fillStyle = SP[s].color;
    const big = SP[s].bodyE >= 120 ? 2 : 1;
    mctx.fillRect(sim.aX[i] | 0, sim.aY[i] | 0, big, big);
  }
  mctx.strokeStyle = '#ffd54a'; mctx.lineWidth = 1;
  mctx.strokeRect(Math.round(camX / TILE) + 0.5, Math.round(camY / TILE) + 0.5,
                  Math.max(2, Math.round(viewW() / TILE) - 1), Math.max(2, Math.round(viewH() / TILE) - 1));
}

const UI = { line: 'rgba(255,255,255,.20)', dim: '#8b8777', ink: '#f2ecdc', danger: '#e8705c',
             node: 'rgba(20,26,14,.95)', accent: '#8cc455' };
let pgChart = null, pgFocus = 2, pgExplain = null;
function drawGraph() {
  const host = document.getElementById('graphhost');
  if (!pgChart) {
    pgChart = TSChart(host, 260);
    pgExplain = document.createElement('div'); pgExplain.className = 'explain'; pgExplain.hidden = true;
    host.parentNode.insertBefore(pgExplain, host.nextSibling);
  }
  const D = sim.daily, tf = function (v) { return Math.log10(1 + v); };
  const order = [];
  for (let s = 0; s < NSP; s++) if (!hidden[s] && s !== pgFocus) order.push(s);
  if (!hidden[pgFocus]) order.push(pgFocus);
  const series = order.map(function (s) {
    return { name: SP[s].name, color: SP[s].color, y: D.map(function (r) { return tf(r.pops[s]); }), width: s === pgFocus ? 2.6 : 1.3 };
  });
  pgChart.set({
    days: D.map(function (r) { return r.day; }), yTitle: 'log10(1 + count)', series: series,
    fmt: function (v) { return String(Math.round(Math.pow(10, v) - 1)); },
    markFor: hidden[pgFocus] ? -1 : series.length - 1, minMove: 0.05,
    empty: 'The first dot shows up at the end of day one.',
    onPick: function (a, b, mark) {
      const o = ledger(D, pgFocus, a, b); if (!o) return;
      o.n = 1; pgExplain.hidden = false;
      pgExplain.innerHTML = '<h4>' + (mark ? (mark.type === 'max' ? 'Lead-up to a peak' : 'Lead-up to a low') + ': ' : '') +
        dayLabel(D[a].day) + ' \u2192 ' + dayLabel(D[b].day) + '</h4><div class="ledgers">' + ledgerHTML(o, pgFocus, SP[pgFocus].name, SP[pgFocus].color) + '</div>';
    }
  }, true);
}
document.getElementById('chartexpand').onclick = function () { lab.worldSp = [pgFocus]; lab.sp = pgFocus; openLab('world'); };

const webCv = document.getElementById('web'), xctx = webCv.getContext('2d');
const NODES = {
  grass: [150, 955, 'Grass'], berry: [470, 955, 'Berries'], carrion: [800, 955, 'Carcasses'],
  grasshopper: [70, 730], smelt: [205, 730], perch: [335, 730], rabbit: [470, 730],
  deer: [610, 730], moose: [755, 730], beaver: [890, 730],
  trout: [130, 470], salmon: [275, 470], pike: [415, 470],
  fox: [560, 470], raven: [705, 470], lynx: [855, 470],
  wolf: [230, 185], bear: [530, 185], eagle: [820, 185]
};
const EDGES = [
  ['grass', 'grasshopper', 'p'], ['grass', 'smelt', 'p'], ['grass', 'perch', 'p'],
  ['grass', 'rabbit', 'p'], ['grass', 'deer', 'p'], ['grass', 'moose', 'p'],
  ['grass', 'beaver', 'p'], ['grass', 'trout', 'p'],
  ['berry', 'rabbit', 'p'], ['berry', 'deer', 'p'], ['berry', 'moose', 'p'],
  ['berry', 'beaver', 'p'], ['berry', 'fox', 'p'], ['berry', 'bear', 'p'], ['berry', 'raven', 'p'],
  ['grasshopper', 'fox', 'k'], ['grasshopper', 'raven', 'k'],
  ['smelt', 'trout', 'k'], ['smelt', 'salmon', 'k'], ['smelt', 'pike', 'k'],
  ['perch', 'pike', 'k'], ['perch', 'bear', 'k'], ['perch', 'eagle', 'k'],
  ['trout', 'pike', 'k'], ['trout', 'bear', 'k'], ['trout', 'eagle', 'k'],
  ['salmon', 'bear', 'k'], ['salmon', 'eagle', 'k'], ['salmon', 'pike', 'k'],
  ['rabbit', 'fox', 'k'], ['rabbit', 'wolf', 'k'], ['rabbit', 'bear', 'k'],
  ['rabbit', 'eagle', 'k'], ['rabbit', 'lynx', 'k'],
  ['deer', 'wolf', 'k'], ['deer', 'bear', 'k'],
  ['moose', 'wolf', 'k'], ['moose', 'bear', 'k'],
  ['beaver', 'wolf', 'k'], ['beaver', 'bear', 'k'], ['lynx', 'wolf', 'k'],
  ['carrion', 'fox', 's'], ['carrion', 'wolf', 's'], ['carrion', 'bear', 's'],
  ['carrion', 'eagle', 's'], ['carrion', 'raven', 's'], ['carrion', 'lynx', 's'],
  ['carrion', 'pike', 's']
];
function drawWeb() {
  const g = xctx, Wc = webCv.width, Hc = webCv.height;
  g.clearRect(0, 0, Wc, Hc);
  for (const e of EDGES) {
    const A = NODES[e[0]], B = NODES[e[1]], kind = e[2];
    const pi = KEYI[e[1]], vi = KEYI[e[0]];
    let heat = 0;
    if (pi !== undefined && vi !== undefined) heat = sim.killMatrix[pi * NSP + vi];
    const wdt = kind === 'k' ? Math.min(14, 2.2 + heat * 1.8) : 2.6;
    const dead = (pi !== undefined && sim.popOf(pi) === 0) || (vi !== undefined && sim.popOf(vi) === 0);
    g.strokeStyle = dead ? UI.line
      : kind === 'k' ? (heat > 1.2 ? 'rgba(226,72,50,.82)' : UI.line)
      : kind === 's' ? 'rgba(200,170,90,.5)' : 'rgba(110,165,72,.5)';
    g.lineWidth = wdt;
    g.setLineDash(kind === 's' ? [10, 8] : []);
    const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, off = 46;
    const x1 = B[0] - ux * off, y1 = B[1] - uy * off;
    g.beginPath(); g.moveTo(A[0] + ux * off, A[1] + uy * off); g.lineTo(x1, y1); g.stroke();
    g.setLineDash([]);
    g.beginPath(); g.moveTo(x1, y1);
    g.lineTo(x1 - ux * 19 - uy * 10, y1 - uy * 19 + ux * 10);
    g.lineTo(x1 - ux * 19 + uy * 10, y1 - uy * 19 - ux * 10);
    g.closePath(); g.fillStyle = g.strokeStyle; g.fill();
  }
  g.textAlign = 'center';
  for (const k in NODES) {
    const N = NODES[k], si = KEYI[k];
    const gone = si !== undefined && sim.popOf(si) === 0;
    g.fillStyle = UI.node; g.strokeStyle = gone ? UI.danger : UI.line; g.lineWidth = 2;
    g.beginPath(); g.ellipse(N[0], N[1], 42, 34, 0, 0, 6.2832); g.fill(); g.stroke();
    if (si !== undefined) {
      const im = ICONN[SP[si].key], sc = Math.min(2.4, 52 / Math.max(im.width, im.height));
      g.save(); g.globalAlpha = gone ? 0.3 : 1; g.imageSmoothingEnabled = false;
      g.drawImage(im, N[0] - im.width * sc / 2, N[1] - im.height * sc / 2 - 2, im.width * sc, im.height * sc);
      g.restore();
      g.font = '700 34px "Atkinson Hyperlegible", sans-serif';
      g.fillStyle = gone ? UI.danger : UI.ink;
      g.fillText(gone ? 'gone' : String(sim.popOf(si)), N[0], N[1] + 62);
      g.font = '700 26px "Atkinson Hyperlegible", sans-serif'; g.fillStyle = UI.dim;
      g.fillText(SP[si].name, N[0], N[1] + 90);
    } else {
      g.fillStyle = k === 'grass' ? '#6aa43c' : (k === 'berry' ? '#c4452f' : '#b9ad92');
      g.beginPath(); g.ellipse(N[0], N[1], 17, 17, 0, 0, 6.2832); g.fill();
      g.font = '700 26px "Atkinson Hyperlegible", sans-serif'; g.fillStyle = UI.dim;
      g.fillText(N[2], N[0], N[1] + 62);
      if (k === 'carrion') { g.font = '700 30px "Atkinson Hyperlegible", sans-serif'; g.fillStyle = UI.ink;
        g.fillText(String(sim.carcasses), N[0], N[1] + 92); }
    }
  }
}

function DPY() { return sim.cfg.daysPerSeason * 4; }
function inDays(ticks) { return ticks / sim.cfg.ticksPerDay; }
function inYears(ticks) { return ticks / (sim.cfg.ticksPerDay * DPY()); }
function ageText(ticks) {
  const y = inYears(ticks);
  if (y < 1 / 12) { const d = Math.max(1, Math.round(y * 365)); return d + (d === 1 ? ' day' : ' days'); }
  if (y < 1) { const m = y * 12; return (m < 3 ? m.toFixed(1) : Math.round(m)) + ' months'; }
  const w = Math.floor(y), m = Math.round((y - w) * 12);
  return w + (w === 1 ? ' year' : ' years') + (m && m < 12 ? ' ' + m + ' mo' : '');
}
function spanText(ticks) {
  const y = inYears(ticks);
  if (y < 1) { const m = y * 12; return (m < 3 ? m.toFixed(1) : Math.round(m)) + ' months'; }
  return (y < 3 ? y.toFixed(1) : Math.round(y)) + ' years';
}

const EXPS = [
  { id: 'nowolves', q: 'What do wolves do?', d: 'No wolves.', set: { scale: { wolf: 0 } }, focus: ['deer', 'moose', 'beaver', 'fox', 'rabbit'] },
  { id: 'morewolves', q: 'Twice the wolves', d: 'Double the wolves.', set: { scale: { wolf: 2 } }, focus: ['wolf', 'deer', 'moose', 'fox'] },
  { id: 'nolynx', q: 'Do lynx hold hares down?', d: 'No lynx.', set: { scale: { lynx: 0 } }, focus: ['rabbit', 'fox', 'eagle'] },
  { id: 'hard', q: 'Hard winters', d: '60% more snow every winter.', set: { snow: 1.6 }, focus: ['deer', 'moose', 'wolf', 'rabbit', 'lynx'] },
  { id: 'mild', q: 'Mild winters', d: '60% less snow every winter.', set: { snow: 0.4 }, focus: ['deer', 'moose', 'wolf', 'rabbit'] },
  { id: 'nodisease', q: 'Does disease matter?', d: 'Turns off all four diseases.', set: { disease: false }, focus: ['rabbit', 'moose', 'wolf', 'fox', 'beaver'] },
  { id: 'noeagles', q: 'What do eagles do?', d: 'No eagles.', set: { scale: { eagle: 0 } }, focus: ['perch', 'smelt', 'trout', 'salmon', 'rabbit'] },
  { id: 'nobeaver', q: 'What do beavers change?', d: 'No beavers.', set: { scale: { beaver: 0 } }, focus: ['trout', 'perch', 'moose', 'wolf'] },
  { id: 'warm3', q: 'A warmer valley', d: '3 \u00b0C warmer all year.', set: { extra: { warm: 3 } }, focus: ['deer', 'moose', 'rabbit', 'lynx', 'wolf'] },
  { id: 'deerhunt', q: 'Hunting deer', d: '20% of adult deer taken each autumn.', set: { extra: { harvest: { deer: 0.2 } } }, focus: ['deer', 'wolf', 'moose', 'bear'] },
  { id: 'wolfcull', q: 'Culling wolves', d: '30% of adult wolves taken each autumn.', set: { extra: { harvest: { wolf: 0.3 } } }, focus: ['wolf', 'deer', 'moose', 'fox'] },
  { id: 'closed', q: 'A closed valley', d: 'No animals move in from outside.', set: { extra: { immig: false } }, focus: ['wolf', 'lynx', 'bear', 'fox', 'moose'] },
  { id: 'nocache', q: 'Does caching matter?', d: 'Nothing stores food for later.', set: { extra: { caching: false } }, focus: ['fox', 'raven', 'wolf', 'lynx'] },
  { id: 'poorland', q: 'Poor land', d: 'Plants regrow at half speed.', set: { extra: { plant: 0.5 } }, focus: ['deer', 'moose', 'rabbit', 'beaver', 'wolf'] }
];
const MULTS = [[0, 'no'], [0.25, 'a quarter of the'], [0.5, 'half the'], [1.5, '1.5\u00d7 the'], [2, 'twice the'], [3, 'three times the']];
let expPick = 'custom';
const expCfg = { scale: { wolf: 0 }, snow: 1, disease: true, years: 1, worlds: 3,
                 traits: [], warm: 0, wet: 1, plant: 1, rot: 1, immig: true, caching: true, harvest: {} };
const TRAITS = [['idle', 'metabolism', 'energy it burns just staying alive'], ['vision', 'eyesight', 'how far it sees'],
                ['catch', 'hunting success', 'how often an attack works'], ['speed', 'speed', 'how fast it walks and runs'],
                ['litter', 'litter size', 'babies per litter'], ['life', 'lifespan', 'how old it gets before dying of old age'],
                ['cap', 'carrying capacity', 'how many the valley can hold'], ['body', 'meat on the body', 'food it leaves when killed']];
const TMULTS = [0.5, 0.75, 0.9, 1.1, 1.25, 1.5, 2];
const HARV = [0.05, 0.1, 0.2, 0.3, 0.5];
function resetExtras() { expCfg.traits = []; expCfg.warm = 0; expCfg.wet = 1; expCfg.plant = 1; expCfg.rot = 1; expCfg.immig = true; expCfg.caching = true; expCfg.harvest = {}; }
let expRun = null, expResult = null, simBlobUrl = null;
function spByKey(k) { return SP.find(function (x) { return x.key === k; }); }
function plSp(k) { return plural(spByKey(k).name.toLowerCase()); }
function expDesc() {
  const c = expCfg, ch = {}, bits = [];
  const keys = Object.keys(c.scale);
  if (keys.length) {
    ch.startScale = {};
    keys.forEach(function (k) {
      ch.startScale[k] = c.scale[k];
      const m = MULTS.find(function (x) { return x[0] === c.scale[k]; });
      bits.push(c.scale[k] === 0 ? 'no ' + plSp(k) : (m ? m[1] : c.scale[k] + '\u00d7 the') + ' ' + plSp(k));
    });
  }
  if (c.snow !== 1) { ch.snowFactor = c.snow; bits.push(c.snow > 1 ? Math.round((c.snow - 1) * 100) + '% more snow' : Math.round((1 - c.snow) * 100) + '% less snow'); }
  if (!c.disease) { ch.disease = false; bits.push('no disease'); }
  if (c.traits.length) {
    ch.knobs = {};
    c.traits.forEach(function (t) {
      const o = ch.knobs[t.sp] = ch.knobs[t.sp] || {}; o[t.k] = t.m;
      const tr = TRAITS.find(function (x) { return x[0] === t.k; });
      bits.push(spByKey(t.sp).name.toLowerCase() + ' ' + tr[1] + ' \u00d7' + t.m);
    });
  }
  if (c.warm) { ch.warmC = c.warm; bits.push((c.warm > 0 ? '+' : '\u2212') + Math.abs(c.warm) + ' \u00b0C all year'); }
  if (c.wet !== 1) { ch.wetness = c.wet; bits.push(c.wet > 1 ? Math.round((c.wet - 1) * 100) + '% more rain and snowfall' : Math.round((1 - c.wet) * 100) + '% fewer rain and snow days'); }
  if (c.plant !== 1) { ch.plantGrowth = c.plant; bits.push('plants regrow \u00d7' + c.plant); }
  if (c.rot !== 1) { ch.rotRate = c.rot; bits.push('carcasses rot \u00d7' + c.rot); }
  if (!c.immig) { ch.immigration = false; bits.push('no animals arriving from outside'); }
  if (!c.caching) { ch.caching = false; bits.push('no food caching'); }
  const hk = Object.keys(c.harvest);
  if (hk.length) { ch.harvest = {}; hk.forEach(function (k) { ch.harvest[k] = c.harvest[k]; bits.push(Math.round(c.harvest[k] * 100) + '% of adult ' + plSp(k) + ' hunted each autumn'); }); }
  const preset = EXPS.find(function (e) { return e.id === expPick; });
  const q = preset ? preset.q : (bits.length ? cap1w(bits.join(', ')) : 'Control against control');
  const extraFocus = c.traits.map(function (t) { return t.sp; }).concat(hk);
  const focus = keys.concat(extraFocus).concat(preset ? preset.focus : ['deer', 'moose', 'rabbit', 'wolf', 'lynx']).filter(function (v, k, a) { return a.indexOf(v) === k; });
  return { id: expPick, q: q, d: bits.length ? cap1w(bits.join(', ')) + '.' : 'Nothing changed, so both sides are the same. This is just a test that the method works.', change: ch, focus: focus };
}
function fmtDur(secs) {
  if (secs < 90) return Math.max(5, Math.round(secs / 5) * 5) + ' seconds';
  if (secs < 5400) return Math.round(secs / 60) + ' minutes';
  const h = Math.floor(secs / 3600), m = Math.round((secs - h * 3600) / 60);
  return h + ' h' + (m ? ' ' + m + ' min' : '');
}
let expSecPerDay = 2.1;
function expEstimate(years, worlds) {
  const days = Math.round(years * dpyL()), runs = worlds * 2;
  const lanes = Math.max(1, Math.min(runs, (navigator.hardwareConcurrency || 4) - 1));
  return days * expSecPerDay * Math.ceil(runs / lanes);
}

let expView = 'exp', chk = null;
function drawExp() {
  panel.classList.add('wide');
  const box = document.getElementById('expbox');
  box.textContent = '';
  const el = function (tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; box.appendChild(e); return e; };
  const sub = function (parent, tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; parent.appendChild(e); return e; };
  const tabs = el('div', 'row seg');
  [['exp', 'Experiments'], ['chk', 'Health check']].forEach(function (o) {
    const b = sub(tabs, 'button', expView === o[0] ? 'on' : '', o[1]);
    b.onclick = function () { expView = o[0]; drawExp(); };
  });
  if (expView === 'chk') { drawChecks(el, sub); return; }

  if (expRun) { drawExpRunning(box, el, sub); return; }
  if (expResult) { drawExpResult(box, el, sub); return; }

  el('p', '', 'Change something about the valley and see what it does to everything else. Each world gets run twice from the same ' +
     'seed, once normal and once with your change, so any difference between the two comes from what you changed.');
  el('h4', '', 'Pick a preset if you want');
  const qs = el('div', 'qs');
  EXPS.forEach(function (ex) {
    const b = sub(qs, 'button', 'q' + (expPick === ex.id ? ' on' : ''));
    sub(b, 'b', '', ex.q); sub(b, 'span', '', ex.d);
    b.onclick = function () {
      expPick = ex.id;
      expCfg.scale = JSON.parse(JSON.stringify(ex.set.scale || {}));
      expCfg.snow = ex.set.snow || 1; expCfg.disease = ex.set.disease !== false;
      resetExtras(); Object.assign(expCfg, JSON.parse(JSON.stringify(ex.set.extra || {})));
      drawExp();
    };
  });
  el('h4', '', 'Your experiment');
  const changed = function () { expPick = 'custom'; drawExp(); };
  const keys = Object.keys(expCfg.scale);
  keys.forEach(function (k) {
    const r = el('div', 'row');
    sub(r, 'label', '', 'Start with');
    const amt = sub(r, 'select');
    MULTS.forEach(function (o) { const op = sub(amt, 'option', '', o[1]); op.value = o[0]; if (o[0] === expCfg.scale[k]) op.selected = true; });
    const spSel = sub(r, 'select');
    SP.forEach(function (x) {
      if (x.key === 'grasshopper' || (x.key !== k && keys.indexOf(x.key) >= 0)) return;
      const op = sub(spSel, 'option', '', plural(x.name.toLowerCase())); op.value = x.key; if (x.key === k) op.selected = true;
    });
    amt.onchange = function () { expCfg.scale[k] = +amt.value; changed(); };
    spSel.onchange = function () { const v = expCfg.scale[k]; delete expCfg.scale[k]; expCfg.scale[spSel.value] = v; changed(); };
    const rm = sub(r, 'button', 'sq', '\u00d7'); rm.title = 'Remove this change';
    rm.onclick = function () { delete expCfg.scale[k]; changed(); };
  });
  const add = el('div', 'row');
  const ab = sub(add, 'button', '', '+ Change a species');
  ab.onclick = function () {
    const free = SP.find(function (x) { return x.key !== 'grasshopper' && !(x.key in expCfg.scale); });
    if (free) { expCfg.scale[free.key] = 0; changed(); }
  };
  el('h4', '', 'Species traits');
  expCfg.traits.forEach(function (t, ti) {
    const r = el('div', 'row');
    const spSel = sub(r, 'select');
    SP.forEach(function (x) { if (x.key === 'grasshopper') return; const op = sub(spSel, 'option', '', x.name); op.value = x.key; if (x.key === t.sp) op.selected = true; });
    const trSel = sub(r, 'select');
    TRAITS.forEach(function (x) { const op = sub(trSel, 'option', '', x[1]); op.value = x[0]; op.title = x[2]; if (x[0] === t.k) op.selected = true; });
    const mSel = sub(r, 'select');
    TMULTS.forEach(function (m) { const op = sub(mSel, 'option', '', '\u00d7' + m); op.value = m; if (m === t.m) op.selected = true; });
    spSel.onchange = function () { t.sp = spSel.value; changed(); };
    trSel.onchange = function () { t.k = trSel.value; changed(); };
    mSel.onchange = function () { t.m = +mSel.value; changed(); };
    const rm = sub(r, 'button', 'sq', '\u00d7'); rm.title = 'Remove this change';
    rm.onclick = function () { expCfg.traits.splice(ti, 1); changed(); };
  });
  const at = el('div', 'row');
  sub(at, 'button', '', '+ Change a trait').onclick = function () { expCfg.traits.push({ sp: 'deer', k: 'idle', m: 1.25 }); changed(); };
  el('h4', '', 'Climate and land');
  const slider = function (label, key, lo, hi, stepv, word) {
    const r = el('div', 'row sl');
    sub(r, 'label', '', label);
    const sl = sub(r, 'input'); sl.type = 'range'; sl.min = lo; sl.max = hi; sl.step = stepv; sl.value = expCfg[key];
    const sv = sub(r, 'span', 'val', word(expCfg[key]));
    sl.oninput = function () { expCfg[key] = +(+sl.value).toFixed(2); sv.textContent = word(expCfg[key]); };
    sl.onchange = changed;
  };
  const times = function (v) { return v === 1 ? 'normal' : '\u00d7' + v.toFixed(v * 10 % 1 ? 2 : 1); };
  slider('Snow each winter', 'snow', 0.2, 2, 0.1, times);
  slider('Warmer or colder', 'warm', -4, 6, 0.5, function (v) { return v === 0 ? 'normal' : (v > 0 ? '+' : '\u2212') + Math.abs(v) + ' \u00b0C'; });
  slider('Rain and snow days', 'wet', 0.25, 2.5, 0.25, times);
  slider('Plant regrowth', 'plant', 0.25, 2, 0.25, times);
  slider('Carcass rot', 'rot', 0.25, 3, 0.25, times);
  el('p', 'hintline', 'Every degree warmer makes the lakes freeze about a week later and thaw about a week earlier, and there is about 10% less snow.');
  const toggle = function (label, key, words) {
    const r = el('div', 'row seg');
    sub(r, 'label', '', label);
    [[true, words[0]], [false, words[1]]].forEach(function (o) {
      const b = sub(r, 'button', o[0] === expCfg[key] ? 'on' : '', o[1]);
      b.onclick = function () { expCfg[key] = o[0]; changed(); };
    });
  };
  toggle('Disease', 'disease', ['on', 'off']);
  toggle('Animals arriving from outside', 'immig', ['yes', 'closed valley']);
  toggle('Food caching', 'caching', ['on', 'off']);
  el('h4', '', 'Hunting by people');
  Object.keys(expCfg.harvest).forEach(function (k) {
    const r = el('div', 'row');
    const aSel = sub(r, 'select');
    HARV.forEach(function (f) { const op = sub(aSel, 'option', '', Math.round(f * 100) + '% of adult'); op.value = f; if (f === expCfg.harvest[k]) op.selected = true; });
    const spSel = sub(r, 'select');
    SP.forEach(function (x) {
      if (x.key === 'grasshopper' || (x.key !== k && x.key in expCfg.harvest)) return;
      const op = sub(spSel, 'option', '', plural(x.name.toLowerCase())); op.value = x.key; if (x.key === k) op.selected = true;
    });
    sub(r, 'span', '', 'each autumn');
    aSel.onchange = function () { expCfg.harvest[k] = +aSel.value; changed(); };
    spSel.onchange = function () { const v = expCfg.harvest[k]; delete expCfg.harvest[k]; expCfg.harvest[spSel.value] = v; changed(); };
    const rm = sub(r, 'button', 'sq', '\u00d7'); rm.title = 'Remove';
    rm.onclick = function () { delete expCfg.harvest[k]; changed(); };
  });
  const ah = el('div', 'row');
  sub(ah, 'button', '', '+ Add a hunting season').onclick = function () {
    const free = ['deer', 'moose', 'wolf', 'bear', 'lynx', 'fox', 'beaver', 'rabbit'].find(function (k) { return !(k in expCfg.harvest); });
    if (free) { expCfg.harvest[free] = 0.1; changed(); }
  };
  el('p', 'hintline', 'Random adults get taken between mid September and December, like a real hunting or trapping season. They count as "other" deaths.');
  el('h4', '', 'How long, and how many worlds');
  const ry = el('div', 'row');
  sub(ry, 'label', '', 'Years');
  const yi = sub(ry, 'input'); yi.type = 'number'; yi.min = 0.25; yi.max = 100; yi.step = 0.25; yi.value = expCfg.years; yi.className = 'num';
  yi.onchange = function () { expCfg.years = Math.max(0.25, Math.min(100, Math.round((+yi.value || 1) * 4) / 4)); drawExp(); };
  [0.5, 1, 2, 5, 10, 25, 100].forEach(function (y) {
    const b = sub(ry, 'button', 'chip' + (expCfg.years === y ? ' on' : ''), String(y));
    b.onclick = function () { expCfg.years = y; drawExp(); };
  });
  const rn = el('div', 'row seg');
  sub(rn, 'label', '', 'Paired worlds');
  [1, 3, 5, 8].forEach(function (n) {
    const b = sub(rn, 'button', expCfg.worlds === n ? 'on' : '', String(n));
    b.onclick = function () { expCfg.worlds = n; drawExp(); };
  });
  el('p', 'hintline', expCfg.worlds === 1 ? 'One world shows you what happened, but it can\'t tell a real effect from luck.' :
     expCfg.worlds < 5 ? expCfg.worlds + ' worlds is a rough test. You want 5 or more to really trust it.' :
     expCfg.worlds + ' worlds is enough for a proper paired t-test.');
  const ex = expDesc();
  const sumBox = el('div', 'summary');
  sumBox.innerHTML = '<b>' + ex.q + '</b><span>' + ex.d + ' ' + expCfg.years + (expCfg.years === 1 ? ' year' : ' years') +
    ' \u00b7 ' + expCfg.worlds + ' paired world' + (expCfg.worlds > 1 ? 's' : '') + ' (' + expCfg.worlds * 2 + ' runs)</span>';
  const secs = expEstimate(expCfg.years, expCfg.worlds);
  el('p', secs > 3600 ? 'hintline warn' : 'hintline', 'Estimated time on this computer: about ' + fmtDur(secs) + '.' +
     (secs > 3600 ? ' Leave this tab open the whole time, because closing or reloading it stops the run. Long runs only save every ' +
      Math.max(1, Math.ceil(expCfg.years * dpyL() / 1200)) + ' days so they don\'t use too much memory.' : ' The valley keeps going while it runs.'));
  const go = el('button', 'go', 'Run the experiment');
  go.onclick = startExp;
}

let chkSize = 'quick';
function drawChecks(el, sub) {
  if (chk && chk.running) {
    el('p', '', 'Checking ' + chk.worlds + (chk.worlds > 1 ? ' worlds' : ' world') + ' over ' + chk.days + ' days each...');
    chk.prog.forEach(function (p, k) { const r = el('div', 'row'); sub(r, 'span', '', 'World ' + (k + 1)); const bar = el('div', 'bar'); const f = sub(bar, 'i'); f.style.width = (p * 100).toFixed(0) + '%'; });
    return;
  }
  el('p', '', 'This checks that the sim is working properly. It runs new worlds in the background and tests them for every ' +
     'bug the valley has had before, like species dying out, animals getting stuck and starving, hunts that never work, ' +
     'animals that can never reach a mate, and numbers that break.');
  const r = el('div', 'row seg');
  [['quick', 'Quick (1 world, 6 months)'], ['full', 'Full (3 worlds, 1 year)']].forEach(function (o) {
    const b = sub(r, 'button', chkSize === o[0] ? 'on' : '', o[1]); b.onclick = function () { chkSize = o[0]; drawExp(); }; });
  const lanes = Math.max(1, (navigator.hardwareConcurrency || 4) - 1);
  const w = chkSize === 'quick' ? 1 : 3, d = chkSize === 'quick' ? 182 : 365;
  el('p', '', 'About ' + Math.max(1, Math.round(d * 2.3 * Math.ceil(w / lanes) / 60)) + ' minutes.');
  const go = el('button', 'go', 'Run the health check');
  go.onclick = function () { startChecks(w, d); };
  if (chk && chk.done) {
    el('h4', '', 'Last result - ' + chk.worlds + (chk.worlds > 1 ? ' worlds, ' : ' world, ') + chk.days + ' days');
    const ids = chk.results[0].results.map(function (x) { return x.id; });
    let fails = 0, warns = 0;
    ids.forEach(function (id) {
      const per = chk.results.map(function (R) { return R.results.find(function (x) { return x.id === id; }); });
      const worst = per.some(function (x) { return x.status === 'fail'; }) ? 'fail' : per.some(function (x) { return x.status === 'warn'; }) ? 'warn' : 'pass';
      if (worst === 'fail') fails++; else if (worst === 'warn') warns++;
      const row = el('div', 'find' + (worst === 'pass' ? '' : worst === 'warn' ? ' maybe' : ' fail'));
      const t = sub(row, 'div'); t.innerHTML = '<b>' + (worst === 'pass' ? 'PASS' : worst === 'warn' ? 'WARN' : 'FAIL') + '</b> &nbsp;' + per[0].name;
      sub(row, 'div', '', per.map(function (x, k) { return (per.length > 1 ? 'world ' + (k + 1) + ': ' : '') + x.value; }).join('  \u00b7  ')).style.color = 'var(--ink2)';
      sub(row, 'div', '', per[0].detail).style.cssText = 'color:var(--ink3);font-size:11px';
    });
    el('p', '', fails ? fails + ' check' + (fails > 1 ? 's' : '') + ' failed.' : warns ? 'Nothing failed, ' + warns + ' warning' + (warns > 1 ? 's' : '') + '.' : 'Everything passed.');
  }
}
const CODE = { sim: null, checks: null, ready: null };
function loadCode() {
  if (CODE.sim !== null) return Promise.resolve();
  const a = document.getElementById('simcode'), b = document.getElementById('checkcode');
  if (a && a.textContent.length > 100) { CODE.sim = a.textContent; CODE.checks = b ? b.textContent : ''; return Promise.resolve(); }
  if (!CODE.ready) CODE.ready = Promise.all([fetch('sim.js'), fetch('checks.js')]).then(function (r) {
    if (!r[0].ok || !r[1].ok) throw new Error('could not load sim.js');
    return Promise.all([r[0].text(), r[1].text()]);
  }).then(function (t) { CODE.sim = t[0]; CODE.checks = t[1]; }, function (e) { CODE.ready = null; throw e; });
  return CODE.ready;
}
loadCode().catch(function () {});
function startChecks(worlds, days) {
  if (CODE.sim === null) {
    loadCode().then(function () { startChecks(worlds, days); }, function (e) { pushToast('The health check can\'t run here: ' + e.message); });
    return;
  }
  const src = CODE.sim + '\n;' + CODE.checks +
    "\n;self.onmessage=function(e){var r=WILDLAND_CHECKS.runChecks(ECO,e.data,function(d,n){postMessage({k:'p',d:d,n:n});});postMessage({k:'done',r:r});};";
  const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
  chk = { running: true, worlds: worlds, days: days, prog: new Array(worlds).fill(0), results: new Array(worlds), done: false };
  for (let k = 0; k < worlds; k++) {
    const wk = new Worker(url);
    wk.onmessage = function (m) {
      if (m.data.k === 'p') chk.prog[k] = m.data.d / m.data.n;
      else {
        chk.results[k] = m.data.r; wk.terminate();
        if (chk.results.every(Boolean)) { chk.running = false; chk.done = true; pushToast('Health check finished'); }
      }
      if (openPanel === 'exp' && expView === 'chk') drawExp();
    };
    wk.onerror = function (er) { chk.running = false; pushToast('The health check can\'t run here: ' + (er.message || 'workers blocked')); if (openPanel === 'exp') drawExp(); };
    wk.postMessage({ seed: (seed * 31 + k * 977 + 5) >>> 0, days: days });
  }
  drawExp();
}

function startExp() {
  if (CODE.sim === null) {
    loadCode().then(startExp, function (e) { pushToast('The experiment can\'t run here: ' + e.message); });
    return;
  }
  const ex = expDesc();
  const workerSrc = CODE.sim + "\n;self.onmessage=function(e){var s=ECO.createSim(e.data.cfg);" +
    "var tpd=s.cfg.ticksPerDay,days=e.data.days,every=e.data.every,t0=Date.now(),buf=[];" +
    "function pk(r){return{day:r.day,pops:r.pops,genes:r.genes,sick:r.sick,snow:r.snow,born:r.born,came:r.came,gone:r.gone,died:r.died,kills:r.kills,fat:r.fat,age:r.age,hurt:r.hurt,thirst:r.thirst,env:r.env,harv:r.harv};}" +
    "for(var d=0;d<days;d++){for(var t=0;t<tpd;t++)s.step();" +
    "for(var q=0;q<s.daily.length;q++){var r=s.daily[q];if(r.day%every===0||d===days-1)buf.push(pk(r));}s.daily.length=0;" +
    "if(d%2===1||d===days-1){postMessage({k:'p',day:d+1,ms:Date.now()-t0,rows:buf});buf=[];}}" +
    "postMessage({k:'done'});};";
  if (!simBlobUrl) simBlobUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
  const days = Math.max(2, Math.round(expCfg.years * dpyL()));
  const every = Math.max(1, Math.ceil(days / 1200));
  const runs = [];
  for (let r = 0; r < expCfg.worlds; r++) {
    const sd = (seed * 7919 + r * 104729 + 13) >>> 0;
    runs.push({ world: r, changed: false, cfg: { seed: sd }, day: 0, done: false, daily: [] });
    runs.push({ world: r, changed: true, cfg: Object.assign({ seed: sd }, JSON.parse(JSON.stringify(ex.change))), day: 0, done: false, daily: [] });
  }
  expRun = { ex: ex, days: days, every: every, runs: runs, t0: performance.now(), workers: [], queue: runs.slice(), active: 0, lastDraw: 0 };
  expResult = null; lab.sp = -1;
  const lanes = runs.length;
  const launch = function () {
    while (expRun && expRun.active < lanes && expRun.queue.length) {
      const run = expRun.queue.shift();
      const w = new Worker(simBlobUrl);
      expRun.workers.push(w); expRun.active++;
      w.onmessage = function (m) {
        if (!expRun) return;
        if (m.data.k === 'p') {
          run.day = m.data.day; run.ms = m.data.ms;
          Array.prototype.push.apply(run.daily, m.data.rows);
          if (run.day > 4) expSecPerDay = Math.max(0.2, run.ms / 1000 / run.day * Math.min(runs.length, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) / runs.length);
        } else {
          run.done = true; run.day = expRun.days; expRun.active--; w.terminate(); launch();
          if (expRun.runs.every(function (q) { return q.done; })) { finishExp(); return; }
        }
        const now = performance.now();
        if (now - expRun.lastDraw > 1500) {
          expRun.lastDraw = now;
          if (openPanel === 'exp' && expView === 'exp') drawExp();
          labExpUpdate();
        } else if (openPanel === 'exp') updateExpProgress();
      };
      w.onerror = function (er) {
        if (!expRun) return;
        expRun.workers.forEach(function (x) { x.terminate(); });
        expRun = null; expResult = null;
        pushToast('The experiment can\'t run here: ' + String(er.message || 'background workers are blocked'));
        if (openPanel === 'exp') drawExp();
      };
      w.postMessage({ cfg: run.cfg, days: expRun.days, every: every });
    }
  };
  launch();
  drawExp();
  openLab('exp');
}
function cancelExp() {
  if (expRun) expRun.workers.forEach(function (w) { w.terminate(); });
  expRun = null; drawExp(); if (lab.mode === 'exp') closeLab();
}
let expMini = null;
function drawExpRunning(box, el, sub) {
  const E = expRun;
  el('p', '', 'Running: ' + E.ex.q + ' - ' + E.days + ' days on ' + (E.runs.length / 2) + (E.runs.length > 2 ? ' paired worlds.' : ' world.'));
  const bar = el('div', 'bar'); const fill = sub(bar, 'i'); fill.id = 'expbarall';
  el('p', '', '').id = 'expeta';
  const sp0 = lab.sp >= 0 ? lab.sp : SP.findIndex(function (x) { return x.key === E.ex.focus[0]; });
  el('h4', '', SP[sp0].name + ' so far (mean of the worlds that have started)');
  const host = el('div', 'labchart');
  expMini = TSChart(host, 170);
  const ser = expSeries({ worlds: E.runs.length / 2, runs: E.runs }, sp0);
  expMini.set({ days: ser.days, markFor: -1, yTitle: 'individuals', series: [
    { name: 'control', color: COL_C, y: ser.bc.y, lo: ser.bc.lo, hi: ser.bc.hi, width: 2 },
    { name: 'change', color: COL_T, y: ser.bt.y, lo: ser.bt.lo, hi: ser.bt.hi, width: 2 }] });
  const r = el('div', 'row');
  const open = sub(r, 'button', 'go', 'Open the full live view'); open.onclick = function () { openLab('exp'); };
  const c = sub(r, 'button', '', 'Cancel'); c.onclick = cancelExp;
  updateExpProgress();
}
function updateExpProgress() {
  if (!expRun) return;
  let done = 0, total = 0;
  expRun.runs.forEach(function (run) { done += run.day; total += expRun.days; });
  const f = document.getElementById('expbarall');
  if (f) f.style.width = (done / total * 100).toFixed(1) + '%';
  const el = document.getElementById('expeta');
  if (el) {
    const secs = (performance.now() - expRun.t0) / 1000;
    const left = done > 0 ? secs * (total - done) / done : 0;
    el.textContent = done < total * 0.01 ? 'Starting up...' : Math.round(done / total * 100) + '% done, about ' + fmtDur(left) + ' to go.';
  }
}

function tailMean(daily, s, frac, metricKey) {
  const n = daily.length, a = Math.floor(n * (1 - frac));
  let sum = 0, c = 0;
  for (let k = a; k < n; k++) { const v = valOf(daily[k], s, metricKey); if (isFinite(v)) { sum += v; c++; } }
  return c ? sum / c : 0;
}
function pushToast(text) {
  const t = document.createElement('div');
  t.textContent = text;
  t.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--top) + 46px);z-index:40;' +
    'background:var(--glass);border:1px solid var(--edge);border-radius:999px;padding:7px 14px;color:var(--ink);font-size:12.5px;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.4);transition:opacity .6s';
  document.body.appendChild(t);
  setTimeout(function () { t.style.opacity = '0'; }, 4000);
  setTimeout(function () { t.remove(); }, 4800);
}
function finishExp() {
  const run = expRun; expRun = null;
  expResult = { ex: run.ex, days: run.days, worlds: run.runs.length / 2, runs: run.runs };
  expResult.rows = expTable({ ex: run.ex, worlds: expResult.worlds, runs: run.runs }, 'pop');
  pushToast('Experiment finished: ' + run.ex.q);
  if (openPanel === 'exp') drawExp();
  if (lab.mode === 'exp' && !labEl().hidden) renderLab();
}
function drawExpResult(box, el, sub) {
  const res = expResult, yrs = res.days / dpyL();
  el('p', '', res.ex.q + ' - ' + res.ex.d + ' ' + durText(yrs) +
     ' on ' + res.worlds + ' paired world' + (res.worlds > 1 ? 's' : '') + '.');
  el('h4', '', 'Main findings');
  const shown = res.rows.filter(function (r) { return r.verdict === 'sig' || r.verdict === 'nominal' || r.removed; });
  if (!res.rows.some(function (r) { return r.verdict === 'sig'; }))
    el('div', 'find none', res.worlds < 3 ? 'Not enough worlds to test anything. The charts still show what happened, but run 5 worlds if you want a real test.' :
       'No species changed more than luck could explain (after correcting for testing all of them). The effect might be small, or it might need a longer run.');
  shown.slice(0, 8).forEach(function (r) {
    const nm = cap1w(plural(SP[r.s].name.toLowerCase()));
    const t = r.removed ? nm + ' were removed by design (' + fmtN(r.mc, 0) + ' in the controls).' :
      nm + ': ' + fmtN(r.mc, 0) + ' \u2192 ' + fmtN(r.mt, 0) + ' (' + (r.pct > 0 ? '+' : '') + fmtN(r.pct, 0) + '%, 95% CI ' +
      fmtN(r.pctLo, 0) + ' to ' + fmtN(r.pctHi, 0) + '%; p = ' + fmtP(r.p) + ', Holm ' + fmtP(r.pHolm) + ', g = ' + fmtN(r.g, 2) + ').';
    el('div', 'find' + (r.verdict === 'sig' || r.removed ? '' : ' maybe'), t);
  });
  const r = el('div', 'row');
  const open = sub(r, 'button', 'go', 'Open the full analysis'); open.onclick = function () { openLab('exp'); };
  const again = sub(r, 'button', '', 'New experiment'); again.onclick = function () { expResult = null; drawExp(); };
}
function csvNum(v) { return isFinite(v) && v !== null ? v : ''; }
function expCSV(res) {
  const out = ['world,arm,seed,day,species,population,born_cum,arrived_cum,died_predation_cum,died_starvation_cum,died_disease_cum,died_old_cum,died_injury_cum,died_other_cum,' +
               sim.GENE_NAMES.join(',') + ',snow_m,body_condition,mean_age_y,share_injured,thirst,harvested_cum,air_temp_c,ice_share,grass_share,twig_share,carcasses,caches,weather'];
  res.runs.forEach(function (run) {
    if (!run.daily) return;
    run.daily.forEach(function (r) {
      for (let s = 0; s < NSP; s++) {
        const gs = []; for (let g = 0; g < 6; g++) gs.push(r.genes[s * 6 + g].toFixed(4));
        const dd = r.died ? [0, 1, 2, 3, 4, 5].map(function (c) { return r.died[s * 6 + c]; }) : ['', '', '', '', '', ''];
        out.push([run.world + 1, run.changed ? 'change' : 'control', run.cfg.seed, r.day, SP[s].key, r.pops[s],
                  r.born ? r.born[s] : '', r.came ? r.came[s] : ''].concat(dd).concat(gs).concat([(r.snow || 0).toFixed(2)])
                  .concat([r.fat ? csvNum(r.fat[s]) : '', r.age ? csvNum(r.age[s]) : '', r.hurt ? csvNum(r.hurt[s]) : '', r.thirst ? csvNum(r.thirst[s]) : '', r.harv ? r.harv[s] : ''])
                  .concat(r.env ? r.env.slice(0, 7).concat([sim.WX_NAMES[r.env[7]] || '']) : ['', '', '', '', '', '', '', '']).join(','));
      }
    });
  });
  return out.join('\n');
}

let evoSp = -1;
const EVO_WHY = {
  speed: 'Faster animals catch more and get away more, but fast muscle costs a lot to keep, so they burn more energy just being alive.',
  senses: 'Better eyes, ears and nose find food and notice danger sooner, and they only cost a little extra energy.',
  stamina: 'More stamina means it can chase or run away for longer before it runs out of breath.',
  size: 'A bigger body wins more fights and stays warmer in winter, but it needs more food every day.',
  boldness: 'A bold animal keeps eating when a predator is around and runs later. It gets more food but takes more risks.',
  coat: 'Camouflage. A coat that matches the ground makes it harder for hunters to spot.'
};
document.getElementById('evoexp').onclick = function () { openLab('evo', evoSp); };
function drawEvo() {
  const D = sim.daily;
  const pick = document.getElementById('evopick');
  if (evoSp < 0) evoSp = SP.findIndex(function (x) { return x.key === 'rabbit'; });
  pick.textContent = '';
  SP.forEach(function (sp2, k) {
    if (sp2.key === 'grasshopper') return;
    const b = document.createElement('button');
    b.textContent = sp2.name; if (k === evoSp) b.className = 'on';
    b.onclick = function () { evoSp = k; drawEvo(); };
    pick.appendChild(b);
  });
  const head = document.getElementById('evohead'), grid = document.getElementById('evogrid');
  grid.textContent = '';
  const spec = SP[evoSp];
  if (D.length < 3) { head.textContent = 'Give it a few days. It only records once a day.'; return; }
  const years = (D[D.length - 1].t - D[0].t) / (sim.cfg.ticksPerDay * sim.cfg.daysPerSeason * 4);
  const gen = Math.max(0.3, (spec.matureY || 1) + 0.6 * (spec.gestY || 0.3));
  const gens = years / gen;
  head.textContent = spec.name + ': ' + years.toFixed(1) + ' years of record, roughly ' +
    (gens < 1 ? 'less than one generation' : Math.round(gens) + ' generation' + (gens >= 1.5 ? 's' : '')) +
    '. ' + (gens < 2 ? 'Too early for natural selection to show up. Anything that changes now is just random drift.' : 'Enough generations have passed for selection to start showing.');
  const selDiff = sim.selection(evoSp);
  const H2 = sim.heritability ? sim.heritability(evoSp, 6) : null;
  let tone = 0, nT = 0;
  for (let i = 0; i <= sim.hiIndex; i++) if (sim.aAlive[i] && sim.aSp[i] === evoSp) { tone += sim.groundToneAt(sim.aX[i], sim.aY[i]); nT++; }
  tone = nT ? tone / nT : 1;
  sim.GENE_NAMES.forEach(function (name, g) {
    const card = document.createElement('div'); card.className = 'evocard';
    const h = document.createElement('div'); h.className = 'h';
    const t = document.createElement('b'); t.textContent = name;
    const v0 = sim.geneStart ? sim.geneStart[evoSp * 6 + g] : D[0].genes[evoSp * 6 + g];
    const v1 = D[D.length - 1].genes[evoSp * 6 + g];
    const pct = (v1 / (v0 || 1) - 1) * 100;
    const ch = document.createElement('span');
    ch.className = Math.abs(pct) < 0.5 ? '' : pct > 0 ? 'up' : 'dn';
    ch.textContent = (name === 'coat' ? (pct < -0.5 ? 'darker ' : pct > 0.5 ? 'paler ' : 'no change ') + (Math.abs(pct) >= 0.5 ? Math.abs(pct).toFixed(1) + '%' : '')
                                      : (pct >= 0 ? '+' : '') + pct.toFixed(1) + '% since day ' + D[0].day);
    h.append(t, ch); card.appendChild(h);
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 184; card.appendChild(cv);
    const g2 = cv.getContext('2d');
    let lo = 1e9, hi = -1e9;
    for (const r of D) {
      const m = r.genes[evoSp * 6 + g], a = r.spread[(evoSp * 6 + g) * 2], b = r.spread[(evoSp * 6 + g) * 2 + 1];
      if (r.pops[evoSp] <= 0) continue;
      lo = Math.min(lo, m, a < 9 ? a : m); hi = Math.max(hi, m, b > 0 ? b : m);
    }
    lo = Math.min(lo, v0 - 0.02); hi = Math.max(hi, v0 + 0.02);
    const X = function (k) { return 8 + (cv.width - 16) * k / Math.max(1, D.length - 1); };
    const Y = function (v) { return cv.height - 10 - (cv.height - 20) * (v - lo) / Math.max(1e-6, hi - lo); };
    g2.fillStyle = GENE_COL[g] + '33';
    g2.beginPath();
    let first = true;
    for (let k = 0; k < D.length; k++) { const a = D[k].spread[(evoSp * 6 + g) * 2]; if (a >= 9) continue; if (first) { g2.moveTo(X(k), Y(a)); first = false; } else g2.lineTo(X(k), Y(a)); }
    for (let k = D.length - 1; k >= 0; k--) { const b = D[k].spread[(evoSp * 6 + g) * 2 + 1]; if (b <= 0) continue; g2.lineTo(X(k), Y(b)); }
    g2.closePath(); g2.fill();
    g2.strokeStyle = 'rgba(255,255,255,.35)'; g2.setLineDash([8, 8]); g2.lineWidth = 2;
    g2.beginPath(); g2.moveTo(8, Y(v0)); g2.lineTo(cv.width - 8, Y(v0)); g2.stroke(); g2.setLineDash([]);
    g2.strokeStyle = GENE_COL[g]; g2.lineWidth = 5; g2.lineJoin = 'round';
    g2.beginPath(); let pen = false;
    for (let k = 0; k < D.length; k++) {
      if (D[k].pops[evoSp] <= 0) { pen = false; continue; }
      const y = Y(D[k].genes[evoSp * 6 + g]);
      if (!pen) { g2.moveTo(X(k), y); pen = true; } else g2.lineTo(X(k), y);
    }
    g2.stroke();
    const sel = selDiff ? selDiff.diff[g] : null;
    if (sel !== null) {
      const sp3 = document.createElement('p');
      const pc = sel * 100;
      sp3.innerHTML = '<b>Selection now:</b> ' + (Math.abs(pc) < 0.3 ? 'not really pushing either way' :
        'the ones that had babies had ' + Math.abs(pc).toFixed(1) + '% ' + (pc > 0 ? (name === 'coat' ? 'paler coats' : 'more') : (name === 'coat' ? 'darker coats' : 'less')) + ' than average');
      card.appendChild(sp3);
    }
    const hh = H2 ? H2[g] : null;
    if (hh) {
      const sp4 = document.createElement('p');
      if (hh.h2 === null) sp4.innerHTML = '<b>Heritability:</b> not enough families yet to measure (' + hh.n + ' young where both parents are known).';
      else {
        const h2 = Math.max(0, Math.min(1, hh.h2));
        let txt = '<b>Heritability:</b> ' + h2.toFixed(2) + ', from ' + hh.n + ' young compared with their parents. ' +
          (h2 < 0.15 ? 'Not much of the difference between animals gets passed down.' : h2 < 0.4 ? 'About a third of the difference between animals comes from genes.' : 'A lot of the difference between animals comes from genes.');
        if (sel !== null && Math.abs(sel * 100) >= 0.3)
          txt += ' If selection stays like this, the breeder\u2019s equation (change = heritability \u00d7 selection) predicts about ' +
            (h2 * sel * 100 >= 0 ? '+' : '') + (h2 * sel * 100).toFixed(2) + '% a generation.';
        sp4.innerHTML = txt;
      }
      card.appendChild(sp4);
    }
    const p = document.createElement('p');
    let why = EVO_WHY[name];
    if (name === 'coat') why += ' The ground ' + plural(spec.name.toLowerCase()) + ' stand on right now has a tone of ' +
      tone.toFixed(2) + ' against their average coat of ' + v1.toFixed(2) + (Math.abs(tone - v1) < 0.04 ? ', so they already match pretty well.' : tone < v1 ? ', so darker coats should be favoured.' : ', so paler coats should be favoured.');
    p.textContent = why; card.appendChild(p);
    grid.appendChild(card);
  });
}

let famId = 0;
function plural(n) {
  if (/(deer|moose|lynx|salmon|trout|perch|smelt|pike|fish)$/.test(n)) return n;
  if (/wolf$/.test(n)) return n.replace(/wolf$/, 'wolves');
  if (/(x|s|ch|sh)$/.test(n)) return n + 'es';
  return n + 's';
}
const GENE_COL = ['#7fc0e8', '#e6c56a', '#9ad07a', '#d79a6a', '#e07e7e', '#c9b9a0'];
function famTag(id) { const L = sim.lineage(id); return L ? TAG[SP[L.sp].key] + '-' + id : '?'; }
function famLiving(id) {
  for (let i = 0; i <= sim.hiIndex; i++) if (sim.aAlive[i] && sim.aId[i] === id) return i;
  return -1;
}
function coatSwatch(sp, coat) {
  const base = SP[sp].color || '#999';
  const t = coat - 1;
  return t < 0 ? mixHex(base, '#140c06', Math.min(0.8, -t * 1.6)) : mixHex(base, '#fff6e4', Math.min(0.8, t * 1.5));
}
function famNode(id, span) {
  const L = id > 0 ? sim.lineage(id) : null;
  const b = document.createElement('button');
  b.className = 'fnode';
  b.style.gridColumn = 'span ' + span;
  if (!L) {
    b.className = 'fnode none';
    b.textContent = id === 0 ? 'founder' : 'unknown';
    b.title = id === 0 ? 'Was here at the start, or wandered in from outside' : '';
    b.disabled = true;
    return b;
  }
  if (L.died >= 0) b.classList.add('dead');
  const name = document.createElement('b');
  name.textContent = (L.sex ? '\u2642 ' : '\u2640 ') + (span >= 2 ? famTag(id) : id);
  b.appendChild(name);
  const sw = document.createElement('div'); sw.className = 'sw';
  sw.style.background = coatSwatch(L.sp, L.genes[5]);
  b.appendChild(sw);
  const gb = document.createElement('div'); gb.className = 'gb';
  for (let g = 0; g < 6; g++) {
    const bar = document.createElement('i');
    bar.style.height = Math.max(8, Math.min(100, 50 + (L.genes[g] - 1) * 220)) + '%';
    bar.style.background = GENE_COL[g];
    gb.appendChild(bar);
  }
  b.appendChild(gb);
  if (span >= 2) {
    const st = document.createElement('div');
    st.textContent = (L.died >= 0 ? (L.cause || 'dead') : 'alive') + ' \u00b7 ' + L.kids + ' young';
    b.appendChild(st);
  }
  b.title = famTag(id) + (L.died >= 0 ? ', died (' + (L.cause || '?') + ')' : ', alive') + ', ' + L.kids + ' young. ' +
    sim.GENE_NAMES.map(function (n, g) { return n + ' ' + Math.round((L.genes[g] - 1) * 100) + '%'; }).join(', ');
  b.onclick = function () { famId = id; drawFamily(); };
  return b;
}
function drawFamily() {
  const host = document.getElementById('famtree');
  host.textContent = '';
  const L = famId > 0 ? sim.lineage(famId) : null;
  const mk = function (tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  if (!L) {
    host.appendChild(mk('p', '', 'Pick an animal and hit Ancestry to see its family.'));
    return;
  }
  const spec = SP[L.sp], TPD = sim.cfg.ticksPerDay;
  host.appendChild(mk('p', '', 'Traits are against the first ' + plural(spec.name.toLowerCase()) +
    ' in the valley (the middle line). Each column of the little bars is one trait: ' +
    sim.GENE_NAMES.join(', ') + '. Click anyone to move the tree to them.'));
  const up = [[L.mum, L.dad]];
  for (let k = 0; k < 2; k++) {
    const next = [];
    for (const id of up[up.length - 1]) {
      const P = id > 0 ? sim.lineage(id) : null;
      next.push(P ? P.mum : -1, P ? P.dad : -1);
    }
    up.push(next);
  }
  const labels = ['Parents', 'Grandparents', 'Great-grandparents'];
  for (let gen = up.length - 1; gen >= 0; gen--) {
    const ids = up[gen];
    if (ids.every(function (x) { return x <= 0; }) && gen > 0) continue;
    host.appendChild(mk('div', 'glab', labels[gen]));
    const row = mk('div', 'gen');
    const span = 8 / ids.length;
    ids.forEach(function (id) { row.appendChild(famNode(id < 0 ? -1 : id, span)); });
    host.appendChild(row);
  }
  const card = mk('div', 'fcard');
  card.appendChild(mk('div', 't', (L.sex ? '\u2642 ' : '\u2640 ') + spec.name + ' ' + famTag(famId)));
  const fact = function (k, v) { const f = mk('div', 'fact'); f.appendChild(mk('span', '', k)); f.appendChild(mk('b', '', v)); card.appendChild(f); };
  fact('born', 'day ' + Math.max(0, Math.floor(L.born / TPD)));
  const live = famLiving(famId);
  if (L.died >= 0) fact('died', 'day ' + Math.floor(L.died / TPD) + ', ' + (L.cause || '?') + ', aged ' + ageText(L.died - L.born));
  else fact('alive', 'aged ' + ageText(sim.tick - L.born));
  fact('young', String(L.kids));
  const GM = sim.geneMeans;
  sim.GENE_NAMES.forEach(function (n, g) {
    const v = L.genes[g], row = mk('div', 'fgene');
    row.appendChild(mk('span', '', n));
    const tr = mk('div', 'tr'), bar = mk('i'), mid = mk('u');
    const d = Math.max(-0.4, Math.min(0.4, v - 1));
    bar.style.left = (50 + Math.min(0, d) * 125) + '%';
    bar.style.width = (Math.abs(d) * 125) + '%';
    bar.style.background = GENE_COL[g];
    tr.appendChild(bar); tr.appendChild(mid); row.appendChild(tr);
    const pct = Math.round((v - 1) * 100);
    row.appendChild(mk('b', '', (n === 'coat' ? (pct < 0 ? 'darker ' : pct > 0 ? 'paler ' : '') + Math.abs(pct) + '%'
                                               : (pct > 0 ? '+' : '') + pct + '%')));
    card.appendChild(row);
  });
  if (live >= 0) {
    const go = mk('button', 'fbtn', 'Show it on the map');
    go.onclick = function () { picked = live; follow = true; updateInspector(); };
    card.appendChild(go);
  }
  host.appendChild(card);
  if (L.children.length) {
    let grand = 0;
    L.children.forEach(function (c) { const C = sim.lineage(c); if (C) grand += C.children.length; });
    host.appendChild(mk('div', 'glab', 'Young (' + L.children.length + ')' + (grand ? ' \u00b7 ' + grand + ' grandchildren' : '')));
    const kids = mk('div', 'fkids');
    L.children.slice(0, 24).forEach(function (c) { const n = famNode(c, 1); n.style.gridColumn = ''; kids.appendChild(n); });
    host.appendChild(kids);
  }
  const H = sim.history;
  if (H.length > 1 && sim.geneStart) {
    const a = sim.geneStart, z = H[H.length - 1].genes;
    const parts = sim.GENE_NAMES.map(function (n, g) {
      const v0 = a[L.sp * 6 + g] || 1, v1 = z[L.sp * 6 + g] || 1;
      const pct = (v1 / v0 - 1) * 100;
      return n + ' ' + (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%';
    });
    host.appendChild(mk('div', 'glab', 'The ' + plural(spec.name.toLowerCase()) + ' since day ' + Math.floor(sim.geneStartT / TPD)));
    host.appendChild(mk('p', '', parts.join(' \u00b7 ') + '. Bigger bodies stay warmer in winter but cost more to run, ' +
      'speed costs energy, and the ground decides the best coat colour (dark in the woods, pale out in the open and on snow).'));
  }
}

const BLURB = {
  grasshopper: "There are tons of these in summer and none in winter. They hatch in late spring, eat grass all summer, lay their eggs in the dirt and die off when it gets cold. Foxes and ravens eat a lot of them.",
  perch: "Small striped fish that stay in schools near the weeds. Pretty much everything in the lake eats them, especially pike.",
  rabbit: "Snowshoe hares. They turn white in winter and their numbers boom and crash about every 10 years. Lynx eat almost nothing else, so when the hares crash the lynx go down with them.",
  deer: "Deer graze in summer and live off twigs in winter. Deep snow is really hard on them, so a bad winter can kill a lot of them. Wolves are their main predator.",
  moose: "The biggest animal in the valley. In summer they hang around wet areas eating water plants and willow. A grown moose will often just stand and face the wolves instead of running, so it's usually the calves that get caught.",
  fox: "Red foxes will eat pretty much anything, like hares, voles, grasshoppers, berries and leftovers from bigger hunters. They bury extra food and come back for it later.",
  wolf: "There's only one pack, and the valley is just part of their territory, so sometimes they're gone over the ridge for days. They mostly hunt deer and moose, and only the top pair in the pack has pups.",
  bear: "Black bears mostly eat plants and berries, but they'll take fawns, calves and fish when they get the chance. They sleep in a den from late fall until April, and the cubs are born in there in January.",
  eagle: "Bald eagles mostly eat fish, but they'll also steal from other birds and eat dead animals. When the lakes freeze over in winter some of them head south.",
  raven: "Ravens are scavengers. They follow the wolves around and are usually the first ones at a carcass. They don't start breeding until they're about three.",
  lynx: "Lynx have huge furry paws for walking on snow, and they're built to hunt snowshoe hares. When the hares crash, lynx stop having kittens and a lot of them starve.",
  beaver: "Beavers cut down trees and build dams, and the ponds they make change the whole area around them. A family lives together in a lodge and the young ones move out at about two.",
  smelt: "Tiny silver fish that stay out in the deep water. They're the main food for trout, salmon and pike.",
  trout: "Brook trout like cold, clear water and fast streams. The bigger ones eat smaller fish like smelt.",
  salmon: "These salmon never go to the ocean. They live in the lakes and swim up the streams in the fall to spawn.",
  pike: "Pike are ambush hunters. They sit totally still in the weeds and then lunge at fish that swim past. They can go a long time between meals, especially in winter."
};
let speciesBuilt = false;
function buildSpecies() {
  if (speciesBuilt) return;
  speciesBuilt = true;
  const host = document.getElementById('speclist'), TPD = sim.cfg.ticksPerDay;
  const d1 = function (v) { return v < 10 ? v.toFixed(1) : String(Math.round(v)); };
  SP.forEach(function (base, s) {
    const spec = sim.species[s];
    const card = document.createElement('div'); card.className = 'spec';
    const pic = document.createElement('div'); pic.className = 'pic';
    const src = ICONN[spec.key], sc = Math.min(2.4, 44 / Math.max(src.width, src.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(src.width * sc); cv.height = Math.round(src.height * sc);
    const cg = cv.getContext('2d'); cg.imageSmoothingEnabled = false;
    cg.drawImage(src, 0, 0, cv.width, cv.height);
    pic.appendChild(cv);

    const info = document.createElement('div'); info.className = 'info';
    const h3 = document.createElement('h3');
    const sw = document.createElement('i'); sw.style.background = spec.color;
    h3.append(sw, document.createTextNode(spec.name));
    const g = document.createElement('div'); g.className = 'g';
    const row = function (k, v) {
      const sp2 = document.createElement('span');
      sp2.innerHTML = k + '<b>' + v + '</b>';
      g.appendChild(sp2);
    };
    row('lives about', spanText(sim.species[s].lifespan));
    row('adult at', spanText(sim.species[s].mature));
    row(spec.key === 'bear' || spec.key === 'fox' || spec.key === 'wolf' || spec.key === 'lynx' || spec.key === 'deer' || spec.key === 'moose' || spec.key === 'rabbit' || spec.key === 'beaver' ? 'pregnant for' : 'eggs hatch in', spanText(sim.species[s].gestation));
    row('breeds', (spec.breed || []).map(function (b) { return ECO.SEASON_NAMES[b].toLowerCase(); }).join(', '));
    if (spec.dimorph && Math.abs(spec.dimorph - 1) > 0.03) {
      row(spec.dimorph > 1 ? 'male heavier by' : 'female heavier by',
          Math.round(Math.abs(spec.dimorph - 1) * 100) + '%');
    }
    row('field of view', Math.round(spec.fovDeg) + '\u00b0');
    row('nose', spec.smell > 0.8 ? 'excellent' : spec.smell > 0.5 ? 'good'
              : spec.smell > 0.2 ? 'poor' : 'almost none');
    if (spec.terr) row('territory', Math.round(spec.terr) + ' tiles');
    if (spec.defendYoung > 0.5) row('defends young', 'fiercely');
    row('litter', spec.litter[0] === spec.litter[1] ? spec.litter[0]
        : spec.litter[0] + '\u2013' + spec.litter[1]);
    row('walk / run', d1(spec.walk) + ' / ' + d1(spec.run));
    row('sees', Math.round(spec.vision) + ' tiles');
    row('meat on it', String(spec.bodyE));
    row('valley holds', '~' + sim.species[s].cap);
    if (spec.group > 0) row('travels in', spec.social + 's of ' + spec.group);
    else row('lives', 'alone');
    if (spec.prey.length) row('attack range', d1(spec.strike) + ' tiles');
    if (spec.winterSleep) row('winter', 'sleeps');

    const eats = [];
    if (spec.eats.grass) eats.push(spec.aquatic ? 'algae' : 'grass');
    if (spec.eats.berries) eats.push('berries');
    for (const p of spec.prey) eats.push(sim.plural(SP[p]));
    if (spec.eats.carrion) eats.push('carrion');
    const hunted = [];
    for (let p = 0; p < NSP; p++) if (SP[p].prey.indexOf(s) >= 0) hunted.push(sim.plural(SP[p]));
    const d = document.createElement('div'); d.className = 'd';
    d.textContent = 'Eats ' + eats.join(', ') + '. ' +
      (hunted.length ? 'Hunted by ' + hunted.join(', ') + '.' : 'Nothing hunts it.') +
      ' Lives in ' + (spec.home || []).map(function (t) { return ECO.TERRAIN_NAMES[t]; }).join(' and ') + '.';
    const bl = document.createElement('p'); bl.className = 'blurb'; bl.textContent = BLURB[spec.key] || '';
    info.append(h3, bl, g, d);
    card.append(pic, info);
    host.appendChild(card);
  });
}

const legendEl = document.getElementById('legend'), rows = [];
SP.forEach(function (s, i) {
  const d = document.createElement('div'); d.className = 'lg';
  const ic = ICONN[s.key], sc = Math.min(1.6, 22 / Math.max(ic.width, ic.height));
  const m = document.createElement('canvas'); m.width = 26; m.height = 22;
  const mg = m.getContext('2d'); mg.imageSmoothingEnabled = false;
  mg.drawImage(ic, (26 - ic.width * sc) / 2, 22 - ic.height * sc, ic.width * sc, ic.height * sc);
  const nm = document.createElement('div'); nm.className = 'n'; nm.textContent = s.name;
  const ct = document.createElement('div'); ct.className = 'c';
  const tr = document.createElement('div'); tr.className = 't';
  const seen = null;
  d.append(m, nm, ct, tr);
  d.title = s.key === 'rabbit'
    ? 'Every hare in the valley is on the map and you can click any of them. Click here to only show hares.'
    : 'Focus on ' + s.name + ' (click again to hide it)';
  d.onclick = function () {
    if (hidden[i]) { hidden[i] = false; pgFocus = i; }
    else if (pgFocus === i) hidden[i] = true;
    else pgFocus = i;
    d.classList.toggle('off', hidden[i]);
    legendEl.querySelectorAll('.lg').forEach(function (el, k) { el.classList.toggle('focus', k === pgFocus && !hidden[k]); });
    if (pgExplain) pgExplain.hidden = true;
    drawGraph();
  };
  legendEl.appendChild(d); rows.push({ ct: ct, tr: tr, seen: seen, el: d });
});
function updateLegend() {
  const h = sim.history, back = h.length > 26 ? h[h.length - 26] : null;
  for (let i = 0; i < NSP; i++) {
    const p = sim.popOf(i);
    rows[i].ct.textContent = p === 0 ? '\u2014' : p;
    rows[i].ct.style.color = p === 0 ? UI.danger : UI.ink;
    if (rows[i].seen) rows[i].seen.textContent = p === 0 ? '' : sim.pop[i] + ' on the map';
    if (SP[i].key === 'wolf' && sim.aAway) {
      let away = 0;
      for (let j = 0; j <= sim.hiIndex; j++) if (sim.aAlive[j] && sim.aSp[j] === i && sim.aAway[j] > 0) away++;
      const t = away ? (away === p ? 'The pack is over the ridge right now on the other side of its territory. They\'ll be back in a few days.' : away + ' of them are over the ridge right now.') : 'The pack\'s territory is way bigger than the valley, so they spend a lot of the year over the ridge.';
      rows[i].el.title = t + ' Click to focus on wolves.';
    }
    if (!back) { rows[i].tr.textContent = ''; continue; }
    const d = p - back.pops[i];
    rows[i].tr.textContent = p === 0 ? '' : (d > 1 ? '\u25b2' : d < -1 ? '\u25bc' : '\u00b7');
    rows[i].tr.className = 't ' + (d > 1 ? 'up' : d < -1 ? 'dn' : '');
  }
}
const feedEl = document.getElementById('feed');
let feedLen = -1;
function updateFeed() {
  if (sim.eventSeq === feedLen) return;
  feedLen = sim.eventSeq;
  const show = sim.events.slice(-9).reverse();
  feedEl.innerHTML = '';
  for (const e of show) {
    const li = document.createElement('li');
    const d = document.createElement('span'); d.className = 'd';
    d.textContent = 'd' + Math.floor(e.tick / sim.cfg.ticksPerDay);
    const t = document.createElement('span'); t.className = e.kind; t.textContent = e.text;
    li.append(d, t);
    if (e.x >= 0) {
      li.title = 'Go to where this happened';
      li.onclick = function () { lookAt(e.x, e.y); };
    } else li.className = 'nowhere';
    feedEl.appendChild(li);
  }
}

const insp = document.getElementById('inspect');
function bar(frac, colour) {
  const b = document.createElement('div'); b.className = 'bar';
  const f = document.createElement('i');
  f.style.width = Math.max(0, Math.min(100, frac * 100)).toFixed(0) + '%';
  f.style.background = colour;
  b.appendChild(f); return b;
}
function whyLine(i, spec) {
  const st = sim.aState[i], tgt = sim.aTarget[i], s2 = sim.aSp[i];
  const away = function (x, y) {
    return Math.round(Math.hypot(x - sim.aX[i], y - sim.aY[i])) + ' tiles off';
  };
  if (sim.aMeat && sim.aMeat[i] > 0) return 'Carrying some meat away to bury it for later.';
  if (sim.aIntent[i] === 27) return 'Going to dig up some food it buried.';
  if (sim.aIntent[i] === 30) return 'Burying food. It digs a hole, drops it in and pushes dirt over it with its nose.';
  if (sim.aIntent[i] === 31) return 'Digging up food it buried.';
  if (sim.aIntent[i] === 28) return 'Dragging its kill somewhere hidden.';
  if (sim.aIntent[i] === 29) return 'Covering its kill with snow and leaves so the ravens don\'t find it.';
  if (sim.aWait && sim.aWait[i] >= 0) {
    const c = sim.aWait[i], nm = sim.cSp[c] >= 0 ? SP[sim.cSp[c]].name.toLowerCase() : 'dead animal';
    return SP[s2].flies ? 'Up in a tree waiting for its turn at the ' + nm + ' carcass.' : 'Lying a little way off, waiting for its turn at the ' + nm + ' carcass.';
  }
  if (st === ECO.HUNT && tgt >= 0 && sim.aAlive[tgt])
    return 'After a ' + SP[sim.aSp[tgt]].name.toLowerCase() + ', ' + away(sim.aX[tgt], sim.aY[tgt]) +
           '. Rush lands within ' + spec.strike.toFixed(1) + ' tiles.';
  if (st === ECO.FLEE && tgt >= 0 && sim.aAlive[tgt])
    return 'Running from a ' + SP[sim.aSp[tgt]].name.toLowerCase() + ', ' + away(sim.aX[tgt], sim.aY[tgt]) + '.';
  const still = sim.aSpeed[i] < spec.walk * 0.15;
  const busy = still ? sim.aMark[i] : 0;
  if (st === ECO.SCAVENGE) {
    const c = sim.aCarc[i];
    if (c >= 0 && sim.cAlive[c]) {
      const nm = SP[sim.cSp[c]].name.toLowerCase();
      if (busy === 2) return 'Feeding on a ' + nm + ' carcass, ' +
             Math.round(sim.cE[c] / Math.max(1, sim.cE0[c]) * 100) + '% of it left.';
      return 'Going to a ' + nm + ' carcass, ' + away(sim.cX[c], sim.cY[c]) + '.';
    }
    return 'Looking for a carcass it smelled.';
  }
  if (st === ECO.DRINK) {
    const th = Math.round(sim.aThirst[i] / 1.4 * 100);
    if (busy === 4) return 'Drinking. Thirst ' + th + '% and falling.';
    return 'Going to water, ' + away(sim.aTX[i], sim.aTY[i]) + '. Thirst ' + th + '%.';
  }
  if (st === ECO.GRAZE && sim.aIntent[i] === 22) {
    return SP[s2].key === 'fox' ? (sim.snowNow > 0.1 ? 'Mousing. It listens for voles under the snow and then dives in after them.' : 'Mousing. It listens for voles in the grass and then pounces.')
                                : 'Hunting squirrels and grouse because it can\'t find enough hares.';
  }
  if (st === ECO.GRAZE) {
    if (busy === 2) return 'Feeding.';
    return 'Walking to food, ' + away(sim.aTX[i], sim.aTY[i]) + '.';
  }
  if (st === ECO.WANDER) {
    const k = sim.aIntent ? sim.aIntent[i] : 0, m = sim.aMateT ? sim.aMateT[i] : -1;
    if (k === 2 && m >= 0 && sim.aAlive[m])
      return 'Heading for a ' + (sim.aSex[m] ? 'male' : 'female') + ' it heard calling, ' + away(sim.aX[m], sim.aY[m]) + '.';
    if (k === 3) return 'Following the smell of its own kind to find a mate.';
    if (k === 1) return 'Working a scent trail, ' + away(sim.aTX[i], sim.aTY[i]) + ' to the freshest of it.';
    if (k === 7) return 'Nose to the ground on a fresh trail.';
    if (k === 4) return 'Moving to better grazing, ' + away(sim.aTX[i], sim.aTY[i]) + '.';
    if (k === 5) return 'Nothing to eat here, so it\'s leaving to look somewhere else.';
    if (k === 6) return 'Heading back home.';
    if (k === 8) return 'Flying over to where the wolves are hunting. Ravens follow packs around to get at their kills.';
    if (k === 9) return 'Going back to sit on its eggs.';
    if (k === 10) return 'Taking food back to its chicks in the nest.';
    if (k === 11) return 'A young bird leaving the valley to find its own territory.';
    if (k === 12) return 'Chasing a bird that\'s carrying food so it can steal it.';
  }
  if (st === ECO.COURT) return 'Courting. Having babies will cost it ' +
      Math.round(spec.breedCost * 100) + '% of a full stomach.';
  if (st === ECO.FOLLOW) {
    const mum = sim.aMother[i];
    if (sim.isYoung(i) && mum >= 0 && sim.aAlive[mum]) return 'Following its mom around.';
    if (spec.key === 'wolf' && !sim.isYoung(i) && sim.aE[i] > spec.maxE * 0.7) {
      let pups = false;
      for (let q = 0; q <= sim.hiIndex && !pups; q++)
        if (sim.aAlive[q] && sim.aSp[q] === sim.aSp[i] && sim.aPack[q] === sim.aPack[i] && sim.aPack[i] >= 0 && sim.isYoung(q) && sim.aAge[q] < sim.cfg.ticksPerDay * 50) pups = true;
      if (pups) return 'Bringing food back to the pups at the den.';
    }
    if (spec.key === 'wolf' && sim.isYoung(i)) return 'Staying at the den while the rest of the pack hunts.';
    return 'Catching back up with the others.';
  }
  if (st === ECO.DEFEND) {
    const t = sim.aTarget[i];
    const who = t >= 0 && sim.aAlive[t] ? 'a ' + SP[sim.aSp[t]].name.toLowerCase() : 'whatever is coming';
    let calf = false;
    for (let q = 0; q <= sim.hiIndex && !calf; q++) if (sim.aAlive[q] && sim.aMother[q] === i && sim.isYoung(q)) calf = true;
    if (sim.aBayT && sim.aBayT[i] > 0 && !calf) return 'Standing its ground. It turned around to face ' + who + ' instead of running. Hunters usually give up on a moose that does this.';
    return 'Standing over its babies and striking at ' + who + '.';
  }
  if (st === ECO.EVICT) return 'Chasing a rival off its territory.';
  if (st === ECO.FOLLOW && sim.aDenX && sim.aDenX[i] >= 0 && Math.abs(sim.aTX[i] - sim.aDenX[i]) < 0.5) return SP[s2].key === 'beaver' ? 'Heading back to the lodge to nurse her kits.' : 'Heading back to the den to nurse her kits.';
  if (st === ECO.FOLLOW && sim.inDen && sim.inDen(i)) return 'Going back in the den.';
  if (st === ECO.FOLLOW && (sim.aIntent[i] === 20 || sim.aIntent[i] === 21)) {
    const yard = sim.aIntent[i] === 20, tx = yard ? sim.aYardX[i] : sim.aSumX[i], ty = yard ? sim.aYardY[i] : sim.aSumY[i];
    return (yard ? 'Migrating to its winter yard, ' : 'Migrating back to its summer range, ') + away(tx, ty) + '. It takes the same route every year.';
  }
  if (st === ECO.GROOM) return 'Grooming. Nothing else to do right now.';
  if (sim.aMark[i] === 8) return 'Playing with another young one.';
  if (sim.aMark[i] === 12) return 'Thirsty and doesn\'t know where any water is, so it\'s out looking.';
  if (sim.aMark[i] === 11) return 'Standing up on its back legs to see what that was.';
  if (sim.aMark[i] === 10) return 'Bouncing stiff-legged (stotting) to show the hunter it\'s wasting its time.';
  if (sim.aMark[i] === 9) return 'Howling to call the pack over.';
  if (st === ECO.CARRY) return 'Taking its catch up to a perch to eat.';
  if (st === ECO.WARY) {
    const t = sim.aTarget[i];
    return 'Has ' + (t >= 0 && sim.aAlive[t] ? 'a ' + SP[sim.aSp[t]].name.toLowerCase() : 'something')
         + ' nearby and is keeping its distance.';
  }
  if (st === ECO.REST) {
    if (sim.paralysed && sim.paralysed(i)) return 'Down. Its back is broken and it can only drag itself with its front legs.';
    if (sim.aIntent[i] === 9) return 'Sitting on its eggs in the nest.';
    if (sim.aIntent[i] === 10) return 'At the nest tearing up food for its chicks.';
    if (sim.isYoung(i) && SP[s2].hides) return 'Lying flat and still where its mom left it.';
    if (sim.denned && sim.denned(i)) return 'Asleep in its den under the snow. It won\'t eat, drink or come out until April.';
    if (SP[s2].winterSleep && sim.inDen && sim.inDen(i)) return 'Born in the den this winter. It drinks milk while its mom sleeps.';
    if (sim.inDen && sim.inDen(i)) return SP[s2].key === 'beaver' ? 'In the lodge, waiting for its mother.' : 'In the den, waiting for its mother.';
    return sim.aDigest[i] > 0 ? 'Lying down while it digests.' : 'Resting. It\'s not the time of day it usually comes out.';
  }
  if (sim.aIntent[i] === 24) return 'Heading for its winter den, ' + away(sim.aTX[i], sim.aTY[i]) + '.';
  if (sim.aTX[i] >= 0) return 'Crossing country, ' + away(sim.aTX[i], sim.aTY[i]) + '.';
  return 'Wandering around, nothing in sight.';
}

let pickedC = -1;
function carcCard() {
  const c = pickedC, TPD = sim.cfg.ticksPerDay, spc = SP[sim.cSp[c]];
  const frac = sim.cE[c] / Math.max(1, sim.cE0[c]);
  const stage = frac > 0.78 ? 'fresh' : frac > 0.56 ? 'bloating, starting to get eaten' : frac > 0.36 ? 'opened up, most of the meat gone' :
                frac > 0.2 ? 'bones with meat still on them' : frac > 0.09 ? 'picked clean' : 'bones, weathering';
  const L = sim.cDead[c] > 0 ? sim.lineage(sim.cDead[c]) : null;
  const K = sim.cKiller[c] > 0 ? sim.lineage(sim.cKiller[c]) : null;
  const cause = sim.cCause[c] === 'killed' || (!sim.cCause[c] && K) ? 'killed by ' + (K ? an(SP[K.sp].name.toLowerCase()) + ' (' + famTag(sim.cKiller[c]) + ')' : 'a hunter') :
                sim.cCause[c] === 'starved' ? 'starved' : sim.cCause[c] === 'old' ? 'died of old age' : sim.cCause[c] || 'unknown (leftovers from a hunter)';
  const eaters = {};
  for (let i = 0; i <= sim.hiIndex; i++) if (sim.aAlive[i] && sim.aCarc[i] === c && sim.aState[i] === ECO.SCAVENGE) { const k = SP[sim.aSp[i]].name; eaters[k] = (eaters[k] || 0) + 1; }
  const eat = Object.keys(eaters).map(function (k) { return eaters[k] + ' ' + (eaters[k] > 1 ? plural(k.toLowerCase()) : k.toLowerCase()); }).join(', ');
  const age = sim.tick - sim.cBorn[c];
  let h = '<div class="nm">Carcass \u00b7 ' + spc.name + (L ? ' <span class="tag">' + famTag(sim.cDead[c]) + '</span>' : '') + '</div>';
  h += '<div class="doing">' + cap1s(stage) + '</div>';
  h += '<div class="meta">' + (eat ? 'Being eaten now by ' + eat + '.' : 'Nothing eating it right now.') + '</div>';
  h += '<div class="hd">what happened</div>';
  const f = function (k, v) { h += '<div class="fact"><span>' + k + '</span><b>' + v + '</b></div>'; };
  f('cause', cause);
  f('lying here', ageText(age));
  if (L) { f('was', (L.sex ? 'male' : 'female') + ', aged ' + ageText(Math.max(0, (L.died >= 0 ? L.died : sim.tick) - L.born))); f('young it left', String(L.kids)); }
  f('size', (sim.cSize[c] < 0.8 ? 'young animal' : 'grown animal'));
  f('meat left', Math.round(Math.max(0, frac - 0.08) / 0.92 * 100) + '%');
  f('feeds', Math.round(Math.max(0, sim.cE[c] - sim.cE0[c] * 0.08)) + ' energy more');
  h += '<p class="meta">Ravens usually find a carcass first, often within an hour, and then foxes, eagles, wolves and bears show up. In summer it rots in a few days, but in winter it can last for weeks, and the bones stick around even longer.</p>';
  insp.innerHTML = h;
  if (L) {
    const b = document.createElement('button'); b.className = 'fbtn'; b.textContent = 'Family tree';
    b.onclick = function () { openFamily(sim.cDead[c]); };
    insp.appendChild(b);
  }
  insp.hidden = false;
}
function cap1s(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function an(w) { return (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w; }
function updateInspector() {
  if (picked < 0 && pickedC >= 0) { if (sim.cAlive[pickedC]) { carcCard(); return; } pickedC = -1; }
  if (picked < 0 || !sim.aAlive[picked]) { insp.hidden = true; picked = -1; follow = false; return; }
  const i = picked, s = sim.aSp[i], spec = sim.species[s], TPD = sim.cfg.ticksPerDay;
  const days = function (t) { return t / TPD; };
  const d1 = function (v) { return v < 10 ? v.toFixed(1) : String(Math.round(v)); };

  const e = Math.max(0, sim.aE[i]) / spec.maxE;
  const th = Math.max(0, Math.min(1, 1 - sim.aThirst[i] / 1.4));
  const st = Math.max(0, Math.min(1, sim.aStam[i]));
  const lifeF = Math.min(1, sim.aAge[i] / spec.lifespan);
  const stage = sim.lifeStage(i);

  const eats = [];
  if (spec.eats.grass) eats.push(spec.aquatic ? 'algae' : 'grass');
  if (spec.eats.berries) eats.push('berries');
  for (const p of spec.prey) eats.push(sim.plural(SP[p]));
  if (spec.eats.carrion) eats.push('carrion');
  const hunted = [];
  for (let p = 0; p < NSP; p++) if (SP[p].prey.indexOf(s) >= 0) hunted.push(sim.plural(SP[p]));
  const homes = (spec.home || []).map(function (t) { return ECO.TERRAIN_NAMES[t]; });

  insp.hidden = false; insp.innerHTML = '';
  const add = function (el) { insp.appendChild(el); return el; };
  const div = function (cls, txt) {
    const d = document.createElement('div'); d.className = cls || '';
    if (txt !== undefined) d.textContent = txt;
    return d;
  };
  const fact = function (k, v) {
    const f = div('fact'); f.appendChild(div('', k));
    const b = document.createElement('b'); b.textContent = v; f.appendChild(b);
    return f;
  };

  const nm = div('nm');
  const src = ICONN[spec.key], sc = Math.min(2, 26 / Math.max(src.width, src.height));
  const ic = document.createElement('canvas');
  ic.width = Math.round(src.width * sc); ic.height = Math.round(src.height * sc);
  const icg = ic.getContext('2d');
  icg.imageSmoothingEnabled = false;
  icg.drawImage(src, 0, 0, ic.width, ic.height);
  nm.append(ic, document.createTextNode(spec.name));
  const tg = document.createElement('span'); tg.className = 'tag'; tg.textContent = tagOf(i);
  nm.appendChild(tg);
  const sexName = { deer: ['doe', 'buck'], moose: ['cow', 'bull'], wolf: ['she-wolf', 'dog wolf'],
                    fox: ['vixen', 'dog fox'], bear: ['sow', 'boar'] }[spec.key];
  const sx = sim.aSex[i];
  const sexWord = sexName ? sexName[sx] : (sx ? 'male' : 'female');
  const yg = document.createElement('span'); yg.className = 'yg';
  yg.textContent = stage + ' \u00b7 ' + sexWord;
  nm.appendChild(yg);
  add(nm);

  const doing = div('doing', sim.stateLabel(i) + (sim.aPreg[i] > 0 ? ' \u00b7 expecting' : ''));
  add(doing);
  add(div('meta', whyLine(i, spec)));
  if (spec.field && sim.hareTotal) {
    const dh = sim.hareDensity();
    add(div('meta', 'One of about ' + Math.round(sim.hareTotal()).toLocaleString() + ' hares in the valley, or ' + dh.toFixed(dh < 0.1 ? 2 : 1) +
        ' per hectare of bush. ' + (dh > 1.4 ? 'That\u2019s a boom year.' : dh > 0.6 ? 'That\u2019s a good year for hares.' : dh > 0.25 ? 'That\u2019s about average.' : 'That\u2019s a bad year for hares.')));
  }

  const bars = div('bars');
  const meter = function (label, frac, colour, note) {
    const l = div('blab');
    l.innerHTML = '<span>' + label + '</span><span>' + (note || (frac * 100).toFixed(0) + '%') + '</span>';
    bars.append(l, bar(frac, colour));
  };
  const hp = sim.health(i);
  const food = Math.min(1, e * 2), water = spec.thirst > 0 ? Math.min(1, th * 2) : 1, wound = 1 - sim.aHurt[i];
  const worm = (spec.key === 'moose' && sim.aWorm && sim.aWorm[i] > 0.3) ? Math.max(0, 1 - (sim.aWorm[i] - 0.3) / 0.72) : 1;
  const lowest = [[food, 'hunger'], [water, 'thirst'], [wound, 'wounds'], [worm, 'brainworm']]
    .sort(function (a, b) { return a[0] - b[0]; })[0][1];
  meter('health', hp, hp > 0.55 ? '#8cc455' : hp > 0.28 ? '#ffd54a' : '#e8705c',
        Math.round(hp * 100) + '%' + (hp < 0.95 ? ' \u00b7 held down by ' + lowest : ''));
  if (sim.aGut && SP[sim.aSp[i]] && sim.species[sim.aSp[i]].gutCap) {
    const gf = Math.min(1, sim.aGut[i] / sim.species[sim.aSp[i]].gutCap);
    meter('hunger', gf, gf < 0.12 ? '#e8705c' : gf < 0.4 ? '#f0c04a' : '#d79a5a',
          gf < 0.05 ? (sim.denned && sim.denned(i) ? 'in its den, won\'t eat till spring' :
                       sim.species[sim.aSp[i]].prey.length && sim.species[sim.aSp[i]].key !== 'fox' && sim.aE[i] > sim.species[sim.aSp[i]].maxE * 0.5 ? 'empty, living off its fat till it kills again' :
                       'stomach empty, hungry') : gf < 0.35 ? 'peckish' : gf < 0.8 ? 'fed' : gf < 1 ? 'full' : 'gorged, digesting');
  }
  if (spec.thirst > 0) meter('hydration', th, th < 0.3 ? '#e8705c' : '#5fa8c8',
        th < 0.15 ? 'really dehydrated, getting weak' : th < 0.3 ? 'thirsty, slow to catch its breath' : th < 0.6 ? 'thirsty' : 'watered');
  meter('stamina', st, st < 0.3 ? '#e8705c' : '#c3a6e8', st < 0.08 ? 'out of breath, has to stop' : st < 0.3 ? 'tiring' : st < 0.7 ? 'breathing hard' : 'fresh');
  meter('fat', e, e < 0.3 ? '#e8705c' : e < 0.6 ? '#f0c04a' : '#8cc455', e < 0.15 ? 'starving' : e < 0.3 ? 'thin' : e < 0.6 ? 'lean' : e < 0.85 ? 'in good condition' : 'fat');
  if (sim.aMange && sim.aMange[i] > 0)
    meter('mange', sim.aMange[i], '#c99a86', sim.aMange[i] > 0.65 ? 'bad, it\'s losing heat' : sim.aMange[i] > 0.3 ? 'spreading' : 'a few bare patches');
  if (sim.aTicks && sim.aTicks[i] > 0.02)
    meter('ticks', sim.aTicks[i], '#9a8f84', sim.aTicks[i] > 0.7 ? 'tens of thousands' : sim.aTicks[i] > 0.35 ? 'heavy' : 'a few thousand');
  if (sim.aWorm && sim.aWorm[i] > 0)
    meter('brainworm', spec.key === 'moose' ? sim.aWorm[i] : 0.05, '#b6d36a', spec.key !== 'moose' ? 'carrying it, but it doesn\'t hurt deer' :
          sim.aWorm[i] < 0.3 ? 'larvae in its spine, no symptoms yet' :
          (sim.aWormDose && sim.aWormDose[i] < 0) ? 'getting over it' :
          sim.aWorm[i] >= 0.85 ? 'down and can\'t get up' :
          sim.aWorm[i] > 0.6 ? 'walking in circles, weak back legs' :
          (sim.aWormDose && sim.aWormDose[i] < 0.45) ? 'mild case, wobbly but should be okay' : 'stumbling, head to one side');
  else if (spec.key === 'moose' && sim.aImmune && (sim.aImmune[i] & 16)) meter('brainworm', 0, '#b6d36a', 'had a mild case and is immune now');
  if (sim.aTula && sim.aTula[i] > 0)
    meter('tularemia', Math.min(1, sim.aTula[i] / 8), '#b6d36a', 'day ' + Math.ceil(sim.aTula[i]) + ' (most don\'t survive it)');
  else if (sim.aImmune && (sim.aImmune[i] & 8)) meter('tularemia', 0, '#b6d36a', 'survived it, now immune');

  const fright = Math.max(0, Math.min(1, sim.aStress[i]));
  meter('nerves', fright, fright > 0.5 ? '#e8705c' : '#8f8fb8',
        fright < 0.08 ? 'settled' : fright < 0.4 ? 'uneasy' : fright < 0.75 ? 'frightened' : 'panicking');
  if (sim.aHurt[i] > 0) {
    meter('wound', sim.aHurt[i], '#d1544a',
          sim.aHurtKind[i] === 2 ? 'broken leg \u00b7 won\'t heal' :
          (sim.aHurt[i] > 0.6 ? 'badly hurt' : sim.aHurt[i] > 0.25 ? 'hurt' : 'scratched') + ' \u00b7 healing');
  }
  if (sim.aWear) {
    const body = sim.bodyAge(i), cal = sim.aAge[i] / spec.lifespan;
    const pace = cal > 0.02 ? body / cal : sim.aAgeRate[i];
    const expect = spec.lifespan * 0.95 / Math.max(0.5, pace);
    const ahead = body - cal;
    meter('life', Math.min(1, body / 0.95), '#d9b06a', ageText(sim.aAge[i]) + ' of ~' + spanText(expect) +
      (Math.abs(ahead) * spec.lifespan > spec.lifespan * 0.04 ? (ahead > 0 ? ' \u00b7 body older' : ' \u00b7 body younger') : ''));
  } else meter('life', lifeF, '#d9b06a', ageText(sim.aAge[i]) + ' of ~' + spanText(spec.lifespan));
  add(bars);

  if (sim.aInj) {
    const b = i * sim.INJ, side = sim.aInjSide[i], lr = (side & 1) ? 'right' : 'left', fh = SP[sim.aSp[i]].flies ? '' : (side & 2) ? 'hind' : 'front';
    const lines = [];
    const v = function (q) { return sim.aInj[b + q]; };
    if (v(0) > 0.04) lines.push(v(0) >= 0.55 ? 'broken ' + lr + (fh ? ' ' + fh : '') + ' leg, can barely ' + (fh ? 'run' : 'walk') : (sim.aCond && sim.aCond[i * 5 + 1] > 0 && v(0) <= 0.56 ? 'malformed ' + lr + (fh ? ' ' + fh : '') + ' leg, from birth' : 'sprained ' + lr + (fh ? ' ' + fh : '') + ' leg, limping'));
    const open = function (q) { return !sim.aOpen || (sim.aOpen[i] & (1 << q)); };
    if (v(1) > 0.04) lines.push(open(1) ? (v(1) > 0.5 ? 'hamstring torn, hind end drags' : 'bitten in the hindquarters') : (v(1) > 0.5 ? 'hip badly bruised, hind end drags' : 'bruised hindquarters'));
    if (v(2) > 0.04) lines.push(open(2) ? (v(2) > 0.5 ? 'deep wound to the throat' : 'neck wound') : (v(2) > 0.5 ? 'neck wrenched, head carried low' : 'stiff neck'));
    if (v(3) > 0.04) lines.push(open(3) ? (v(3) > 0.55 ? 'broken ribs, flank torn open' : 'gash along the ribs') : (v(3) > 0.55 ? 'broken ribs, no outside wound' : 'bruised ribs'));
    if (v(4) > 0.04) lines.push(v(4) >= 0.6 ? 'back broken, hind legs paralysed' : 'hurt its back');
    if (v(5) > 0.04) lines.push(v(5) >= 0.55 ? 'broken jaw, can hardly eat' : 'blow to the head');
    if (v(6) > 0.04) lines.push(v(6) >= 0.5 ? 'lost an eye' : 'injured eye');
    const bl = sim.aBleed[i], blood = sim.aBlood[i];
    if (bl > 0.6) lines.push('bleeding from an artery, minutes to live unless it stops');
    else if (bl > 0.05) lines.push('bleeding');
    if (blood < 0.95) lines.push('lost ' + Math.round((1 - blood) * 100) + '% of its blood');
    if (sim.aInfect[i] > 0.05) lines.push(sim.aInfect[i] > 0.6 ? 'wound badly infected' : 'wound infected');
    if (lines.length) {
      add(div('hd', 'injuries'));
      const dm = damageMap(i, spec);
      if (dm) add(dm);
      lines.forEach(function (t) { const d = div('fact'); d.innerHTML = '<span style="color:#e88a7c">' + t + '</span>'; add(d); });
    }
  }

  add(div('hd', 'since the world began'));
  if (spec.prey.length)
    add(fact('hunted down', sim.aKills[i] + (sim.aTries[i] ? ' of ' + sim.aTries[i] + ' rushes' : '')));
  add(fact('fed', sim.aMeals[i] + (sim.aMeals[i] === 1 ? ' time' : ' times')));
  add(fact('young raised', String(sim.aKids[i])));
  add(fact('ground covered', Math.round(sim.aDist[i]) + ' tiles'));
  const mates = sim.companions(i);
  const kin = spec.social === 'pack' ? 'pack' : spec.social === 'herd' ? 'herd'
            : spec.social === 'school' ? 'school' : spec.social === 'flock' ? 'flock' : null;
  add(fact('travelling', mates === 0 ? 'alone'
    : 'with ' + mates + (kin ? ' of its ' + kin : ' others')));
  add(fact('standing in', sim.terrainName(sim.aX[i], sim.aY[i])));
  if (sim.snowNow > 0.02 && !spec.flies && !spec.aquatic) {
    const dep = Math.round(sim.snowAt(sim.aX[i], sim.aY[i]) * 100), sk = sim.sinkOf(i);
    add(fact('snow here', dep + ' cm' + (sk > 0.8 ? ', up to its belly' : sk > 0.45 ? ', floundering' : sk > 0.15 ? ', slowing it' : ', running on top')));
  }
  if (spec.migrate && sim.aMig) {
    if (!sim.aMig[i]) add(fact('winters', 'stays in the same area all year'));
    else {
      const d = Math.round(Math.hypot(sim.aYardX[i] - sim.aSumX[i], sim.aYardY[i] - sim.aSumY[i]));
      const ph = ['on its summer range', 'migrating to its yard', 'in its winter yard', 'migrating back'][sim.aMigPh[i]];
      add(fact('winters', 'migrates ' + d + ' tiles \u00b7 ' + ph));
    }
  }
  if (spec.thirst > 0) {
    if (sim.aWatX[i] >= 0) {
      const wd = Math.round(Math.hypot(sim.aWatX[i] - sim.aX[i], sim.aWatY[i] - sim.aY[i]));
      add(fact('water it knows of', wd + (wd === 1 ? ' tile away' : ' tiles away')));
    } else add(fact('water it knows of', 'none found yet'));
  }
  if (sim.aPreg[i] > 0) add(fact('carrying', 'young, due soon'));
  const pk = sim.aPack[i];
  if (spec.social === 'pack' && pk >= 0) {
    add(fact('pack', sim.packName(pk) + ' of ' + sim.packSize(pk)));
    const rw = rankWord(i);
    if (rw) add(fact('rank in it', rw));
  } else if (spec.social === 'pack') {
    add(fact('pack', 'none, it\'s a lone wolf'));
  } else if (pk >= 0 && spec.terr > 0) {
    add(fact('family', 'paired up, holding a territory'));
  }
  const mum2 = sim.aMother[i], sire = sim.aSire[i];
  if (mum2 >= 0 && sim.aAlive[mum2]) add(fact('mother', tagOf(mum2)));
  if (sire >= 0 && sim.aAlive[sire]) add(fact('father', tagOf(sire)));
  if (sim.aKids[i] > 0) add(fact('young it has had', String(sim.aKids[i])));
  if (spec.terr > 0) {
    add(fact('ground it holds', sim.aHomeX[i] >= 0
      ? Math.round(spec.terr) + ' tiles across' : 'none yet'));
  }
  const mum = sim.aMother[i];
  if (stage !== 'adult' && stage !== 'old' && mum >= 0 && sim.aAlive[mum])
    add(fact('mother', 'still with it'));

  add(div('hd', 'how it compares'));
  const GM = sim.geneMeans, gs = [sim.gSpeed, sim.gSense, sim.gStam, sim.gSize, sim.gBold, sim.gCoat];
  for (let g = 0; g < gs.length; g++) {
    const mine = gs[g][i], avg = GM[s * 6 + g] || 1;
    const pct = Math.round((mine / avg - 1) * 100);
    const f = add(fact(sim.GENE_NAMES[g], (pct === 0 ? 'as its kind' :
        (pct > 0 ? '+' : '') + pct + '% ' + (pct > 0 ? 'above' : 'below'))));
    const bar = document.createElement('span');
    bar.style.cssText = 'flex:1;align-self:center;height:5px;margin:0 8px;position:relative;background:rgba(255,255,255,.08);border-radius:2px;min-width:40px';
    const mid = document.createElement('span');
    mid.style.cssText = 'position:absolute;left:50%;top:-2px;width:1px;height:9px;background:rgba(242,236,220,.5)';
    const fill = document.createElement('span');
    const fw = Math.min(50, Math.abs(pct) * 2);
    fill.style.cssText = 'position:absolute;top:0;height:5px;border-radius:2px;width:' + fw + '%;' +
      (pct >= 0 ? 'left:50%;background:#8cc455' : 'right:50%;background:#e8705c');
    bar.append(fill, mid);
    f.insertBefore(bar, f.lastChild);
  }

  if (sim.aCond && spec.key !== 'grasshopper') {
    add(div('hd', 'genes'));
    const any = condLines(i);
    add(fact('shows', any.length ? any.map(function (c) { return c.name + ' (' + c.sev + ')'; }).join(', ') : 'no defects'));
    any.forEach(function (c) {
      const p = document.createElement('p'); p.className = 'meta condnote'; p.textContent = c.what + ' ' + c.why;
      add(p);
    });
    const carries = [];
    for (let c = 0; c < 5; c++) {
      if (sim.aCond[i * 5 + c] > 0 || (spec.aquatic && c === 1)) continue;
      const rk = geneRisk(i, c)[0];
      if (rk !== 'low') carries.push(sim.COND_INFO[c].name + (rk === 'some' ? '' : ' (' + rk + ' risk)'));
    }
    let hid = 0;
    for (let l = 30; l < 46; l++) if (sim.locusCopies(i, l) === 1) hid++;
    add(fact('could pass on', carries.length ? carries.join(', ') : 'nothing notable'));
    const H = sim.aGLoad[i];
    add(fact('hidden harmful genes', hid + ' single' + (H ? ', ' + H + ' doubled (weakens it)' : '')));
    const coat = [];
    if (sim.genoHas(i, 2)) coat.push('leucistic (pale)');
    else if (sim.genoCopies(i, 2) === 1) coat.push('carries leucism');
    if (spec.key === 'wolf') coat.push(sim.genoCopies(i, 3) ? 'black' : 'grey');
    add(fact('coat', coat.length ? coat.join(', ') : 'normal'));
    const F = sim.aF[i];
    add(fact('parents related', F > 0.001 ? fText(F) + ' (F ' + F.toFixed(2) + ')' : 'no'));
  }
  if (sim.hapBit && spec.key !== 'grasshopper') {
    const btn = document.createElement('button');
    btn.textContent = genesOpen ? 'Hide how its genes work' : 'How its genes work';
    btn.style.cssText = 'margin:6px 0 2px;width:100%';
    btn.onclick = function () { genesOpen = !genesOpen; updateInspector(); };
    add(btn);
    if (genesOpen) add(geneDeep(i, spec));
  }

  add(div('hd', 'the ' + spec.name.toLowerCase()));
  add(fact('walks / runs', d1(spec.walk) + ' / ' + d1(spec.run) + ' tiles a sec'));
  add(fact('sees', Math.round(spec.vision) + ' tiles' + (spec.notice ? ' \u00b7 noticed at ' + d1(spec.notice) : '')));
  add(fact('grown at', spanText(spec.mature)));
  add(fact('carries young', spanText(spec.gestation)));
  add(fact('breeds in', (spec.breed || []).map(function (b) { return ECO.SEASON_NAMES[b].toLowerCase(); }).join(', ') || 'any season'));
  add(fact('litter', spec.litter[0] === spec.litter[1] ? String(spec.litter[0])
            : spec.litter[0] + '\u2013' + spec.litter[1]));
  if (spec.group > 0) add(fact('lives in', kin + 's of about ' + spec.group));
  else add(fact('lives', 'alone'));
  if (homes.length) add(fact('belongs to', homes.join(', ')));
  if (spec.winterSleep) add(fact('winter', 'sleeps through it'));
  add(fact('eats', eats.join(', ')));
  add(fact('hunted by', hunted.length ? hunted.join(', ') : 'nothing'));

  const row = div('row');
  const fb = document.createElement('button');
  fb.textContent = follow ? 'Following' : 'Follow';
  fb.className = follow ? 'on' : '';
  fb.onclick = function () { follow = !follow; updateInspector(); };
  const ab = document.createElement('button');
  ab.textContent = 'Family tree';
  ab.title = 'Its family tree, with every relative\'s traits';
  ab.onclick = function () { openFamily(sim.aId[i]); };
  const cb = document.createElement('button');
  cb.textContent = 'Close';
  cb.onclick = function () { picked = -1; follow = false; insp.hidden = true; };
  row.append(fb, ab, cb);
  add(row);
}

function screenToWorld(clientX, clientY) {
  const r = world.getBoundingClientRect();
  return { x: (camX + (clientX - r.left) / r.width * viewW()) / TILE,
           y: (camY + (clientY - r.top) / r.height * viewH()) / TILE };
}
let down = false, moved = false, lastX = 0, lastY = 0, pointers = new Map(), pinchDist = 0;
world.addEventListener('pointerdown', function (e) {
  world.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const p = Array.from(pointers.values());
    pinchDist = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
  }
  down = true; moved = false; lastX = e.clientX; lastY = e.clientY;
  world.classList.add('drag');
});
world.addEventListener('pointermove', function (e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const p = Array.from(pointers.values());
    const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
    if (pinchDist && Math.abs(d - pinchDist) > 36) { setZoom(zoom + (d > pinchDist ? 1 : -1)); pinchDist = d; }
    moved = true; return;
  }
  if (!down) return;
  const r = world.getBoundingClientRect();
  const scale = r.width / viewW();
  const dx = (e.clientX - lastX) / scale, dy = (e.clientY - lastY) / scale;
  if (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY) > 3) moved = true;
  if (moved) { camX -= dx; camY -= dy; follow = false; clampCam(); }
  lastX = e.clientX; lastY = e.clientY;
});
function endPointer(e) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDist = 0;
  if (!down) return;
  down = false; world.classList.remove('drag');
  if (moved) return;
  const w = screenToWorld(e.clientX, e.clientY);
  let best = -1, bd = 2.2;
  for (let i = 0; i < sim.MAX; i++) {
    if (!sim.aAlive[i] || hidden[sim.aSp[i]] || (sim.aAway && sim.aAway[i] > 0)) continue;
    const d = Math.hypot(sim.aX[i] - w.x, sim.aY[i] - w.y);
    if (d < bd) { bd = d; best = i; }
  }
  if (SPK_RABBIT >= 0 && !hidden[SPK_RABBIT] && sim.promoteHare) {
    let bk = -1, kd = Math.min(bd, 1.6);
    for (let k = 0; k < CR.n; k++) {
      if (CR.a[k] < 0.5) continue;
      const d = Math.hypot(CR.x[k] - w.x, CR.y[k] - 0.2 - w.y);
      if (d < kd) { kd = d; bk = k; }
    }
    if (bk >= 0) {
      const ni = sim.promoteHare(CR.x[bk], CR.y[bk]);
      if (ni >= 0) { crowdDrop(bk); best = ni; }
    }
  }
  picked = best; pickedC = -1;
  if (best < 0) {
    let bc = -1, cd = 1.6;
    for (let c = 0; c < sim.CMAX; c++) {
      if (!sim.cAlive[c]) continue;
      const d = Math.hypot(sim.cX[c] - w.x, sim.cY[c] - w.y);
      if (d < cd) { cd = d; bc = c; }
    }
    pickedC = bc;
  }
  if (best >= 0) { document.getElementById('hint').style.display = 'none'; follow = true; }
  updateInspector();
}
world.addEventListener('pointerup', endPointer);
world.addEventListener('pointercancel', endPointer);
world.addEventListener('wheel', function (e) {
  e.preventDefault();
  setZoom(zoom + (e.deltaY < 0 ? 1 : -1));
}, { passive: false });

function setZoom(z) {
  const nz = Math.max(1, Math.min(4, z));
  if (nz === zoom) return;
  const cx = camX + viewW() / 2, cy = camY + viewH() / 2;
  zoom = nz; resizeCanvas();
  camX = cx - viewW() / 2; camY = cy - viewH() / 2;
  clampCam();
}
mini.addEventListener('pointerdown', function (e) {
  const r = mini.getBoundingClientRect();
  camX = ((e.clientX - r.left) / r.width) * WPX - viewW() / 2;
  camY = ((e.clientY - r.top) / r.height) * HPX - viewH() / 2;
  follow = false; clampCam();
});

const panel = document.getElementById('panel'), ptitle = document.getElementById('ptitle');
const sections = Array.from(document.querySelectorAll('#pbody section'));
const pbuttons = Array.from(document.querySelectorAll('[data-panel]'));
const TITLES = { guide: 'Guide', species: 'All the animals',
                 chart: 'Populations over time', web: 'Who eats who', log: 'What\'s been happening',
                 family: 'Ancestry', evo: 'Evolution', exp: 'Experiments and checks' };
let openPanel = null;
function placePanel() {
  if (!panel || panel.hidden) return;
  if (window.innerWidth <= 780) { panel.style.top = ''; return; }
  const bar = document.getElementById('topbar');
  panel.style.top = (bar.offsetTop + bar.offsetHeight + 8) + 'px';
}
const NB = ['species', 'chart', 'evo', 'web', 'log'];
let nbLast = 'species';
const nbBtn = document.getElementById('nbbtn'), ptabs = document.getElementById('ptabs');
const moreMenu = document.getElementById('moremenu');
function showPanel(name, keep) {
  moreMenu.hidden = true;
  if (openPanel === name) { if (!keep) closePanel(); return; }
  closeFinder();
  openPanel = name; panel.hidden = false; panel.classList.add('open');
  placePanel();
  ptitle.textContent = TITLES[name];
  sections.forEach(function (sec) { sec.hidden = sec.dataset.p !== name; });
  pbuttons.forEach(function (b) { b.classList.toggle('on', b.dataset.panel === name); });
  document.getElementById('pbody').scrollTop = 0;
  if (name === 'species') buildSpecies();
  if (name === 'chart') { drawGraph(); updateLegend(); }
  if (name === 'web') drawWeb();
  if (name === 'log') { feedLen = -1; updateFeed(); }
  if (name === 'family') drawFamily();
  if (name === 'evo') drawEvo();
  const nb = NB.indexOf(name) >= 0;
  ptabs.hidden = !nb; nbBtn.classList.toggle('on', nb);
  if (nb) nbLast = name;
  panel.classList.toggle('wide', name === 'exp');
  if (name === 'exp') drawExp();
}
function closePanel() {
  openPanel = null; panel.hidden = true; panel.classList.remove('open');
  pbuttons.forEach(function (b) { b.classList.remove('on'); });
  nbBtn.classList.remove('on');
}
pbuttons.forEach(function (b) { b.onclick = function () { showPanel(b.dataset.panel, b.parentNode === ptabs); }; });
nbBtn.onclick = function () { if (NB.indexOf(openPanel) >= 0) closePanel(); else showPanel(nbLast); };
document.getElementById('morebtn').onclick = function () { moreMenu.hidden = !moreMenu.hidden; };
document.addEventListener('pointerdown', function (e) { if (!e.target.closest('.more')) moreMenu.hidden = true; });
document.getElementById('pclose').onclick = closePanel;
const playBtn = document.getElementById('play');
playBtn.onclick = function () { running = !running; playBtn.textContent = running ? 'Pause' : 'Play'; };
const SPEEDS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024], spdBtn = document.getElementById('spd');
spdBtn.onclick = function () {
  speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  spdBtn.innerHTML = speed + '&times;';
};
document.getElementById('zin').onclick = function () { setZoom(zoom + 1); };
document.getElementById('zout').onclick = function () { setZoom(zoom - 1); };
function lookAt(wx, wy) {
  follow = false;
  camX = wx * TILE - viewW() / 2;
  camY = wy * TILE - viewH() / 2;
  clampCam();
}
function wxWord() {
  const k = sim.wxKind || 0, w = sim.wxInt || 0;
  if (k === 2) return w > 0.65 ? 'heavy rain' : w > 0.35 ? 'rain' : 'drizzle';
  if (k === 3) return w > 0.65 ? 'heavy snow' : w > 0.35 ? 'snowing' : 'light snow';
  if (k === 4) return 'fog';
  if (k === 1) return 'overcast';
  return 'clear';
}
function flash(msg) {
  const hint = document.getElementById('hint');
  hint.textContent = msg; hint.style.display = ''; hintT = 0;
}
function inWinterCoat(i, key) {
  if (!WINTER_COATS[key]) return false;
  const se = sim.season(), ph = sim.seasonPhase(), own = (sim.aId[i] % 97) / 97;
  if (se === 2) return ph > 0.45 && own < (ph - 0.45) / 0.45;
  if (se === 3) return ph < 0.70 || own > (ph - 0.70) / 0.30;
  if (se === 0) return ph < 0.10 && own > ph / 0.10;
  return false;
}

function waterAt(px, py) {
  const tx = px < 0 ? 0 : px > sim.W - 1 ? sim.W - 1 : px | 0;
  const ty = py < 0 ? 0 : py > sim.H - 1 ? sim.H - 1 : py | 0;
  return sim.terrain[ty * sim.W + tx] === ECO.WATER;
}

const FINDS = [
  { name: 'A sick animal', pick: function (i) {
      const m = sim.aMange[i], t = sim.aTicks[i], w = sim.aWorm[i], tu = sim.aTula[i];
      const k = SP[sim.aSp[i]].key;
      if (tu > 0) return 20 + tu;
      if (k === 'moose' && w > 0.2) return 18 + w * 10;
      if (m > 0.2) return 14 + m * 10;
      if (k === 'moose' && t > 0.5) return 10 + t * 10;
      return 0; } },
  { name: 'A hunt in progress', pick: function (i) {
      if (sim.aState[i] !== ECO.HUNT) return 0;
      const t = sim.aTarget[i];
      if (t < 0 || !sim.aAlive[t]) return 0;
      return 10 + SP[sim.aSp[t]].bodyE * 0.01; } },
  { name: 'A pack together', pick: function (i) {
      if (SP[sim.aSp[i]].social !== 'pack' || sim.aPack[i] < 0) return 0;
      return sim.packSize(sim.aPack[i]) >= 3 ? sim.packSize(sim.aPack[i]) : 0; } },
  { name: 'A mother and her young', pick: function (i) {
      if (!sim.isYoung(i)) return 0;
      const m = sim.aMother[i];
      if (m < 0 || !sim.aAlive[m]) return 0;
      const dx = sim.aX[m] - sim.aX[i], dy = sim.aY[m] - sim.aY[i];
      return dx * dx + dy * dy < 40 ? 5 + SP[sim.aSp[i]].bodyE * 0.01 : 0; } },
  { name: 'An expecting female', pick: function (i) {
      return sim.aPreg[i] > 0 ? 4 + SP[sim.aSp[i]].bodyE * 0.01 : 0; } },
  { name: 'A pair courting', pick: function (i) {
      return sim.aState[i] === ECO.COURT ? 4 + SP[sim.aSp[i]].bodyE * 0.01 : 0; } },
  { name: 'An animal standing its ground', pick: function (i) {
      return (sim.aState[i] === ECO.DEFEND || sim.aState[i] === ECO.EVICT) ? 9 : 0; } },
  { name: 'A nest with eggs or chicks', pick: function (i) {
      if (!sim.aNest || sim.aNest[i] < 0 || sim.isYoung(i)) return 0;
      const n = sim.aNest[i];
      return (sim.nestEggs[n] || sim.nestChicks[n]) && Math.abs(sim.nestX[n] - sim.aX[i]) < 3 && Math.abs(sim.nestY[n] - sim.aY[i]) < 3 ? 12 + sim.nestChicks[n] : 0; } },
  { name: 'A fox earth or beaver lodge with kits', pick: function (i) {
      return sim.aDenX && sim.aDenX[i] >= 0 && !SP[sim.aSp[i]].winterSleep ? 10 : 0; } },
  { name: 'A paralyzed or badly hurt animal', pick: function (i) {
      if (!sim.aInj) return 0;
      const b = i * sim.INJ;
      return sim.aInj[b + 4] >= 0.6 ? 20 : sim.aInj[b] >= 0.55 ? 12 : sim.aBleed[i] > 0.6 ? 18 : 0; } },
  { name: 'Something injured', pick: function (i) {
      return sim.aHurt[i] > 0.1 ? 3 + sim.aHurt[i] * 6 + (sim.aHurtKind[i] === 2 ? 5 : 0) : 0; } },
  { name: 'Scavengers at a carcass', pick: function (i) {
      return sim.aState[i] === ECO.SCAVENGE ? 5 + SP[sim.aSp[i]].bodyE * 0.01 : 0; } },
  { name: 'An animal getting chased down', pick: function (i) {
      return sim.aState[i] === ECO.FLEE ? 4 + SP[sim.aSp[i]].bodyE * 0.01 : 0; } },
  { name: 'A lone wolf', pick: function (i) {
      return (SP[sim.aSp[i]].key === 'wolf' && sim.aPack[i] < 0 && !sim.isYoung(i)) ? 8 : 0; } },
  { name: 'A bird carrying a catch', pick: function (i) {
      return sim.aLoad[i] >= 0 ? 9 : 0; } },
  { name: 'An animal searching for water', pick: function (i) {
      return sim.aMark[i] === 12 ? 8 + sim.aThirst[i] * 4 : 0; } },
  { name: 'An animal that can\'t find water', pick: function (i) {
      const sp2 = SP[sim.aSp[i]];
      return (sp2.thirst > 0 && sim.aWatX[i] < 0) ? 5 + sim.aThirst[i] * 5 : 0; } },
  { name: 'A beaver building a dam', pick: function (i) {
      return sim.aState[i] === ECO.DAM ? 10 : 0; } },
  { name: 'A beaver felling a tree', pick: function (i) {
      if (sim.aState[i] !== ECO.FELL) return 0;
      const tr = sim.aTree ? sim.aTree[i] : -1;
      return tr >= 0 ? 4 + sim.trCut[tr] * 8 : 3; } },
  { name: 'A salmon on its run', pick: function (i) {
      if (SP[sim.aSp[i]].key !== 'salmon') return 0;
      const wk = sim.wkind[(sim.aY[i] | 0) * sim.W + (sim.aX[i] | 0)];
      if (sim.aLeap && sim.aLeap[i] > 0) return 12;
      return wk >= 2 ? 4 + wk : 0; } },
  { name: 'A pike lying in wait', pick: function (i) {
      return SP[sim.aSp[i]].key === 'pike' ? (sim.aState[i] === ECO.HUNT ? 8 : 3) : 0; } },
  { name: 'A trout in broken water', pick: function (i) {
      if (SP[sim.aSp[i]].key !== 'trout') return 0;
      const wk = sim.wkind[(sim.aY[i] | 0) * sim.W + (sim.aX[i] | 0)];
      return wk >= 2 ? 2 + wk : 0; } },
  { name: 'Something swimming', pick: function (i) {
      const sp = SP[sim.aSp[i]];
      if (sp.aquatic || sp.flies) return 0;
      return sim.terrain[(sim.aY[i] | 0) * sim.W + (sim.aX[i] | 0)] === ECO.WATER
        ? 2 + (sp.bodyE > 300 ? 5 : 0) : 0; } },
  { name: 'A lynx hunting hares', pick: function (i) {
      if (SP[sim.aSp[i]].key !== 'lynx') return 0;
      return sim.aState[i] === ECO.HUNT ? 9 : 2; } },
  { name: 'A winter coat', pick: function (i) {
      return (SP[sim.aSp[i]].whiteInWinter && sim.season() === 3) ? 3 : 0; } },
  { name: 'The oldest animal alive', pick: function (i) {
      return sim.isYoung(i) ? 0 : 1 + sim.aAge[i] / sim.species[sim.aSp[i]].lifespan * 8; } }
];
const GENE_FINDS = [];
{
  const NAMES = ['Born blind or part-sighted', 'Born with a malformed leg', 'Born with a heart defect',
                 'Born with malformed vertebrae', 'Born with a cleft palate'];
  NAMES.forEach(function (nm, c) {
    GENE_FINDS.push({ name: nm, gene: true, pick: function (i) {
      const v = sim.aCond ? sim.aCond[i * 5 + c] : 0;
      return v > 0 ? 1 + v * 4 + SP[sim.aSp[i]].bodyE * 0.002 : 0; } });
  });
  GENE_FINDS.push({ name: 'Inbred (parents related)', gene: true, pick: function (i) {
    return sim.aF && sim.aF[i] >= 0.0625 ? 1 + sim.aF[i] * 10 : 0; } });
  GENE_FINDS.push({ name: 'Two bad copies of a hidden gene', gene: true, pick: function (i) {
    return sim.aGLoad && sim.aGLoad[i] > 0 ? 1 + sim.aGLoad[i] : 0; } });
  GENE_FINDS.push({ name: 'Leucistic (pale coat)', gene: true, pick: function (i) {
    return sim.aGeno && sim.genoHas(i, 2) ? 2 : 0; } });
  GENE_FINDS.push({ name: 'Black wolf', gene: true, pick: function (i) {
    return sim.aGeno && SP[sim.aSp[i]].key === 'wolf' && sim.genoHas(i, 3) ? 2 : 0; } });
}
const KIND_FINDS = [['bear', 'A bear'], ['wolf', 'A wolf'], ['lynx', 'A lynx'], ['eagle', 'A bald eagle'],
                    ['moose', 'A moose'], ['fox', 'A fox'], ['rabbit', 'A hare']].map(function (q) {
  return { name: q[1], kind: true, pick: function (i) {
    if (SP[sim.aSp[i]].key !== q[0]) return 0;
    const st = sim.aState[i];
    if (sim.denned && sim.denned(i)) return 0.5;
    let v = sim.isYoung(i) ? 1 : 2;
    if (st === ECO.HUNT) v += 6; else if (st === ECO.SCAVENGE || st === ECO.CARRY) v += 4;
    else if (st === ECO.FLEE) v += 5;
    else if (st === ECO.REST) v -= 0.5;
    return v; } };
});
const ALL_FINDS = KIND_FINDS.concat(FINDS, GENE_FINDS);

const finder = document.getElementById('finder'), flist = document.getElementById('flist');
let finderOpen = false;
function scanFinds() {
  const all = ALL_FINDS.map(function () { return []; });
  const hi = sim.hiIndex;
  for (let i = 0; i <= hi; i++) {
    if (!sim.aAlive[i] || hidden[sim.aSp[i]] || (sim.aAway && sim.aAway[i] > 0)) continue;
    for (let f = 0; f < ALL_FINDS.length; f++) {
      const sc = ALL_FINDS[f].pick(i);
      if (sc > 0) all[f].push([sc, i]);
    }
  }
  return all;
}
function indexOfId(id) {
  for (let i = 0; i <= sim.hiIndex; i++) if (sim.aAlive[i] && sim.aId[i] === id) return i;
  return -1;
}
function cycGo(step) {
  if (!cyc) return;
  if (cyc.carc) {
    for (let tries = 0; tries < cyc.ids.length; tries++) {
      cyc.k = (cyc.k + step + cyc.ids.length) % cyc.ids.length;
      const c = cyc.ids[cyc.k];
      if (!sim.cAlive[c]) { cyc.ids.splice(cyc.k, 1); if (!cyc.ids.length) { endCycle(); flash('There are none left.'); return; } if (step > 0) cyc.k--; continue; }
      picked = -1; follow = false; pickedC = c;
      if (zoom < 2) setZoom(2);
      camX = sim.cX[c] * TILE - viewW() / 2; camY = sim.cY[c] * TILE - viewH() / 2;
      clampCam(); updateInspector(); drawCycle();
      return;
    }
    return;
  }
  for (let tries = 0; tries < cyc.ids.length; tries++) {
    cyc.k = (cyc.k + step + cyc.ids.length) % cyc.ids.length;
    const i = indexOfId(cyc.ids[cyc.k]);
    if (i < 0) { cyc.ids.splice(cyc.k, 1); if (!cyc.ids.length) { endCycle(); flash('There are none left.'); return; } if (step > 0) cyc.k--; continue; }
    picked = i; follow = true;
    if (zoom < 2) setZoom(2);
    camX = sim.aX[i] * TILE - viewW() / 2;
    camY = sim.aY[i] * TILE - viewH() / 2;
    clampCam(); updateInspector();
    drawCycle();
    return;
  }
}
function drawCycle() {
  if (!cyc) { cycBar.hidden = true; return; }
  cycBar.hidden = false;
  const bar = document.getElementById('topbar');
  cycBar.style.top = (bar.offsetTop + bar.offsetHeight + 8) + 'px';
  document.getElementById('fcname').textContent = cyc.name;
  document.getElementById('fcn').textContent = (cyc.k + 1) + ' of ' + cyc.ids.length;
  const one = cyc.ids.length < 2;
  document.getElementById('fcprev').disabled = one;
  document.getElementById('fcnext').disabled = one;
}
function endCycle() { cyc = null; drawCycle(); }
document.getElementById('fcprev').onclick = function () { cycGo(-1); };
document.getElementById('fcnext').onclick = function () { cycGo(1); };
document.getElementById('fcx').onclick = endCycle;
function buildFinder() {
  const found = scanFinds();
  flist.innerHTML = '';
  ALL_FINDS.forEach(function (f, k) {
    if (k === KIND_FINDS.length) {
      const cs = [];
      for (let c = 0; c < sim.cAlive.length; c++) if (sim.cAlive[c]) cs.push([sim.cE[c], c]);
      const b0 = document.createElement('button');
      const n0 = document.createElement('span'); n0.textContent = 'A carcass';
      const k0 = document.createElement('span'); k0.className = 'n'; k0.textContent = cs.length ? cs.length : 'none';
      b0.append(n0, k0);
      if (!cs.length) b0.className = 'none';
      else b0.onclick = function () {
        cs.sort(function (p, q) { return q[0] - p[0]; });
        cyc = { name: 'A carcass', carc: true, ids: cs.map(function (r) { return r[1]; }), k: -1 };
        closeFinder(); cycGo(1);
      };
      flist.appendChild(b0);
      const h = document.createElement('div'); h.className = 'fhd fsub'; h.textContent = 'Something happening';
      flist.appendChild(h);
    }
    if (k === KIND_FINDS.length + FINDS.length) {
      const h = document.createElement('div'); h.className = 'fhd fsub'; h.textContent = 'Genes and defects';
      flist.appendChild(h);
    }
    const b = document.createElement('button');
    const nm = document.createElement('span'); nm.textContent = f.name;
    const ct = document.createElement('span'); ct.className = 'n';
    const n = found[k].length;
    ct.textContent = n ? n : 'none';
    b.append(nm, ct);
    if (!n) b.className = 'none';
    else b.onclick = function () {
      found[k].sort(function (p, q) { return q[0] - p[0]; });
      cyc = { name: f.name, ids: found[k].map(function (r) { return sim.aId[r[1]]; }), k: -1 };
      closeFinder();
      cycGo(1);
    };
    flist.appendChild(b);
  });
}
function openFinder() {
  closePanel();
  finderOpen = true; finder.hidden = false; buildFinder(); placeFinder();
}
function closeFinder() { finderOpen = false; finder.hidden = true; }
function placeFinder() {
  if (finder.hidden) return;
  if (window.innerWidth <= 780) { finder.style.top = ''; return; }
  const bar = document.getElementById('topbar');
  finder.style.top = (bar.offsetTop + bar.offsetHeight + 8) + 'px';
}
document.getElementById('fsearch').onsubmit = function (e) {
  e.preventDefault();
  const m = (document.getElementById('fid').value || '').match(/(\d+)/);
  if (!m) { flash('Type a tag like Wf-1234 or just the number.'); return; }
  const id = parseInt(m[1], 10);
  const i = indexOfId(id);
  if (i >= 0) {
    closeFinder(); endCycle(); pickedC = -1; picked = i; follow = true;
    if (zoom < 2) setZoom(2);
    camX = sim.aX[i] * TILE - viewW() / 2; camY = sim.aY[i] * TILE - viewH() / 2;
    clampCam(); updateInspector();
    return;
  }
  for (let c = 0; c < sim.cAlive.length; c++) if (sim.cAlive[c] && sim.cDead[c] === id) {
    closeFinder(); endCycle(); picked = -1; follow = false; pickedC = c;
    if (zoom < 2) setZoom(2);
    camX = sim.cX[c] * TILE - viewW() / 2; camY = sim.cY[c] * TILE - viewH() / 2;
    clampCam(); updateInspector(); flash('It\'s dead. This is its carcass.');
    return;
  }
  const L = sim.lineage ? sim.lineage(id) : null;
  if (L && L.died >= 0) flash('Number ' + id + ' is dead (' + (L.cause || 'unknown') + '), and nothing is left of it.');
  else if (L) flash('Number ' + id + ' has left the valley.');
  else flash('No animal has ever had the number ' + id + '.');
};
function csvPops() {
  const keys = SP.map(function (s2) { return s2.key; });
  const rows = ['day,year,' + keys.join(',')];
  const dpy = DPY();
  for (const r of sim.daily) rows.push(r.day + ',' + (Math.floor(r.day / dpy) + 1) + ',' + r.pops.join(','));
  return rows.join('\n');
}
function csvLife() {
  const rows = ['id,species,sex,mother,father,born_day,died_day,cause,age_days,offspring,inbreeding_F'];
  const tpd = sim.cfg.ticksPerDay, top = sim.nextId || 1;
  for (let id = 1; id < top; id++) {
    const L = sim.lineage(id);
    if (!L) continue;
    const born = (L.born / tpd).toFixed(1), died = L.died >= 0 ? (L.died / tpd).toFixed(1) : '';
    const age = L.died >= 0 ? ((L.died - L.born) / tpd).toFixed(1) : ((sim.tick - L.born) / tpd).toFixed(1);
    rows.push([id, SP[L.sp].key, L.sex ? 'M' : 'F', L.mum > 0 ? L.mum : '', L.dad > 0 ? L.dad : '', born, died,
               L.died >= 0 ? '"' + String(L.cause || '').replace(/"/g, "'") + '"' : 'alive', age, L.kids || 0, (L.F || 0).toFixed(3)].join(','));
  }
  return rows.join('\n');
}
function openExport() {
  moreMenu.hidden = true;
  let ov = document.getElementById('xport');
  if (ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'xport';
  const box = document.createElement('div'); box.className = 'box'; ov.appendChild(box);
  const h = document.createElement('h3'); h.textContent = 'Export data, world ' + seed + ', day ' + Math.floor(sim.tick / sim.cfg.ticksPerDay);
  const p0 = document.createElement('p'); p0.textContent = 'You can paste these into a spreadsheet, R or Python. Days count from January 1st of year 1.';
  box.append(h, p0);
  const part = function (title, text) {
    const t = document.createElement('h3'); t.textContent = title; t.style.fontSize = '13px';
    const ta = document.createElement('textarea'); ta.readOnly = true; ta.value = text;
    const row = document.createElement('div'); row.className = 'row';
    const b = document.createElement('button'); b.textContent = 'Copy';
    const note = document.createElement('p'); note.textContent = (text.split('\n').length - 1) + ' rows';
    b.onclick = function () {
      const done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
      try { navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); }); } catch (e) { ta.select(); }
    };
    row.append(b, note);
    box.append(t, ta, row);
  };
  part('Populations, one row a day', csvPops());
  part('Every animal that ever lived here', csvLife());
  const close = document.createElement('button'); close.textContent = 'Close'; close.onclick = function () { ov.remove(); };
  box.appendChild(close);
  ov.addEventListener('pointerdown', function (e) { if (e.target === ov) ov.remove(); });
  document.body.appendChild(ov);
}
document.getElementById('exportbtn').onclick = openExport;
document.getElementById('findbtn').onclick = function () {
  if (finderOpen) closeFinder(); else { closePanel(); openFinder(); }
};
document.getElementById('tiesbox').onchange = function () { showTies = this.checked; };
let showTies = false;
document.getElementById('newworld').onclick = function () { moreMenu.hidden = true; seed = (Math.random() * 100000) | 0; start(); };
addEventListener('keydown', function (e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
  if (e.key === ' ') { e.preventDefault(); playBtn.onclick(); }
  else if (e.key === 'Escape') { closePanel(); closeFinder(); endCycle(); }
  else if (cyc && (e.key === ']' || e.key === 'ArrowRight')) cycGo(1);
  else if (cyc && (e.key === '[' || e.key === 'ArrowLeft')) cycGo(-1);
  else if (e.key === '+' || e.key === '=') setZoom(zoom + 1);
  else if (e.key === '-') setZoom(zoom - 1);
});
addEventListener('resize', function () { resizeCanvas(); placePanel(); placeFinder(); });

function start() {
  resizeCanvas();
  const small = Math.min(window.innerWidth, window.innerHeight) < 620;
  sim = ECO.createSim({ seed: seed, knobs: window.ECO_KNOBS || null,
                        width: small ? 260 : 340, height: small ? 170 : 220 });
  buildWorld(true);
  picked = -1; follow = false; feedLen = -1; cyc = null; drawCycle();
  const hint = document.getElementById('hint');
  hint.style.display = '';
  updateInspector(); updateLegend(); updateFeed(); drawMini();
  if (openPanel === 'chart') drawGraph();
  if (openPanel === 'web') drawWeb();
}

let last = 0, acc = 0, uiAcc = 0, miniAcc = 0;
let hintT = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
  if (running) {
    acc += dt * 10 * speed;
    let budget = 26 * speed;
    const tEnd = performance.now() + (speed >= 512 ? 70 : speed >= 128 ? 45 : 30);
    while (acc >= 1 && budget-- > 0) { sim.step(); acc -= 1; if ((budget & 15) === 0 && performance.now() > tEnd) { acc = Math.min(acc, 2); break; } }
    if (acc > 60) acc = 0;
  }
  if (follow && picked >= 0 && sim.aAlive[picked]) {
    camX += (sim.aX[picked] * TILE - viewW() / 2 - camX) * Math.min(1, dt * 5);
    const sheet = window.innerWidth <= 780 && !insp.hidden ? 0.28 : 0.5;
    camY += (sim.aY[picked] * TILE - viewH() * sheet - camY) * Math.min(1, dt * 5);
    clampCam();
  }
  subTick = Math.max(0, Math.min(1, acc));
  render(dt);

  hintT += dt;
  if (hintT > 16) document.getElementById('hint').style.display = 'none';
  miniAcc += dt;
  if (miniAcc > 0.25) { miniAcc = 0; drawMini(); }
  uiAcc += dt;
  if (uiAcc > 0.33) {
    uiAcc = 0;
    const L = sim.light();
    const dt = sim.date();
    const ph = sim.dayPhase();
    const tod = ph < 0.05 || ph >= 0.97 ? 'Dawn' : ph < 0.22 ? 'Morning' : ph < 0.48 ? 'Midday' : ph < 0.62 ? 'Afternoon' : ph < 0.72 ? 'Dusk' : 'Night';
    const phone = window.innerWidth <= 560;
    document.getElementById('clock').innerHTML = phone ?
      'Y<b>' + (sim.year() + 1) + '</b> &middot; ' + dt.day + ' ' + dt.name.slice(0, 3) + ' &middot; ' + tod +
        (sim.snowNow > 0.02 ? ' &middot; ' + Math.round(sim.snowNow * 100) + ' cm snow' : '') :
      'Year <b>' + (sim.year() + 1) + '</b> &middot; ' + dt.day + ' ' + dt.name +
      ' &middot; ' + tod + ' &middot; ' + wxWord() + (sim.snowNow > 0.02 ? ' &middot; snow ' + Math.round(sim.snowNow * 100) + ' cm' : '');
    const fieldHares = sim.hareTotal && SPK_RABBIT >= 0 ? Math.max(0, Math.round(sim.hareTotal() - sim.pop[SPK_RABBIT])) : 0;
    document.getElementById('total').textContent = (sim.liveCount + fieldHares) + ' animals' +
      (phone ? '' : ' \u00b7 ' + sim.carcasses + (sim.carcasses === 1 ? ' carcass' : ' carcasses'));
    drawVane(sim.wind);
    updateInspector();
    document.body.classList.toggle('carding', !insp.hidden);
    if (openPanel === 'chart') { drawGraph(); updateLegend(); }
    else if (openPanel === 'web') drawWeb();
    else if (openPanel === 'log') updateFeed();
  }
}

function smean(a) { let s = 0; for (let k = 0; k < a.length; k++) s += a[k]; return a.length ? s / a.length : NaN; }
function ssd(a) {
  if (a.length < 2) return NaN;
  const m = smean(a); let q = 0;
  for (let k = 0; k < a.length; k++) q += (a[k] - m) * (a[k] - m);
  return Math.sqrt(q / (a.length - 1));
}
const T95 = [NaN, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160,
             2.145, 2.131, 2.120, 2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052,
             2.048, 2.045, 2.042];
function tcrit(df) { return df < 1 ? NaN : df <= 30 ? T95[df] : 1.96 + 2.4 / df; }
function lgam(z) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155,
             0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z, t = x + 5.5; t -= (x + 0.5) * Math.log(t);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) ser += c[j] / ++y;
  return -t + Math.log(2.5066282746310005 * ser / x);
}
function betacf(a, b, x) {
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d; let h = d;
  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 3e-12) break;
  }
  return h;
}
function ibeta(x, a, b) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
function tP(t, df) { if (!isFinite(t)) return t === t ? 0 : NaN; return ibeta(df / (df + t * t), df / 2, 0.5); }
function paired(c, t) {
  const n = Math.min(c.length, t.length), d = [];
  for (let k = 0; k < n; k++) d.push(t[k] - c[k]);
  const mc = smean(c), mt = smean(t), md = smean(d);
  const out = { n: n, mc: mc, mt: mt, md: md, sdc: ssd(c), sdt: ssd(t), pct: mc > 0.5 ? md / mc * 100 : NaN };
  if (n < 2) return out;
  const sd = ssd(d), se = sd / Math.sqrt(n);
  out.sdd = sd; out.se = se;
  out.lo = md - tcrit(n - 1) * se; out.hi = md + tcrit(n - 1) * se;
  out.t = sd > 0 ? md / se : (md === 0 ? 0 : Infinity * Math.sign(md));
  out.p = sd > 0 ? tP(out.t, n - 1) : (md === 0 ? 1 : 0);
  const J = 1 - 3 / (4 * (n - 1) - 1);
  out.g = sd > 0 && n >= 3 ? md / sd * J : NaN;
  if (mc > 0.5) { out.pctLo = out.lo / mc * 100; out.pctHi = out.hi / mc * 100; }
  return out;
}
function holm(rows) {
  const ix = rows.map(function (r, k) { return k; }).filter(function (k) { return isFinite(rows[k].p); });
  ix.sort(function (a, b) { return rows[a].p - rows[b].p; });
  let run = 0;
  ix.forEach(function (k, r) { run = Math.max(run, Math.min(1, rows[k].p * (ix.length - r))); rows[k].pHolm = run; });
}
function fmtP(p) { return !isFinite(p) ? '\u2013' : p < 0.001 ? '<0.001' : p.toFixed(3); }
function fmtN(v, dp) { return !isFinite(v) ? '\u2013' : (Math.abs(v) >= 100 || dp === 0 ? Math.round(v).toString() : v.toFixed(dp === undefined ? 1 : dp)); }

const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dpyL() { return sim.cfg.daysPerSeason * 4; }
function monthOfDay(d) { const y = dpyL(); return Math.min(11, Math.floor(((d % y) + y) % y / (y / 12))); }
function yearOfDay(d) { return Math.floor(d / dpyL()) + 1; }
function dayLabel(d) {
  const y = dpyL(), real = ((d % y) / y) * 365, LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let dd = Math.floor(real), m = 0;
  while (m < 11 && dd >= LEN[m]) { dd -= LEN[m]; m++; }
  return (dd + 1) + ' ' + MON3[m] + ', year ' + yearOfDay(d);
}

function turningPoints(y, minMove) {
  const n = y.length; if (n < 5) return [];
  const W = Math.max(2, Math.round(n / 150));
  const sm = new Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0, c = 0;
    for (let q = Math.max(0, k - W); q <= Math.min(n - 1, k + W); q++) { if (isFinite(y[q])) { s += y[q]; c++; } }
    sm[k] = c ? s / c : NaN;
  }
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < n; k++) if (isFinite(sm[k])) { lo = Math.min(lo, sm[k]); hi = Math.max(hi, sm[k]); }
  const thr = Math.max(minMove || 2, (hi - lo) * 0.2);
  const out = [];
  let dir = 0, ext = 0;
  for (let k = 1; k < n; k++) {
    if (!isFinite(sm[k])) continue;
    if (dir >= 0 && sm[k] > sm[ext]) { if (dir === 0 || dir === 1) ext = k; }
    if (dir <= 0 && sm[k] < sm[ext]) { if (dir === 0 || dir === -1) ext = k; }
    if (dir === 0) {
      if (sm[k] - sm[0] > thr) { dir = 1; out.push({ i: 0, type: 'min' }); ext = k; }
      else if (sm[0] - sm[k] > thr) { dir = -1; out.push({ i: 0, type: 'max' }); ext = k; }
    } else if (dir === 1) {
      if (sm[k] > sm[ext]) ext = k;
      else if (sm[ext] - sm[k] > thr) { out.push({ i: ext, type: 'max' }); dir = -1; ext = k; }
    } else {
      if (sm[k] < sm[ext]) ext = k;
      else if (sm[k] - sm[ext] > thr) { out.push({ i: ext, type: 'min' }); dir = 1; ext = k; }
    }
  }
  if (dir !== 0 && ext < n - 3) out.push({ i: ext, type: dir === 1 ? 'max' : 'min' });
  out.forEach(function (m) {
    let best = m.i;
    for (let q = Math.max(0, m.i - W - 1); q <= Math.min(n - 1, m.i + W + 1); q++)
      if (isFinite(y[q]) && (m.type === 'max' ? y[q] > y[best] : y[q] < y[best])) best = q;
    m.i = best;
  });
  return out.filter(function (m, k) { return k === 0 || m.i !== out[k - 1].i; }).slice(m0(out));
  function m0(o) { return o.length && o[0].i === 0 ? 1 : 0; }
}

function ledger(D, s, a, b) {
  const A = D[a], B = D[b];
  if (!A || !B || !A.born) return null;
  const NC = sim.NCAUSE || 6, out = { from: A.day, to: B.day, start: A.pops[s], end: B.pops[s], born: B.born[s] - A.born[s],
                        came: B.came[s] - A.came[s], gone: (B.gone && A.gone) ? B.gone[s] - A.gone[s] : 0, died: [], kills: [] };
  for (let c = 0; c < NC; c++) out.died.push(B.died[s * NC + c] - A.died[s * NC + c]);
  for (let p = 0; p < NSP; p++) { const k = B.kills[p * NSP + s] - A.kills[p * NSP + s]; if (k > 0) out.kills.push([p, k]); }
  out.kills.sort(function (x, y) { return y[1] - x[1]; });
  out.snow = 0; for (let k = a; k <= b; k++) out.snow = Math.max(out.snow, D[k].snow || 0);
  return out;
}
function sumLedgers(L) {
  L = L.filter(Boolean); if (!L.length) return null;
  const n = L.length, o = { n: n, from: L[0].from, to: L[0].to, start: 0, end: 0, born: 0, came: 0, gone: 0, died: [0, 0, 0, 0, 0, 0], kills: {}, snow: 0 };
  L.forEach(function (l) {
    o.start += l.start / n; o.end += l.end / n; o.born += l.born / n; o.came += l.came / n; o.gone += (l.gone || 0) / n; o.snow += l.snow / n;
    for (let c = 0; c < o.died.length; c++) o.died[c] += (l.died[c] || 0) / n;
    l.kills.forEach(function (k) { o.kills[k[0]] = (o.kills[k[0]] || 0) + k[1] / n; });
  });
  o.kills = Object.keys(o.kills).map(function (p) { return [+p, o.kills[p]]; }).sort(function (x, y) { return y[1] - x[1]; });
  return o;
}
const CAUSE_NAMES = ['predation', 'starvation / thirst', 'disease', 'old age', 'injuries (bleeding, infection, being crippled)', 'other (drowning, accidents, people hunting)'];
function ledgerSentence(o, s) {
  const nm = SP[s].name.toLowerCase(), pl = plural(nm);
  const ch = o.end - o.start, inflow = o.born + o.came, out = o.died.reduce(function (a, b) { return a + b; }, 0);
  const terms = [['births', o.born], ['animals arriving from outside', o.came]];
  CAUSE_NAMES.forEach(function (c, k) { terms.push([c, -o.died[k]]); });
  terms.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); });
  const lead = terms[0];
  let t = cap1w(pl) + (Math.abs(ch) < 0.5 ? ' held steady' : ch > 0 ? ' rose by ' + fmtN(ch, 0) : ' fell by ' + fmtN(-ch, 0)) +
    ' (' + fmtN(o.start, 0) + ' \u2192 ' + fmtN(o.end, 0) + '). ';
  t += fmtN(inflow, 0) + ' came in and ' + fmtN(out, 0) + ' died. ';
  if (Math.abs(lead[1]) >= 1) t += 'The biggest single cause was ' + lead[0] + ' (' + (lead[1] > 0 ? '+' : '\u2212') + fmtN(Math.abs(lead[1]), 0) + ')';
  if (lead[0] === 'predation' && o.kills.length) t += ', mostly ' + plural(SP[o.kills[0][0]].name.toLowerCase());
  return t + '.';
}
function cap1w(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

const CHART_FONT = '700 11px "Atkinson Hyperlegible", ui-sans-serif, system-ui, sans-serif';
function niceTicks(lo, hi, n) {
  if (!(hi > lo)) { hi = lo + 1; }
  const span = hi - lo, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const err = step0 / mag, step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}
function TSChart(host, height) {
  const cv = document.createElement('canvas');
  cv.className = 'tschart'; cv.style.height = height + 'px';
  host.appendChild(cv);
  const st = { opts: null, hover: -1, hy: 0, sel: null, marks: [], geo: null };
  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(240, cv.clientWidth || host.clientWidth || 300);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(height * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(height * dpr); }
    return { w: w, h: height, dpr: dpr };
  }
  function draw() {
    const o = st.opts; if (!o) return;
    const S = size(), g = cv.getContext('2d');
    g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    g.clearRect(0, 0, S.w, S.h);
    const L = 46, R = 12, T = 12, B = 30, pw = S.w - L - R, ph = S.h - T - B;
    const n = o.days.length;
    if (n < 2) {
      g.fillStyle = UI.dim; g.font = CHART_FONT; g.textAlign = 'center';
      g.fillText(o.empty || 'Waiting for the first few days of data\u2026', S.w / 2, S.h / 2);
      st.geo = null; return;
    }
    let lo = o.fit ? Infinity : 0, hi = o.fit ? -Infinity : 1;
    o.series.forEach(function (sr) {
      if (sr.hidden) return;
      const scan = function (a) { if (!a) return; for (let k = 0; k < a.length; k++) if (isFinite(a[k])) { if (a[k] > hi) hi = a[k]; if (a[k] < lo) lo = a[k]; } };
      scan(sr.y); scan(sr.hi); scan(sr.lo); (sr.reps || []).forEach(scan);
    });
    if (o.zero) { const m = Math.max(Math.abs(lo), Math.abs(hi)); lo = Math.min(lo, -m * 0.1); }
    if (o.fit) {
      if (!isFinite(lo)) { lo = 0; hi = 1; }
      const pad = Math.max((hi - lo) * 0.08, o.fitMin || 0.01);
      lo -= pad; hi += pad;
    }
    const ticks = niceTicks(lo, o.fit ? hi : hi * 1.04, ph > 160 ? 5 : 3);
    lo = Math.min(lo, ticks[0]); hi = Math.max(hi, ticks[ticks.length - 1]);
    const d0 = o.days[0], d1 = o.days[n - 1];
    const X = function (d) { return L + pw * (d - d0) / Math.max(1, d1 - d0); };
    const Y = function (v) { return T + ph * (1 - (v - lo) / Math.max(1e-9, hi - lo)); };
    st.geo = { X: X, Y: Y, L: L, R: R, T: T, B: B, pw: pw, ph: ph, d0: d0, d1: d1 };
    g.fillStyle = 'rgba(160,190,230,.075)';
    const y = dpyL();
    for (let ys = Math.floor(d0 / y) * y; ys <= d1; ys += y) {
      const a = Math.max(d0, ys), b = Math.min(d1, ys + y / 4);
      if (b > a) g.fillRect(X(a), T, X(b) - X(a), ph);
    }
    g.font = CHART_FONT; g.textAlign = 'right'; g.textBaseline = 'middle';
    ticks.forEach(function (v) {
      g.strokeStyle = v === 0 && o.zero ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.08)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, Math.round(Y(v)) + 0.5); g.lineTo(L + pw, Math.round(Y(v)) + 0.5); g.stroke();
      g.fillStyle = UI.dim; g.fillText(fmtN(v, Math.abs(hi - lo) < 10 ? 1 : 0), L - 6, Y(v));
    });
    g.textAlign = 'center'; g.textBaseline = 'top';
    const span = d1 - d0, mStep = span > y * 1.6 ? 3 : span > y * 0.6 ? 2 : 1;
    let lastX = -1e9;
    for (let d = Math.ceil(d0 / (y / 12)) * (y / 12); d <= d1; d += y / 12) {
      const m = monthOfDay(Math.round(d));
      if (m % mStep) continue;
      const xx = X(d); if (xx - lastX < 34) continue; lastX = xx;
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(xx + 0.5, T + ph); g.lineTo(xx + 0.5, T + ph + 4); g.stroke();
      g.fillStyle = UI.dim; g.fillText(MON3[m] + (m === 0 ? ' Y' + yearOfDay(Math.round(d) + 1) : ''), xx, T + ph + 7);
    }
    if (o.yTitle) { g.save(); g.translate(11, T + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = UI.dim; g.fillText(o.yTitle, 0, 0); g.restore(); }
    if (st.sel) {
      g.fillStyle = 'rgba(255,214,102,.10)';
      g.fillRect(X(o.days[st.sel.a]), T, Math.max(2, X(o.days[st.sel.b]) - X(o.days[st.sel.a])), ph);
      g.strokeStyle = 'rgba(255,214,102,.6)'; g.setLineDash([3, 3]);
      [st.sel.a, st.sel.b].forEach(function (k) { g.beginPath(); g.moveTo(X(o.days[k]) + 0.5, T); g.lineTo(X(o.days[k]) + 0.5, T + ph); g.stroke(); });
      g.setLineDash([]);
    }
    const path = function (a, w, col, alpha, dash) {
      g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = alpha; g.lineJoin = 'round'; g.setLineDash(dash || []);
      g.beginPath(); let pen = false;
      for (let k = 0; k < n; k++) { if (!isFinite(a[k])) { pen = false; continue; } const xx = X(o.days[k]), yy = Y(a[k]); if (!pen) { g.moveTo(xx, yy); pen = true; } else g.lineTo(xx, yy); }
      g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
    };
    o.series.forEach(function (sr) {
      if (sr.hidden) return;
      if (sr.lo && sr.hi) {
        g.fillStyle = sr.color; g.globalAlpha = 0.16; g.beginPath();
        let started = false;
        for (let k = 0; k < n; k++) if (isFinite(sr.hi[k])) { const xx = X(o.days[k]); if (!started) { g.moveTo(xx, Y(sr.hi[k])); started = true; } else g.lineTo(xx, Y(sr.hi[k])); }
        for (let k = n - 1; k >= 0; k--) if (isFinite(sr.lo[k])) g.lineTo(X(o.days[k]), Y(sr.lo[k]));
        g.closePath(); g.fill(); g.globalAlpha = 1;
      }
      (sr.reps || []).forEach(function (a) { path(a, 1, sr.color, 0.35); });
    });
    o.series.forEach(function (sr) { if (!sr.hidden) path(sr.y, sr.width || 2, sr.color, 1, sr.dash); });
    st.marks = [];
    if (o.markFor >= 0 && o.series[o.markFor] && !o.series[o.markFor].hidden) {
      const sr = o.series[o.markFor];
      turningPoints(sr.y, o.minMove || 2).forEach(function (m) {
        const xx = X(o.days[m.i]), yy = Y(sr.y[m.i]);
        st.marks.push({ i: m.i, type: m.type, x: xx, y: yy });
        g.fillStyle = m.type === 'max' ? '#f2c14e' : '#7cc0ff';
        g.strokeStyle = 'rgba(10,14,8,.9)'; g.lineWidth = 1.5;
        g.beginPath();
        if (m.type === 'max') { g.moveTo(xx, yy - 6); g.lineTo(xx + 5, yy + 3); g.lineTo(xx - 5, yy + 3); }
        else { g.moveTo(xx, yy + 6); g.lineTo(xx + 5, yy - 3); g.lineTo(xx - 5, yy - 3); }
        g.closePath(); g.fill(); g.stroke();
      });
    }
    if (st.hover >= 0 && st.hover < n) {
      const k = st.hover, xx = X(o.days[k]);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(Math.round(xx) + 0.5, T); g.lineTo(Math.round(xx) + 0.5, T + ph); g.stroke();
      const lines = [dayLabel(o.days[k])];
      const ent = [];
      o.series.forEach(function (sr, q) {
        if (sr.hidden || !isFinite(sr.y[k])) return;
        ent.push({ sr: sr, pri: q === o.markFor ? -1 : Math.abs(Y(sr.y[k]) - st.hy) });
      });
      ent.sort(function (a, b) { return a.pri - b.pri; });
      ent.slice(0, 5).forEach(function (e) {
        const sr = e.sr, v = o.fmt ? o.fmt(sr.y[k]) : fmtN(sr.y[k], 1);
        lines.push([sr.color, sr.name + ': ' + v + (sr.lo && isFinite(sr.lo[k]) ? '  [' + fmtN(sr.lo[k], 1) + ', ' + fmtN(sr.hi[k], 1) + ']' : '')]);
        g.fillStyle = sr.color; g.beginPath(); g.arc(xx, Y(sr.y[k]), 3, 0, 6.2832); g.fill();
      });
      if (ent.length > 5) lines.push('+' + (ent.length - 5) + ' more');
      g.font = CHART_FONT; g.textBaseline = 'top'; g.textAlign = 'left';
      let bw = 0; lines.forEach(function (l) { bw = Math.max(bw, g.measureText(typeof l === 'string' ? l : l[1]).width + (typeof l === 'string' ? 0 : 12)); });
      const bh = lines.length * 15 + 8; bw += 14;
      let bx = xx + 10; if (bx + bw > S.w - 4) bx = xx - bw - 10;
      const by = T + 4;
      g.fillStyle = 'rgba(14,18,11,.92)'; g.strokeStyle = 'rgba(255,255,255,.15)';
      g.beginPath(); g.rect(bx, by, bw, bh); g.fill(); g.stroke();
      lines.forEach(function (l, q) {
        if (typeof l === 'string') { g.fillStyle = UI.ink; g.fillText(l, bx + 7, by + 5 + q * 15); }
        else { g.fillStyle = l[0]; g.fillRect(bx + 7, by + 9 + q * 15, 7, 3); g.fillStyle = UI.ink; g.fillText(l[1], bx + 19, by + 5 + q * 15); }
      });
    }
  }
  function idxAt(ev) {
    const o = st.opts, gm = st.geo; if (!o || !gm) return -1;
    const r = cv.getBoundingClientRect(), x = ev.clientX - r.left;
    const d = gm.d0 + (x - gm.L) / gm.pw * (gm.d1 - gm.d0);
    let best = 0, bd = 1e9;
    for (let k = 0; k < o.days.length; k++) { const dd = Math.abs(o.days[k] - d); if (dd < bd) { bd = dd; best = k; } }
    return best;
  }
  cv.addEventListener('pointermove', function (ev) { const k = idxAt(ev); st.hy = ev.clientY - cv.getBoundingClientRect().top; st.hover = k; draw(); });
  cv.addEventListener('pointerleave', function () { st.hover = -1; draw(); });
  cv.addEventListener('click', function (ev) {
    const o = st.opts; if (!o || !st.geo) return;
    const r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    let hit = -1;
    st.marks.forEach(function (m, q) { if (Math.abs(m.x - x) < 9 && Math.abs(m.y - y) < 11) hit = q; });
    let a, b;
    if (hit >= 0) {
      const m = st.marks[hit];
      b = m.i; a = hit > 0 ? st.marks[hit - 1].i : 0;
      if (a === b) a = Math.max(0, b - 10);
    } else {
      const k = idxAt(ev);
      a = 0; b = o.days.length - 1;
      st.marks.forEach(function (m) { if (m.i <= k && m.i > a) a = m.i; if (m.i > k && m.i < b) b = m.i; });
      if (b - a < 2) { a = Math.max(0, k - 5); b = Math.min(o.days.length - 1, k + 5); }
    }
    st.sel = { a: a, b: b };
    draw();
    if (o.onPick) o.onPick(a, b, hit >= 0 ? st.marks[hit] : null);
  });
  return {
    canvas: cv,
    set: function (opts, keepSel) { st.opts = opts; if (!keepSel) st.sel = null; draw(); },
    select: function (a, b) { st.sel = { a: a, b: b }; draw(); },
    redraw: draw
  };
}

function bandOf(lists) {
  const n = Math.max.apply(null, lists.map(function (l) { return l.length; }).concat([0]));
  const y = [], lo = [], hi = [];
  for (let k = 0; k < n; k++) {
    const v = []; lists.forEach(function (l) { if (k < l.length && isFinite(l[k])) v.push(l[k]); });
    const m = smean(v); y.push(m);
    if (v.length >= 2) { const h = tcrit(v.length - 1) * ssd(v) / Math.sqrt(v.length); lo.push(Math.max(-1e9, m - h)); hi.push(m + h); }
    else { lo.push(NaN); hi.push(NaN); }
  }
  return { y: y, lo: lo, hi: hi };
}
const METRICS = {
  pop: { name: 'Population', unit: 'individuals', dp: 0, move: 2 },
  fat: { name: 'Body condition', unit: '% of full reserves (adults)', dp: 0, move: 3 },
  age: { name: 'Mean age', unit: 'years (adults)', dp: 1, move: 0.3 },
  hurt: { name: 'Injured', unit: '% of adults carrying an injury', dp: 0, move: 3 },
  thirst: { name: 'Thirst', unit: '% (adults)', dp: 0, move: 3 },
  env: { name: 'The valley', unit: '', dp: 1, move: 1 }
};
const METRIC_ORDER = ['pop', 'fat', 'age', 'hurt', 'thirst', 'env'];
const ENVS = [['Air temperature', '\u00b0C', 1, 1, '#e0864a'], ['Water frozen', '%', 0, 100, '#9ccbe0'], ['Grass', '% of full', 0, 100, '#8cc455'],
              ['Twigs and browse', '% of full', 0, 100, '#5c9a3c'], ['Carcasses', 'on the ground', 0, 1, '#b5544b'],
              ['Food caches', 'hidden', 0, 1, '#c79b5a'], ['Snow depth', 'cm', 0, 100, '#e8eef4']];
function valOf(r, s, m) {
  m = m || lab.metric || 'pop';
  if (m === 'pop') return r.pops[s];
  if (m === 'env') return r.env ? r.env[s] * ENVS[s][3] : NaN;
  const a = r[m]; if (!a) return NaN;
  const v = a[s]; if (v === null || v === undefined || !isFinite(v)) return NaN;
  return m === 'age' ? v : v * 100;
}
function popsOf(D, s, m) { return D ? D.map(function (r) { return valOf(r, s, m); }) : []; }
function metricRows(m) { const out = []; if (m === 'env') { for (let k = 0; k < ENVS.length; k++) out.push(k); } else { for (let s = 0; s < NSP; s++) if (SP[s].key !== 'grasshopper') out.push(s); } return out; }
function rowName(s, m) { return m === 'env' ? ENVS[s][0] : SP[s].name; }
function rowColor(s, m) { return m === 'env' ? ENVS[s][4] : SP[s].color; }
function rowUnit(s, m) { return m === 'env' ? ENVS[s][1] : METRICS[m].unit; }
function metricPicker(parent, onPick) {
  const r = mk(parent, 'div', 'splist metricseg');
  METRIC_ORDER.forEach(function (k) { const b = mk(r, 'button', (lab.metric || 'pop') === k ? 'on' : '', METRICS[k].name); b.onclick = function () { lab.metric = k; lab.sp = -1; if (k === 'env') lab.worldSp = [0]; else lab.worldSp = []; onPick(); }; });
  return r;
}
const COL_C = '#a7b0bd', COL_T = '#f0a23a';
function durText(yrs) { const m = Math.round(yrs * 12); return yrs < 1 ? m + (m === 1 ? ' month' : ' months') : yrs + (yrs === 1 ? ' year' : ' years'); }

const lab = { mode: null, sp: -1, chart: null, diff: null, worldSp: [], log: false, metric: 'pop' };
function labEl() { return document.getElementById('lab'); }
function openLab(mode, sp) {
  lab.mode = mode; if (sp !== undefined && sp >= 0) lab.sp = sp;
  const L = labEl(); L.hidden = false;
  renderLab();
}
function closeLab() { labEl().hidden = true; lab.mode = null; lab.chart = null; lab.diff = null; }
document.getElementById('labclose').onclick = closeLab;
window.addEventListener('resize', function () { if (lab.mode) { if (lab.chart) lab.chart.redraw(); if (lab.diff) lab.diff.redraw(); } });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lab.mode) closeLab(); });

function mk(parent, tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; parent.appendChild(e); return e; }

function expData() {
  const src = expRun || expResult; if (!src) return null;
  return { ex: src.ex, days: src.days, runs: src.runs, worlds: src.runs.length / 2, done: !expRun, res: expResult };
}
function commonDays(E) {
  let n = Infinity;
  E.runs.forEach(function (r) { n = Math.min(n, r.daily ? r.daily.length : 0); });
  return isFinite(n) ? n : 0;
}
function expSeries(E, s, m) {
  const n = commonDays(E), C = [], T = [], D = [];
  for (let w = 0; w < E.worlds; w++) {
    const c = popsOf(E.runs[w * 2].daily, s, m).slice(0, n), t = popsOf(E.runs[w * 2 + 1].daily, s, m).slice(0, n);
    C.push(c); T.push(t);
    const d = []; for (let k = 0; k < n; k++) d.push(t[k] - c[k]); D.push(d);
  }
  const days = []; const ref = E.runs[0].daily || [];
  for (let k = 0; k < n; k++) days.push(ref[k].day);
  return { days: days, C: C, T: T, bc: bandOf(C), bt: bandOf(T), bd: bandOf(D), D: D, n: n };
}
function expTable(E, metricKey) {
  const rows = [], m = metricKey || lab.metric || 'pop';
  metricRows(m).forEach(function (s) {
    const c = [], t = [];
    for (let w = 0; w < E.worlds; w++) {
      const rc = E.runs[w * 2].daily, rt = E.runs[w * 2 + 1].daily, n = commonDays(E);
      if (!rc || !rt || n < 3) continue;
      const a = tailMean(rc.slice(0, n), s, 0.35, m), b = tailMean(rt.slice(0, n), s, 0.35, m);
      if (m === 'pop' || (a && b)) { c.push(a); t.push(b); }
    }
    if (!c.length) return;
    const r = paired(c, t); r.s = s; r.c = c; r.t = t;
    if (m === 'env' && s === 0) { r.pct = NaN; r.pctLo = NaN; r.pctHi = NaN; }
    const removed = m !== 'env' && E.ex.change && E.ex.change.startScale && E.ex.change.startScale[SP[s].key] === 0;
    r.removed = removed;
    if (m === 'env' && s === 0 && E.ex.change && E.ex.change.warmC) { r.removed = true; r.setLabel = 'set by the change'; }
    rows.push(r);
  });
  holm(rows.filter(function (r) { return !r.removed; }));
  rows.forEach(function (r) {
    r.verdict = r.removed ? 'removed' : r.n < 2 ? 'untested' :
      (r.pHolm < 0.05 ? 'sig' : r.p < 0.05 ? 'nominal' : 'none');
  });
  rows.sort(function (a, b) { return (a.removed - b.removed) || ((a.p || 1) - (b.p || 1)); });
  return rows;
}
function verdictText(r) {
  return r.verdict === 'sig' ? 'significant' : r.verdict === 'nominal' ? 'p<0.05, not after correction' :
         r.verdict === 'removed' ? 'removed by design' : r.verdict === 'untested' ? 'n=1, no test' : 'no detectable effect';
}

function renderLab() {
  const L = labEl();
  const head = document.getElementById('labhead'), side = document.getElementById('labside'), main = document.getElementById('labmain');
  side.textContent = ''; main.textContent = ''; head.textContent = '';
  lab.chart = null; lab.diff = null;
  if (lab.mode === 'exp') renderLabExp(head, side, main);
  else if (lab.mode === 'family') renderLabFamily(head, side, main);
  else if (lab.mode === 'evo') renderLabEvo(head, side, main);
  else renderLabWorld(head, side, main);
  L.scrollTop = 0;
}

function renderLabExp(head, side, main) {
  const E = expData();
  if (!E) { mk(head, 'h2', '', 'No experiment yet'); mk(side, 'p', '', 'You can start one from the Experiment button.'); return; }
  const yrs = E.days / dpyL();
  mk(head, 'h2', '', E.ex.q);
  mk(head, 'p', 'labsub', (E.ex.d || '') + ' ' + E.worlds + ' paired world' + (E.worlds > 1 ? 's' : '') + ' \u00b7 ' +
     durText(yrs) +
     (E.done ? ' \u00b7 finished' : ' \u00b7 running'));

  const meth = mk(side, 'details', 'method');
  mk(meth, 'summary', '', 'Method');
  mk(meth, 'p', '', 'Each world gets its own seed and is run twice, once left alone (the control) and once with the change. ' +
     'Both runs have the same map and the same starting animals, so the change is the only real difference between them. ' +
     'For each species I take its average population over the last 35% of the run, which evens out the seasons. ' +
     'Then a paired t-test (two-sided) checks if the difference is real, the effect size is Hedges\u2019 g, ' +
     'and the p-values get corrected with Holm\u2019s method since every species is tested at once. The bands on the charts are 95% confidence intervals.');
  if (!E.done) {
    const pr = mk(side, 'div', 'labprog');
    let done = 0, tot = 0; E.runs.forEach(function (r) { done += r.day; tot += E.days; });
    const nC = commonDays(E), dC = nC ? (E.runs[0].daily[nC - 1] || {}).day : 0;
    mk(pr, 'div', '', 'Running. Every world is up to day ' + (dC || 0) + ' of ' + E.days + '.');
    const bar = mk(pr, 'div', 'bar'); mk(bar, 'i').style.width = (done / tot * 100).toFixed(1) + '%';
    mk(pr, 'p', 'note', 'The charts fill in as the worlds report back. The stats might still change until it finishes.');
  }
  const M = lab.metric || 'pop', MD = METRICS[M];
  mk(side, 'h4', '', 'Measure');
  metricPicker(side, renderLab);
  const rows = expTable(E, M);
  if (lab.sp < 0 || !rows.some(function (r) { return r.s === lab.sp; })) {
    const first = rows.find(function (r) { return !r.removed && (M === 'env' || E.ex.focus.indexOf(SP[r.s].key) >= 0); }) || rows[0];
    lab.sp = first ? first.s : (M === 'env' ? 0 : 3);
  }
  mk(side, 'h4', '', M === 'pop' ? 'Results by species' : M === 'env' ? 'The valley' : MD.name + ', by species');
  if (M !== 'pop' && M !== 'env') mk(side, 'p', 'note', MD.name + ': ' + MD.unit + ', averaged over the last 35% of the run. If a species has no adults left in a world, that world is skipped for it.');
  if (E.worlds < 3) mk(side, 'p', 'note warn', 'With ' + E.worlds + ' world' + (E.worlds > 1 ? 's' : '') + ' it probably won\'t pick anything up. Use 5 worlds if you want results you can trust.');
  const tbl = mk(mk(side, 'div', 'tablewrap'), 'table', 'labtable');
  const hr = mk(mk(tbl, 'thead'), 'tr');
  [M === 'env' ? 'Measure' : 'Species', 'Control', 'Change', M === 'pop' ? '\u0394 % [95% CI]' : '\u0394 [95% CI]', 'g', 'p (Holm)'].forEach(function (h) { mk(hr, 'th', '', h); });
  const dp = M === 'env' ? 1 : MD.dp;
  const tb = mk(tbl, 'tbody');
  rows.forEach(function (r) {
    const tr = mk(tb, 'tr', (r.s === lab.sp ? 'on ' : '') + 'v-' + r.verdict);
    tr.onclick = function () { lab.sp = r.s; renderLab(); };
    const td0 = mk(tr, 'td'); const dot = mk(td0, 'i', 'dot'); dot.style.background = rowColor(r.s, M); td0.appendChild(document.createTextNode(rowName(r.s, M)));
    mk(tr, 'td', 'num', fmtN(r.mc, dp) + (isFinite(r.sdc) ? ' \u00b1' + fmtN(r.sdc, dp) : ''));
    mk(tr, 'td', 'num', fmtN(r.mt, dp) + (isFinite(r.sdt) ? ' \u00b1' + fmtN(r.sdt, dp) : ''));
    if (M === 'pop') mk(tr, 'td', 'num', r.removed ? 'removed' : (isFinite(r.pct) ? (r.pct > 0 ? '+' : '') + fmtN(r.pct, 0) : '\u2013') +
       (isFinite(r.pctLo) ? ' [' + fmtN(r.pctLo, 0) + ', ' + fmtN(r.pctHi, 0) + ']' : ''));
    else mk(tr, 'td', 'num', r.removed ? (r.setLabel || 'removed') : (r.md > 0 ? '+' : '') + fmtN(r.md, dp + 1) + (isFinite(r.lo) ? ' [' + fmtN(r.lo, dp + 1) + ', ' + fmtN(r.hi, dp + 1) + ']' : ''));
    mk(tr, 'td', 'num', r.removed ? '' : fmtN(r.g, 2));
    mk(tr, 'td', 'num', r.removed ? '' : fmtP(r.p) + (isFinite(r.pHolm) ? ' (' + fmtP(r.pHolm) + ')' : ''));
  });
  mk(side, 'p', 'note', 'Control and change are the mean \u00b1 SD over all the worlds. Highlighted rows are still significant after the correction (p < 0.05 after Holm). Click a row to graph it.');
  const legend = mk(side, 'div', 'labkey');
  [['v-sig', 'significant'], ['v-nominal', 'only before correction'], ['v-none', 'no effect']].forEach(function (k) { const sp = mk(legend, 'span', k[0]); mk(sp, 'i'); sp.appendChild(document.createTextNode(k[1])); });

  const s = lab.sp, ser = expSeries(E, s, M), row = rows.find(function (r) { return r.s === s; });
  const top = mk(main, 'div', 'labcharthead');
  mk(top, 'h3', '', M === 'pop' ? SP[s].name + ' population' : M === 'env' ? ENVS[s][0] : SP[s].name + ': ' + MD.name.toLowerCase());
  if (row) mk(top, 'span', 'pill v-' + row.verdict, verdictText(row));
  const key = mk(main, 'div', 'labkey');
  [[COL_C, 'control (untouched)'], [COL_T, 'with the change']].forEach(function (k) { const sp = mk(key, 'span'); mk(sp, 'i').style.background = k[0]; sp.appendChild(document.createTextNode(k[1])); });
  mk(key, 'span', 'muted', 'thin lines are single worlds \u00b7 thick is the mean \u00b7 band is the 95% CI \u00b7 \u25b2\u25bc peaks and lows \u00b7 shaded is winter');
  const host = mk(main, 'div', 'labchart');
  lab.chart = TSChart(host, 300);
  const explain = mk(main, 'div', 'explain');
  explain.innerHTML = '<p class="note">Click a peak (\u25b2), a low (\u25bc) or anywhere on the line to see what caused the change there. It shows births, animals moving in, and deaths by cause and by predator for both sides.</p>';
  lab.chart.set({
    days: ser.days, yTitle: rowUnit(s, M), markFor: M === 'pop' ? 1 : -1, minMove: MD.move,
    series: [
      { name: 'control', color: COL_C, y: ser.bc.y, lo: ser.bc.lo, hi: ser.bc.hi, reps: E.worlds > 1 ? ser.C : null, width: 2.5 },
      { name: 'change', color: COL_T, y: ser.bt.y, lo: ser.bt.lo, hi: ser.bt.hi, reps: E.worlds > 1 ? ser.T : null, width: 2.5 }
    ],
    onPick: function (a, b, mark) { if (M !== 'env') explainExp(explain, E, s, a, b, mark); }
  });
  if (M !== 'pop') explain.innerHTML = M === 'env' ? '<p class="note">The valley itself, saved once a day in every world.</p>' : '<p class="note">Click a stretch of the curve to see births and deaths of ' + plural(SP[s].name.toLowerCase()) + ' over it.</p>';
  mk(main, 'h4', '', 'Difference (change minus control, matched by world)');
  const host2 = mk(main, 'div', 'labchart');
  lab.diff = TSChart(host2, 150);
  lab.diff.set({ days: ser.days, zero: true, yTitle: '\u0394 ' + rowUnit(s, M), markFor: -1,
    series: [{ name: 'difference', color: COL_T, y: ser.bd.y, lo: ser.bd.lo, hi: ser.bd.hi, reps: E.worlds > 1 ? ser.D : null, width: 2 }],
    onPick: function (a, b) { lab.chart.select(a, b); if (M !== 'env') explainExp(explain, E, s, a, b, null); } });
  mk(main, 'p', 'note', 'Where the band doesn\'t cross zero, the change really did move this ' + (M === 'pop' ? 'population' : 'measure') + ', more than the normal differences between worlds would.');

  if (E.done && M !== 'env') {
    mk(main, 'h4', '', 'Inherited traits at the end (' + plural(SP[s].name.toLowerCase()) + ')');
    const tt = mk(main, 'table', 'labtable small');
    const h2 = mk(mk(tt, 'thead'), 'tr'); ['Trait', 'Control', 'Change', '\u0394 %', 'p'].forEach(function (h) { mk(h2, 'th', '', h); });
    const b2 = mk(tt, 'tbody');
    sim.GENE_NAMES.forEach(function (gn, g) {
      const c = [], t = [];
      for (let w = 0; w < E.worlds; w++) {
        const a = E.runs[w * 2].daily, b = E.runs[w * 2 + 1].daily;
        if (!a || !b) continue;
        const va = a[a.length - 1].genes[s * 6 + g], vb = b[b.length - 1].genes[s * 6 + g];
        if (va > 0 && vb > 0) { c.push(va); t.push(vb); }
      }
      if (!c.length) return;
      const r = paired(c, t), tr = mk(b2, 'tr');
      mk(tr, 'td', '', gn); mk(tr, 'td', 'num', r.mc.toFixed(3)); mk(tr, 'td', 'num', r.mt.toFixed(3));
      mk(tr, 'td', 'num', ((r.mt / r.mc - 1) * 100 >= 0 ? '+' : '') + ((r.mt / r.mc - 1) * 100).toFixed(1)); mk(tr, 'td', 'num', fmtP(r.p));
    });
    mk(main, 'p', 'note', 'Every trait starts at 1.00 (normal for the species). Selection only works one generation at a time, so a short run will barely move them.');
    const r3 = mk(main, 'div', 'row');
    const cp = mk(r3, 'button', 'go', 'Copy all data (CSV)');
    cp.onclick = function () {
      const txt = expCSV(E.res || { runs: E.runs });
      const ok = function () { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy all data (CSV)'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { cp.textContent = 'Can\'t copy here'; });
    };
    const cps = mk(r3, 'button', '', 'Copy results table');
    cps.onclick = function () {
      const lines = ['measure,' + (M === 'env' ? 'variable' : 'species') + ',control_mean,control_sd,change_mean,change_sd,diff,diff_ci_lo,diff_ci_hi,pct,hedges_g,t,df,p,p_holm,n_worlds'];
      rows.forEach(function (r) { lines.push([M, M === 'env' ? ENVS[r.s][0] : SP[r.s].key, r.mc, r.sdc, r.mt, r.sdt, r.md, r.lo, r.hi, r.pct, r.g, r.t, r.n - 1, r.p, r.pHolm, r.n].map(function (v) { return typeof v === 'number' ? (isFinite(v) ? +v.toFixed(5) : '') : v; }).join(',')); });
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lines.join('\n')).then(function () { cps.textContent = 'Copied'; }, function () { cps.textContent = 'Can\'t copy here'; });
    };
  }
}
function ledgerHTML(o, s, title, col) {
  if (!o) return '';
  const tot = o.died.reduce(function (a, b) { return a + b; }, 0);
  let h = '<div class="ledger"><h5><i style="background:' + col + '"></i>' + title + (o.n > 1 ? ' <span>(mean of ' + o.n + ' worlds)</span>' : '') + '</h5>';
  h += '<p>' + ledgerSentence(o, s) + '</p><table><tbody>';
  h += '<tr><td>births</td><td class="num pos">+' + fmtN(o.born, 1) + '</td></tr>';
  if (o.came >= 0.05) h += '<tr><td>arrived from outside</td><td class="num pos">+' + fmtN(o.came, 1) + '</td></tr>';
  CAUSE_NAMES.forEach(function (c, k) { if (o.died[k] >= 0.05) h += '<tr><td>died: ' + c + '</td><td class="num neg">\u2212' + fmtN(o.died[k], 1) + '</td></tr>'; });
  if (o.gone >= 0.05) h += '<tr><td>young that left the valley</td><td class="num neg">\u2212' + fmtN(o.gone, 1) + '</td></tr>';
  if (o.kills.length) h += '<tr><td colspan="2" class="sub">killed by: ' + o.kills.slice(0, 5).map(function (k) { return SP[k[0]].name.toLowerCase() + ' ' + fmtN(k[1], 1); }).join(', ') + '</td></tr>';
  h += '<tr class="tot"><td>net change</td><td class="num">' + (o.end - o.start >= 0 ? '+' : '\u2212') + fmtN(Math.abs(o.end - o.start), 1) + '</td></tr>';
  h += '</tbody></table>';
  if (o.snow > 0.05) h += '<p class="note">Deepest snow in this stretch: ' + Math.round(o.snow * 100) + ' cm.</p>';
  return h + '</div>';
}
function explainExp(box, E, s, a, b, mark) {
  const Lc = [], Lt = [];
  for (let w = 0; w < E.worlds; w++) {
    const dc = E.runs[w * 2].daily, dt = E.runs[w * 2 + 1].daily;
    if (dc) Lc.push(ledger(dc, s, a, b)); if (dt) Lt.push(ledger(dt, s, a, b));
  }
  const oc = sumLedgers(Lc), ot = sumLedgers(Lt);
  const d0 = (E.runs[0].daily[a] || {}).day, d1 = (E.runs[0].daily[b] || {}).day;
  box.innerHTML = '<h4>' + (mark ? (mark.type === 'max' ? 'Run-up to a peak' : 'Run-down to a trough') + ': ' : 'Selected stretch: ') +
    dayLabel(d0) + ' \u2192 ' + dayLabel(d1) + '</h4><div class="ledgers">' +
    ledgerHTML(oc, s, 'Control', COL_C) + ledgerHTML(ot, s, 'With the change', COL_T) + '</div>' +
    '<p class="note">Births are babies born or hatched in the valley. "Other" deaths are things like drowning, fights and accidents. Predation is counted from what each hunter killed.</p>';
}

function renderLabWorld(head, side, main) {
  mk(head, 'h2', '', 'Populations in this valley');
  const D = sim.daily;
  mk(head, 'p', 'labsub', 'World ' + seed + ' \u00b7 day ' + sim.day() + ' \u00b7 one record per day');
  if (lab.sp < 0 && (lab.metric || 'pop') !== 'env') lab.sp = 2;
  if (!lab.worldSp.length) lab.worldSp = [Math.max(0, lab.sp)];
  const M = lab.metric || 'pop', MD = METRICS[M];
  mk(side, 'h4', '', 'Measure');
  metricPicker(side, renderLab);
  if (M === 'env' && (lab.sp < 0 || lab.sp >= ENVS.length)) { lab.sp = 0; lab.worldSp = [0]; }
  if (M !== 'env' && lab.sp < 0) { lab.sp = 2; lab.worldSp = [2]; }
  mk(side, 'h4', '', M === 'env' ? 'Variables' : 'Species');
  const list = mk(side, 'div', 'splist');
  const lastR = D.length ? D[D.length - 1] : null;
  metricRows(M).forEach(function (s) {
    const on = lab.worldSp.indexOf(s) >= 0;
    const b = mk(list, 'button', on ? 'on' : '');
    mk(b, 'i', 'dot').style.background = rowColor(s, M);
    const now = M === 'pop' ? sim.popOf(s) : lastR ? valOf(lastR, s, M) : NaN;
    b.appendChild(document.createTextNode(rowName(s, M) + ' ' + (isFinite(now) ? fmtN(now, M === 'env' ? ENVS[s][2] : MD.dp) : '\u2013')));
    b.onclick = function () {
      const k = lab.worldSp.indexOf(s);
      if (k >= 0 && lab.worldSp.length > 1) lab.worldSp.splice(k, 1); else if (k < 0) lab.worldSp.push(s);
      lab.sp = lab.worldSp.indexOf(s) >= 0 ? s : lab.worldSp[0];
      renderLab();
    };
  });
  mk(side, 'p', 'note', M === 'env' ? 'Pick a few to see them together, like snow depth vs twigs, or temperature vs how much water is frozen.' : M === 'pop' ? 'Pick a few to compare a predator with its prey. The last one you pick gets the peak and low markers.' : 'Pick a few species to compare them. Adults only.');
  const r = mk(side, 'div', 'row seg');
  if (M === 'pop') [[false, 'Count'], [true, 'Log scale']].forEach(function (o) { const b = mk(r, 'button', lab.log === o[0] ? 'on' : '', o[1]); b.onclick = function () { lab.log = o[0]; renderLab(); }; });
  const s = lab.sp, y = popsOf(D, s).filter(function (v) { return isFinite(v); });
  const dpw = M === 'env' ? ENVS[s][2] : MD.dp;
  if (y.length > 2 && M !== 'pop') {
    mk(side, 'h4', '', rowName(s, M) + (M === 'env' ? '' : ': ' + MD.name.toLowerCase()) + ' so far');
    const t = mk(side, 'table', 'labtable small'), tb = mk(t, 'tbody');
    const add = function (k, v) { const tr = mk(tb, 'tr'); mk(tr, 'td', '', k); mk(tr, 'td', 'num', v); };
    const yy = popsOf(D, s);
    let mn = Infinity, mx = -Infinity, mnI = 0, mxI = 0;
    yy.forEach(function (v, k) { if (!isFinite(v)) return; if (v < mn) { mn = v; mnI = k; } if (v > mx) { mx = v; mxI = k; } });
    add('unit', rowUnit(s, M));
    add('now', fmtN(y[y.length - 1], dpw));
    add('mean \u00b1 SD', fmtN(smean(y), dpw + 1) + ' \u00b1 ' + fmtN(ssd(y), dpw + 1));
    add('highest', fmtN(mx, dpw) + ' (' + dayLabel(D[mxI].day) + ')');
    add('lowest', fmtN(mn, dpw) + ' (' + dayLabel(D[mnI].day) + ')');
  }
  if (y.length > 2 && M === 'pop') {
    mk(side, 'h4', '', SP[s].name + ' so far');
    const t = mk(side, 'table', 'labtable small'), tb = mk(t, 'tbody');
    const add = function (k, v) { const tr = mk(tb, 'tr'); mk(tr, 'td', '', k); mk(tr, 'td', 'num', v); };
    let mn = Infinity, mx = -Infinity, mnI = 0, mxI = 0;
    y.forEach(function (v, k) { if (v < mn) { mn = v; mnI = k; } if (v > mx) { mx = v; mxI = k; } });
    add('now', String(sim.popOf(s)));
    add('mean \u00b1 SD', fmtN(smean(y), 1) + ' \u00b1 ' + fmtN(ssd(y), 1));
    add('coefficient of variation', fmtN(ssd(y) / Math.max(1e-9, smean(y)) * 100, 0) + '%');
    add('highest', mx + ' (' + dayLabel(D[mxI].day) + ')');
    add('lowest', mn + ' (' + dayLabel(D[mnI].day) + ')');
    add('carrying capacity (cap)', String(sim.species[s].cap));
    const last = D[D.length - 1], first = D[0];
    if (last.born) {
      add('born in the valley', fmtN(last.born[s] - first.born[s], 0));
      add('arrived from outside', fmtN(last.came[s] - first.came[s], 0));
      CAUSE_NAMES.forEach(function (c, k) { const v = last.died[s * 6 + k] - first.died[s * 6 + k]; if (v > 0) add('died: ' + c, fmtN(v, 0)); });
    }
  }
  const top = mk(main, 'div', 'labcharthead'); mk(top, 'h3', '', lab.worldSp.map(function (q) { return rowName(q, M); }).join(' \u00b7 ') + (M !== 'pop' && M !== 'env' ? ': ' + MD.name.toLowerCase() : ''));
  const host = mk(main, 'div', 'labchart');
  lab.chart = TSChart(host, 360);
  const explain = mk(main, 'div', 'explain');
  explain.innerHTML = '<p class="note">Click a peak (\u25b2) or trough (\u25bc), or anywhere on the curve, to see what drove the change over that stretch.</p>';
  drawWorldChart(explain);
}
function drawWorldChart(explain) {
  const M = lab.metric || 'pop', LG = lab.log && M === 'pop';
  const D = sim.daily, tf = LG ? function (v) { return Math.log10(1 + v); } : function (v) { return v; };
  const ord = lab.worldSp.slice().sort(function (a, b) { return (a === lab.sp) - (b === lab.sp); });
  const series = ord.map(function (q) { return { name: rowName(q, M), color: rowColor(q, M), y: popsOf(D, q).map(tf), width: q === lab.sp ? 2.6 : 1.6 }; });
  lab.chart.set({
    days: D.map(function (r) { return r.day; }), yTitle: LG ? 'log10(1 + individuals)' : rowUnit(lab.sp, M),
    fmt: LG ? function (v) { return String(Math.round(Math.pow(10, v) - 1)); } : null,
    series: series, markFor: M === 'pop' ? series.length - 1 : -1, minMove: LG ? 0.05 : METRICS[M].move,
    onPick: function (a, b, mark) {
      if (M === 'env') return;
      const o = ledger(D, lab.sp, a, b); if (o) o.n = 1;
      const kl = o ? { n: 1, from: o.from, to: o.to, start: o.start, end: o.end, born: o.born, came: o.came, gone: o.gone, died: o.died, kills: o.kills, snow: o.snow } : null;
      let ctx = '';
      if (kl) {
        const rel = [];
        const spc = sim.species[lab.sp];
        for (let p = 0; p < NSP; p++) {
          const preys = sim.species[p].prey.indexOf(lab.sp) >= 0, eats = spc.prey.indexOf(p) >= 0;
          if (!preys && !eats) continue;
          const v0 = D[a].pops[p], v1 = D[b].pops[p];
          rel.push((preys ? 'hunter ' : 'prey ') + SP[p].name.toLowerCase() + ' ' + v0 + '\u2192' + v1);
        }
        if (rel.length) ctx = '<p class="note">Meanwhile: ' + rel.join(' \u00b7 ') + '.</p>';
      }
      explain.innerHTML = '<h4>' + (mark ? (mark.type === 'max' ? 'Run-up to a peak' : 'Run-down to a trough') + ': ' : 'Selected stretch: ') +
        dayLabel(D[a].day) + ' \u2192 ' + dayLabel(D[b].day) + '</h4><div class="ledgers">' +
        ledgerHTML(kl, lab.sp, SP[lab.sp].name, SP[lab.sp].color) + '</div>' + ctx;
    }
  }, true);
}
let labTick = 0;
function labLive() {
  if (!lab.mode || labEl().hidden) return;
  if (++labTick % 30) return;
  if (lab.mode === 'world' && lab.chart) drawWorldChart(document.querySelector('#labmain .explain'));
}
function labExpUpdate() {
  if (lab.mode !== 'exp' || labEl().hidden) return;
  const E = expData(); if (!E) return;
  const a = document.getElementById('labside').scrollTop, b = document.getElementById('labmain').scrollTop;
  renderLab();
  document.getElementById('labside').scrollTop = a; document.getElementById('labmain').scrollTop = b;
}

function linreg(x, y) {
  const n = x.length; if (n < 3) return null;
  const mx = smean(x), my = smean(y);
  let sxx = 0, sxy = 0; for (let k = 0; k < n; k++) { sxx += (x[k] - mx) * (x[k] - mx); sxy += (x[k] - mx) * (y[k] - my); }
  if (sxx <= 0) return null;
  const b = sxy / sxx, a = my - b * mx;
  let sse = 0; for (let k = 0; k < n; k++) { const e = y[k] - a - b * x[k]; sse += e * e; }
  const se = Math.sqrt(sse / (n - 2) / sxx), t = se > 0 ? b / se : Infinity, df = n - 2;
  let lo = 0, hi = 50; for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (tP(m, df) > 0.05) lo = m; else hi = m; }
  return { b: b, a: a, se: se, p: tP(t, df), lo95: b - hi * se, hi95: b + hi * se, n: n };
}
function pText(p) { return !isFinite(p) ? '' : p < 0.001 ? 'p < 0.001' : 'p = ' + p.toFixed(3); }
function yearly(D, f) {
  const Y = sim.cfg.ticksPerDay * sim.cfg.daysPerSeason * 4, out = { x: [], y: [] };
  let cur = -1, s = 0, n = 0;
  const flush = function () { if (n) { out.x.push(cur + 0.5); out.y.push(s / n); } };
  for (const r of D) {
    const yr = Math.floor(r.t / Y), v = f(r);
    if (!isFinite(v)) continue;
    if (yr !== cur) { flush(); cur = yr; s = 0; n = 0; }
    s += v; n++;
  }
  flush();
  return out;
}
function genLength(spec) { return Math.max(0.3, (spec.matureY || 1) + 0.6 * (spec.gestY || 0.3)); }
function renderLabEvo(head, side, main) {
  const D = sim.daily;
  if (lab.sp < 0 || SP[lab.sp].key === 'grasshopper') lab.sp = SP.findIndex(function (x) { return x.key === 'rabbit'; });
  const s = lab.sp, spec = SP[s];
  mk(head, 'h2', '', 'Evolution and genetic health');
  const years = D.length > 1 ? (D[D.length - 1].t - D[0].t) / (sim.cfg.ticksPerDay * sim.cfg.daysPerSeason * 4) : 0;
  const gl = genLength(spec), gens = years / gl;
  mk(head, 'p', 'labsub', 'World ' + seed + ' \u00b7 ' + years.toFixed(1) + ' years \u00b7 ' + spec.name.toLowerCase() + ' generation \u2248 ' + gl.toFixed(1) + ' years, so ' +
     (gens < 1 ? 'less than one generation' : gens.toFixed(1) + ' generations') + ' so far');
  mk(side, 'h4', '', 'Species');
  const list = mk(side, 'div', 'splist');
  for (let q = 0; q < NSP; q++) {
    if (SP[q].key === 'grasshopper') continue;
    const b = mk(list, 'button', q === s ? 'on' : '');
    mk(b, 'i', 'dot').style.background = SP[q].color;
    b.appendChild(document.createTextNode(SP[q].name + ' ' + sim.popOf(q)));
    b.onclick = function () { lab.sp = q; renderLab(); };
  }
  if (D.length < 3) { mk(main, 'p', 'note', 'It only records once a day, so give it a few days and come back.'); return; }
  const last = D[D.length - 1], first = D[0], o8 = s * 8;
  const ghOf = function (r, k) { return r.gh ? r.gh[o8 + k] : NaN; };
  const F0 = ghOf(first, 0) || 0, F1 = ghOf(last, 0), H0 = ghOf(first, 1) || 0.5, H1 = ghOf(last, 1);
  const neF = gens >= 1 && F1 > F0 + 0.003 ? 1 / (2 * (1 - Math.pow((1 - F1) / (1 - F0), 1 / gens))) : NaN;
  const neH = gens >= 1 && H1 < H0 * 0.995 ? 1 / (2 * (1 - Math.pow(H1 / H0, 1 / gens))) : NaN;
  const came = last.came ? last.came[s] - first.came[s] : 0;
  mk(side, 'h4', '', spec.name + ' now');
  const t1 = mk(side, 'table', 'labtable small'), tb1 = mk(t1, 'tbody');
  const add1 = function (k, v) { const tr = mk(tb1, 'tr'); mk(tr, 'td', '', k); mk(tr, 'td', 'num', v); };
  add1('living', String(sim.popOf(s)));
  add1('mean inbreeding F', fmtN(F1, 3));
  add1('neutral diversity', fmtN(H1 / 0.5 * 100, 0) + '% of founders');
  add1('effective size (from F)', isFinite(neF) ? '\u2248 ' + fmtN(neF, 0) : 'not yet measurable');
  add1('effective size (from diversity)', isFinite(neH) ? '\u2248 ' + fmtN(neH, 0) : 'not yet measurable');
  add1('arrived from outside', String(came));
  mk(side, 'p', 'note', 'Effective size is how many breeders a perfect population would need to lose its diversity this fast. It\'s usually way lower than the actual count, because only a few animals breed and some of them breed a lot.');

  mk(main, 'h3', 'evosec', 'Inherited traits');
  mk(main, 'p', 'note', 'Each line is the mean over every living adult ' + spec.name.toLowerCase() + '. The axis is zoomed in to fit and the dashed line is where it started. The trend is fit to yearly averages and shown per generation, with a 95% interval.');
  const sel = sim.selection(s), gs = sim.geneStats(s);
  const grid = mk(main, 'div', 'evogrid2');
  sim.GENE_NAMES.forEach(function (name, g) {
    const card = mk(grid, 'div', 'evocard2');
    const v0 = sim.geneStart ? sim.geneStart[s * 6 + g] : first.genes[s * 6 + g], v1 = last.genes[s * 6 + g];
    const pct = (v1 / (v0 || 1) - 1) * 100;
    const h = mk(card, 'div', 'h'); mk(h, 'b', '', name);
    mk(h, 'span', Math.abs(pct) < 0.5 ? '' : pct > 0 ? 'up' : 'dn', (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%');
    const host = mk(card, 'div', 'labchart sm');
    const ch = TSChart(host, 150);
    ch.set({ days: D.map(function (r) { return r.day; }), yTitle: 'mean (start = 1.000)', minMove: 0.01, markFor: 0, fit: true, fitMin: 0.02,
      series: [{ name: name, color: GENE_COL[g], width: 2.2,
        y: D.map(function (r) { return r.pops[s] > 0 ? r.genes[s * 6 + g] : NaN; }) },
        { name: 'start', color: 'rgba(255,255,255,.45)', width: 1, dash: [5, 5], y: D.map(function () { return v0; }) }] }, true);
    const yr = yearly(D, function (r) { return r.pops[s] > 0 ? r.genes[s * 6 + g] : NaN; });
    const fit = linreg(yr.x.map(function (x) { return x / gl; }), yr.y);
    const lines = [];
    if (fit) {
      const per = fit.b / (v0 || 1) * 100, lo = fit.lo95 / (v0 || 1) * 100, hi = fit.hi95 / (v0 || 1) * 100;
      const sig = fit.p < 0.05;
      lines.push('<b>Trend:</b> ' + (per >= 0 ? '+' : '') + per.toFixed(2) + '% a generation (95% CI ' + lo.toFixed(2) + ' to ' + hi.toFixed(2) + ', ' + pText(fit.p) + ', ' + fit.n + ' years). ' +
        (sig ? (per > 0 ? 'It\'s actually going up.' : 'It\'s actually going down.') : 'No trend yet that you could tell apart from luck.'));
    } else lines.push('<b>Trend:</b> needs at least three years of data.');
    if (sel) {
      const pc = sel.diff[g] * 100;
      lines.push('<b>Who is breeding:</b> ' + (Math.abs(pc) < 0.3 ? 'the parents from the last two years were about average.' :
        'the parents from the last two years were ' + Math.abs(pc).toFixed(1) + '% ' + (pc > 0 ? 'above' : 'below') + ' average, so selection is pushing it ' + (pc > 0 ? 'up.' : 'down.')));
    }
    const bits = [];
    [[0, 'predators'], [1, 'starvation'], [2, 'disease'], [3, 'old age']].forEach(function (cc) {
      const B = gs.byCause[cc[0]];
      if (B.n >= 8 && gs.alive.n >= 5) {
        const A = gs.alive, m = A.g[g];
        const se = Math.sqrt(B.v[g] / B.n + A.v[g] / A.n);
        const d = (B.g[g] - m) / m * 100, ci = 1.96 * se / m * 100;
        const t = se > 0 ? (B.g[g] - m) / se : 0;
        const df = Math.max(2, Math.min(B.n, A.n) - 1);
        const p = tP(Math.abs(t), df);
        bits.push(cc[1] + ' took ones ' + (d >= 0 ? '+' : '') + d.toFixed(1) + '% \u00b1 ' + ci.toFixed(1) + (p < 0.05 ? ' (' + pText(p) + ')' : ' (no real difference)') + ', n ' + B.n);
      }
    });
    if (bits.length) lines.push('<b>Who dies vs who\'s alive:</b> ' + bits.join('; ') + '.');
    lines.push('<span class="why">' + (EVO_WHY[name] || '') + '</span>');
    const p = mk(card, 'div', 'evotext'); p.innerHTML = lines.map(function (x) { return '<p>' + x + '</p>'; }).join('');
  });

  mk(main, 'h3', 'evosec', 'Genetic health');
  mk(main, 'p', 'note', 'Each of the five birth defects comes from six genes plus whatever happened before it was born (Field notes has more on this). These charts track inbreeding, lost diversity, and how common each defect is right now.');
  const grid2 = mk(main, 'div', 'evogrid2');
  const chartCard = function (title, yTitle, series, text) {
    const card = mk(grid2, 'div', 'evocard2');
    mk(mk(card, 'div', 'h'), 'b', '', title);
    const ch = TSChart(mk(card, 'div', 'labchart sm'), 170);
    ch.set({ days: D.map(function (r) { return r.day; }), yTitle: yTitle, series: series, markFor: 0, minMove: 0.002 }, true);
    const p = mk(card, 'div', 'evotext'); p.innerHTML = text;
  };
  const Fs = D.map(function (r) { return ghOf(r, 0); }), Hs = D.map(function (r) { return ghOf(r, 1) / 0.5 * 100; });
  chartCard('Inbreeding', 'mean F of the living', [{ name: 'F', color: '#e8a35a', width: 2.2, y: Fs }],
    '<p>F is the chance that an animal\u2019s two copies of a gene are actually the same copy, passed down both sides of the family from a shared ancestor. ' +
    (F1 >= 0.125 ? 'At ' + F1.toFixed(3) + ' the average animal is about as inbred as the baby of two half siblings.' :
     F1 >= 0.0625 ? 'At ' + F1.toFixed(3) + ' the average animal is about as inbred as the baby of two first cousins.' :
     F1 >= 0.01 ? 'At ' + F1.toFixed(3) + ' it\'s low but going up, which happens in any closed population.' : 'Still near zero.') +
    (isFinite(neF) ? ' How fast it\'s rising gives an effective size of about ' + Math.round(neF) + '.' : '') +
    (came ? ' ' + came + ' animals moved in from outside, and each one brings new genes and slows this down.' : '') + '</p>');
  chartCard('Neutral diversity', '% of founder heterozygosity', [{ name: 'heterozygosity', color: '#7fc0e8', width: 2.2, y: Hs }],
    '<p>18 genes that don\'t do anything. They only lose variety by random chance (drift), so they show how fast diversity is disappearing without selection getting in the way. ' +
    (isFinite(neH) ? 'Down to ' + Math.round(H1 / 0.5 * 100) + '%, which means an effective size of about ' + Math.round(neH) + '.' : 'Nothing lost yet.') + '</p>');
  const CC = ['#c9d6dc', '#e6c56a', '#e07e7e', '#b49ae0', '#9ad07a'];
  const prevSeries = sim.COND_INFO.map(function (c, k) { return { name: c.name, color: CC[k], width: 1.8, y: D.map(function (r) { return ghOf(r, 3 + k) * 100; }) }; });
  const nowPrev = sim.COND_INFO.map(function (c, k) { return c.name + ' ' + (ghOf(last, 3 + k) * 100).toFixed(1) + '% (start ' + (c.prev * 100).toFixed(1) + '%)'; });
  chartCard('How common each condition is', '% of the living', prevSeries,
    '<p>Now: ' + nowPrev.join(', ') + '. These go up when related animals breed (more chances of two bad copies), when a bad gene gets more common by chance in a small population, and in years when pregnant mothers go hungry. They go back down because the affected animals die young and have fewer babies.</p>');
  chartCard('Harmful recessives', 'loci in two copies, mean', [{ name: 'load', color: '#e07e7e', width: 2.2, y: D.map(function (r) { return ghOf(r, 2); }) }],
    '<p>16 genes have rare versions that are harmless with one copy but almost deadly with two. This hidden load is what causes inbreeding depression. Animals with unrelated parents almost never have two, but the count goes up with inbreeding and back down as selection gets rid of them.</p>');

  mk(main, 'h3', 'evosec', 'Inbreeding depression, measured');
  const O = gs.outbred, I = gs.inbred;
  const tb = mk(mk(main, 'table', 'labtable'), 'tbody');
  const hr = mk(tb, 'tr'); ['', 'young', 'mean F', 'survived ' + Math.round(gs.juvDays) + ' days', 'born with a condition'].forEach(function (x) { mk(hr, 'th', '', x); });
  [[O, 'parents unrelated (F < 0.0625)'], [I, 'parents related (F \u2265 0.0625)']].forEach(function (q) {
    const C = q[0], tr = mk(tb, 'tr');
    mk(tr, 'td', '', q[1]); mk(tr, 'td', 'num', String(C.n)); mk(tr, 'td', 'num', C.n ? C.F.toFixed(3) : '\u2013');
    mk(tr, 'td', 'num', C.n ? (C.surv / C.n * 100).toFixed(0) + '%' : '\u2013');
    mk(tr, 'td', 'num', C.n ? (C.cond / C.n * 100).toFixed(1) + '%' : '\u2013');
  });
  let msg;
  if (I.n < 15 || O.n < 15) msg = 'Not enough babies from related parents yet (' + I.n + ') to measure this. It takes a few generations in a closed valley.';
  else {
    const so = O.surv / O.n, si = I.surv / I.n;
    const B = si > 0 && so > 0 && I.F > O.F ? -Math.log(si / so) / (I.F - O.F) : NaN;
    msg = 'Babies of related parents survived ' + (si * 100).toFixed(0) + '% against ' + (so * 100).toFixed(0) + '% and had a birth defect ' +
      (O.cond ? ((I.cond / I.n) / (O.cond / O.n)).toFixed(1) + '\u00d7 as often' : (I.cond ? 'when babies of unrelated parents never did' : 'no more often')) + '. ' +
      (isFinite(B) ? 'That works out to about ' + B.toFixed(1) + ' lethal equivalents per gamete for early survival (wild mammals are usually around 1 to 6).' : '');
  }
  mk(main, 'p', 'note', msg);
}

function famSnap(L, px) {
  const key = SP[L.sp].key;
  const cv = document.createElement('canvas'); cv.className = 'snap';
  const img0 = sheetOf(key, L.sex ? 1 : 0)[0][0];
  let tone = Math.max(-2, Math.min(2, Math.round((L.genes[5] - 1) / 0.09)));
  if (L.geno) {
    if (sim.genoCopiesOf(L.geno, 2) === 2) tone = 5;
    else if (key === 'wolf' && sim.genoCopiesOf(L.geno, 3) >= 1) tone = -5;
  }
  const img = coatFrame(img0, tone);
  const sz = 0.82 + 0.18 * (L.genes[3] || 1);
  const sc = Math.max(1, Math.floor(px / Math.max(img.width, img.height) * sz));
  cv.width = px; cv.height = Math.round(px * 0.8);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  if (L.died >= 0) g.filter = 'grayscale(0.9) brightness(0.75)';
  const w = img.width * sc, h = img.height * sc;
  g.drawImage(img, Math.round((cv.width - w) / 2), Math.round(cv.height - h - 2), w, h);
  return cv;
}
function famStatus(L) {
  const TPD = sim.cfg.ticksPerDay;
  if (L.died >= 0) return 'died ' + dayLabel(Math.floor(L.died / TPD)).replace(', year', ' Y') + ' \u00b7 ' + (L.cause || 'unknown');
  return 'alive \u00b7 ' + ageText(sim.tick - L.born);
}
function famCard(id, size, onPick) {
  const L = id > 0 ? sim.lineage(id) : null;
  const c = document.createElement('button');
  c.className = 'fcard2' + (size === 'big' ? ' big' : '');
  if (!L) {
    c.classList.add('none'); c.disabled = true;
    c.innerHTML = '<span class="who">' + (id === 0 ? 'Founder' : 'Unknown') + '</span><span class="st">' +
      (id === 0 ? 'was here at the start, or moved in from outside' : 'not recorded') + '</span>';
    return c;
  }
  if (L.died >= 0) c.classList.add('dead');
  c.appendChild(famSnap(L, size === 'big' ? 120 : size === 'mini' ? 40 : 64));
  const who = document.createElement('span'); who.className = 'who';
  who.textContent = (L.sex ? '\u2642 ' : '\u2640 ') + famTag(id);
  c.appendChild(who);
  const st = document.createElement('span'); st.className = 'st'; st.textContent = famStatus(L); c.appendChild(st);
  if (size === 'mini') {
    const SH0 = ['blind', 'bad leg', 'heart', 'spine', 'palate'], tg = [];
    for (let k = 0; k < 5; k++) if (L.cond & (1 << k)) tg.push(SH0[k]);
    if (tg.length) { const t = document.createElement('span'); t.className = 'st condtag'; t.textContent = tg.join(' \u00b7 '); c.appendChild(t); }
    c.classList.add('mini');
    if (onPick) c.onclick = function () { onPick(id); }; else c.disabled = true;
    return c;
  }
  const kids = document.createElement('span'); kids.className = 'st';
  let grand = 0; L.children.forEach(function (k) { const C = sim.lineage(k); if (C) grand += C.children.length; });
  kids.textContent = L.kids + ' young' + (grand ? ' \u00b7 ' + grand + ' grandyoung' : '');
  c.appendChild(kids);
  const tags = [];
  const SH = ['blind', 'bad leg', 'heart', 'spine', 'palate'];
  for (let k = 0; k < 5; k++) if (L.cond & (1 << k)) tags.push(SH[k]);
  if (L.F >= 0.0625) tags.push('F ' + L.F.toFixed(2));
  if (tags.length) { const t = document.createElement('span'); t.className = 'st condtag'; t.textContent = tags.join(' \u00b7 '); c.appendChild(t); }
  const gb = document.createElement('span'); gb.className = 'gstrip';
  for (let g = 0; g < 6; g++) {
    const b = document.createElement('i');
    const d = Math.max(-0.3, Math.min(0.3, L.genes[g] - 1));
    b.style.height = Math.round(Math.abs(d) / 0.3 * 10 + 1) + 'px';
    b.style.marginTop = d > 0 ? (11 - Math.round(d / 0.3 * 10)) + 'px' : '11px';
    b.style.background = GENE_COL[g];
    b.title = sim.GENE_NAMES[g] + ' ' + (d >= 0 ? '+' : '') + Math.round(d * 100) + '%';
    gb.appendChild(b);
  }
  c.appendChild(gb);
  if (onPick) c.onclick = function () { onPick(id); };
  c.dataset.fid = id;
  return c;
}
function openFamily(id) { famId = id; lab.famId = id; openLab('family'); }
function renderLabFamily(head, side, main) {
  const id = lab.famId || famId, L = id > 0 ? sim.lineage(id) : null;
  if (!L) { mk(head, 'h2', '', 'Family tree'); mk(side, 'p', '', 'Pick an animal, then hit Family tree on its card.'); return; }
  const spec = SP[L.sp];
  mk(head, 'h2', '', 'Family of ' + famTag(id));
  mk(head, 'p', 'labsub', spec.name + ' \u00b7 ' + (L.sex ? 'male' : 'female') + ' \u00b7 ' + famStatus(L) + ' \u00b7 click anyone to move the tree to them');
  side.appendChild(famCard(id, 'big', null));
  const live = famLiving(id);
  if (live >= 0) {
    const b = mk(side, 'button', 'go', 'Show it on the map');
    b.onclick = function () { closeLab(); picked = live; follow = true; updateInspector(); };
  }
  mk(side, 'h4', '', 'Traits vs its parents and its species');
  const t = mk(side, 'table', 'labtable small'), th = mk(mk(t, 'thead'), 'tr');
  ['Trait', 'Own', 'Parents\u2019 mean', 'Species now'].forEach(function (h) { mk(th, 'th', '', h); });
  const tb = mk(t, 'tbody');
  const M = L.mum > 0 ? sim.lineage(L.mum) : null, D = L.dad > 0 ? sim.lineage(L.dad) : null;
  sim.GENE_NAMES.forEach(function (n, g) {
    const tr = mk(tb, 'tr');
    const pm = M && D ? (M.genes[g] + D.genes[g]) / 2 : M ? M.genes[g] : D ? D.genes[g] : NaN;
    mk(tr, 'td', '', n); mk(tr, 'td', 'num', L.genes[g].toFixed(3)); mk(tr, 'td', 'num', isFinite(pm) ? pm.toFixed(3) : '\u2013');
    mk(tr, 'td', 'num', (sim.geneMeans[L.sp * 6 + g] || 1).toFixed(3));
  });
  mk(side, 'p', 'note', '1.000 is where the species started. A young animal\u2019s traits land near the average of its parents\u2019 plus a little new variation, and that variation is what selection has to work with.');
  if (L.geno !== undefined) {
    mk(side, 'h4', '', 'Born with');
    const cs = [];
    for (let c = 0; c < sim.NCOND; c++) if (L.cond & (1 << c)) cs.push(sim.COND_INFO[c].name);
    mk(side, 'p', '', 'Conditions: ' + (cs.length ? cs.join(', ') : 'none') + '.');
    mk(side, 'p', '', 'Inbreeding coefficient F = ' + (L.F || 0).toFixed(3) + (L.F >= 0.0625 ? ', so its parents were related.' : '.'));
    const coat = [];
    if (sim.genoCopiesOf(L.geno, 2) === 2) coat.push('leucistic'); else if (sim.genoCopiesOf(L.geno, 2) === 1) coat.push('carries leucism');
    if (spec.key === 'wolf') coat.push(sim.genoCopiesOf(L.geno, 3) >= 1 ? 'black' : 'grey');
    if (coat.length) mk(side, 'p', '', 'Coat genes: ' + coat.join(', ') + '.');
  }
  const pick = function (nid) { lab.famId = nid; famId = nid; renderLab(); };
  const tree = mk(main, 'div', 'pedigree');
  const gens = [[id]];
  for (let k = 0; k < 3; k++) {
    const next = [];
    gens[gens.length - 1].forEach(function (x) { const P = x > 0 ? sim.lineage(x) : null; next.push(P ? P.mum : -1, P ? P.dad : -1); });
    if (next.every(function (x) { return x < 0; })) break;
    gens.push(next);
  }
  const names = ['', 'Parents', 'Grandparents', 'Great-grandparents'];
  for (let k = gens.length - 1; k >= 1; k--) {
    const col = mk(tree, 'div', 'pcol');
    mk(col, 'div', 'phead', names[k]);
    gens[k].forEach(function (x) { col.appendChild(famCard(x, 'small', x > 0 ? pick : null)); });
  }
  const mid = mk(tree, 'div', 'pcol focus');
  mk(mid, 'div', 'phead', 'This animal');
  mid.appendChild(famCard(id, 'small', null));
  const many = L.children.length > 6;
  if (L.children.length && !many) {
    const kc = mk(tree, 'div', 'pcol kids');
    mk(kc, 'div', 'phead', 'Young (' + L.children.length + ')');
    L.children.forEach(function (x) { kc.appendChild(famCard(x, 'small', pick)); });
  }
  let litters = null;
  if (many) {
    const groups = new Map();
    L.children.forEach(function (x) { const C = sim.lineage(x); if (!C) return; const k = Math.round(C.born / sim.cfg.ticksPerDay); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); });
    litters = Array.from(groups.entries()).sort(function (a, b) { return a[0] - b[0]; });
    const kc = mk(tree, 'div', 'pcol kids');
    mk(kc, 'div', 'phead', 'Young');
    const sum = mk(kc, 'button', 'fcard2 kidsum');
    const alive = L.children.filter(function (x) { const C = sim.lineage(x); return C && C.died < 0; }).length;
    mk(sum, 'span', 'who', L.children.length + ' young');
    mk(sum, 'span', 'st', litters.length + (litters.length === 1 ? ' litter' : ' litters') + ' \u00b7 ' + alive + ' alive');
    mk(sum, 'span', 'st', 'listed below \u2193');
    sum.onclick = function () { const g = document.getElementById('litters'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }
  requestAnimationFrame(function () { famLines(tree, gens, L); });
  if (litters) {
    const box = mk(main, 'div', 'litters'); box.id = 'litters';
    mk(box, 'h3', 'evosec', 'Young, by litter');
    litters.forEach(function (lt) {
      const kids = lt[1];
      const alive = kids.filter(function (x) { const C = sim.lineage(x); return C && C.died < 0; }).length;
      const row = mk(box, 'div', 'litter');
      const C0 = sim.lineage(kids[0]);
      const other = {}, isDad = L.sex === 1;
      kids.forEach(function (x) { const C = sim.lineage(x); const o = C ? (isDad ? C.mum : C.dad) : 0; if (o) other[o] = 1; });
      const dk = Object.keys(other), role = isDad ? 'mother' : 'father';
      mk(row, 'div', 'lhead', 'Born ' + (C0 ? dayLabel(Math.round(C0.born / sim.cfg.ticksPerDay)) : '?') + ' \u00b7 ' + kids.length + (kids.length === 1 ? ' young' : ' young') +
         ' \u00b7 ' + alive + ' alive' + (dk.length === 1 ? ' \u00b7 ' + role + ' ' + famTag(+dk[0]) : dk.length > 1 ? ' \u00b7 ' + dk.length + ' ' + role + 's' : ''));
      const g = mk(row, 'div', 'lgrid');
      kids.forEach(function (x) { g.appendChild(famCard(x, 'mini', pick)); });
    });
  }
  mk(main, 'p', 'note', 'Each card shows the animal how it looked, with its own coat and size. Grey cards are dead. The coloured strip is its six traits (' +
     sim.GENE_NAMES.join(', ') + '). Above the line means more than its species started with and below means less.');
}
function famLines(tree, gens, L) {
  const old = tree.querySelector('svg'); if (old) old.remove();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'plines');
  const R = tree.getBoundingClientRect();
  svg.setAttribute('width', tree.scrollWidth); svg.setAttribute('height', tree.scrollHeight);
  const cardOf = function (col, k) { const cols = tree.querySelectorAll('.pcol'); return cols[col] ? cols[col].querySelectorAll('.fcard2')[k] : null; };
  const link = function (a, b) {
    if (!a || !b) return;
    const A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
    const x1 = A.right - R.left + tree.scrollLeft, y1 = A.top + A.height / 2 - R.top + tree.scrollTop;
    const x2 = B.left - R.left + tree.scrollLeft, y2 = B.top + B.height / 2 - R.top + tree.scrollTop;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const mx = (x1 + x2) / 2;
    p.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2);
    svg.appendChild(p);
  };
  const G = gens.length - 1;
  for (let k = G; k >= 1; k--) {
    const colIdx = G - k;
    gens[k].forEach(function (x, q) { link(cardOf(colIdx, q), cardOf(colIdx + 1, q >> 1)); });
  }
  const focusCol = G, me = cardOf(focusCol, 0);
  if (L.children.length) tree.querySelectorAll('.pcol.kids .fcard2').forEach(function (c) { link(me, c); });
  const kc = tree.querySelector('.pcol.kids');
  if (kc && !kc.dataset.hooked) { kc.dataset.hooked = '1'; kc.addEventListener('scroll', function () { famLines(tree, gens, L); }, { passive: true }); }
  tree.insertBefore(svg, tree.firstChild);
}

if (window.innerWidth < 780) { zoom = 2; }
showPanel('guide');
start();
requestAnimationFrame(loop);
})();
