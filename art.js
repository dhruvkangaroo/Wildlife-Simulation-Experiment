(function (root) {
'use strict';

const PAL = {
  ink: '#1b1711', ink2: '#33291c', ink3: '#0e0c08',
  white: '#f7f2e6', cream: '#e8d9bd', bone: '#d9cdb4', boneD: '#9c907a', boneOld: '#8a826e',
  gore: '#8e3028', goreL: '#b0463a', goreD: '#5e2420',
  tan: '#d2b48c', tanD: '#a8865f', tanL: '#e6cfac',
  brown: '#8a6540', brownD: '#5e4228', brownL: '#b08457',
  bear: '#6b4a34', bearL: '#8a6246', bearD: '#412c1d',
  moose: '#5e4530', mooseL: '#7a5c40', mooseD: '#36261a',
  rust: '#e07b3c', rustD: '#a8491a', rustL: '#f0a060',
  grey: '#9aa0ab', greyD: '#5e6570', greyL: '#c9ced6',
  crow: '#3b3b46', crowL: '#5a5a69', sheen: '#5d6f92',
  fish: '#5fa8c8', fishL: '#93cfe6', fishD: '#36748f', belly: '#eef3f6',
  g1: '#8cc455', g2: '#6aa43c', g3: '#4b7f2a', g4: '#33601f', g5: '#20431a',
  aut1: '#e0a33c', aut2: '#c4702a', aut3: '#9c4a22', aut4: '#d8c44a',
  w1: '#5a9ac8', w2: '#3d74a8', w3: '#27527e', ice: '#b9d8e8',
  sand: '#cbb38a', r1: '#9e9686', r2: '#736b5f', r3: '#4a443b',
  pink: '#dd93a2', red: '#c4452f', yellow: '#f0c04a', gold: '#d8a33a',
  snow: '#eef4f8', snowD: '#c6d6e2',
  lynx: '#ab9573', lynxL: '#c6ad83', lynxD: '#665741', tuft: '#241f18',
  perch: '#e2b64c', perchL: '#f6dc8c', perchD: '#9b7420', bar: '#8a6a1e',
  smelt: '#cbd9e4', smeltL: '#f0f6fa', smeltD: '#8695a3',
  trout: '#bb9f6c', troutL: '#dcc492', troutD: '#6f5c3a', spot: '#d4604a',
  salm: '#bfcad5', salmL: '#e6edf2', salmD: '#7a8691', rose: '#c87a82',
  pike: '#869a56', pikeL: '#b0c37c', pikeD: '#4c5c2e', mark: '#e6e8c4',
  bvr: '#6d4b31', bvrL: '#8c6744', bvrD: '#432d1c', tail: '#3a2a1f'
};

function P(w, h) { return { w: w, h: h, d: new Array(w * h).fill(null) }; }
function px(p, x, y, c) { x |= 0; y |= 0; if (!c || x < 0 || y < 0 || x >= p.w || y >= p.h) return; p.d[y * p.w + x] = c; }
function gx(p, x, y) { return (x < 0 || y < 0 || x >= p.w || y >= p.h) ? null : p.d[y * p.w + x]; }
function ell(p, cx, cy, rx, ry, c) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1.04) px(p, x, y, c);
    }
}
function cap(p, x0, y0, x1, y1, r, c) {
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2.2));
  for (let i = 0; i <= n; i++) { const t = i / n; ell(p, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, c); }
}
function taper(p, pts, c) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.2));
    for (let k = 0; k <= n; k++) { const t = k / n;
      ell(p, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[2] + (b[2] - a[2]) * t, c); }
  }
}
function tri(p, ax, ay, bx, by, cx2, cy2, c) {
  const minx = Math.floor(Math.min(ax, bx, cx2)), maxx = Math.ceil(Math.max(ax, bx, cx2));
  const miny = Math.floor(Math.min(ay, by, cy2)), maxy = Math.ceil(Math.max(ay, by, cy2));
  const sg = function (x, y, x1, y1, x2, y2) { return (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2); };
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    const d1 = sg(x, y, ax, ay, bx, by), d2 = sg(x, y, bx, by, cx2, cy2), d3 = sg(x, y, cx2, cy2, ax, ay);
    if (!(((d1 < 0) || (d2 < 0) || (d3 < 0)) && ((d1 > 0) || (d2 > 0) || (d3 > 0)))) px(p, x, y, c);
  }
}
function shade(p, base, light, dark) {
  const cols = [];
  for (let x = 0; x < p.w; x++) {
    let top = -1, bot = -1;
    for (let y = 0; y < p.h; y++) if (gx(p, x, y) === base) { if (top < 0) top = y; bot = y; }
    cols.push([top, bot]);
  }
  for (let x = 0; x < p.w; x++) {
    const t = cols[x][0], b = cols[x][1];
    if (t < 0) continue;
    if (light) px(p, x, t, light);
    if (dark && b > t + 1) px(p, x, b, dark);
  }
}
function outline(p, c) {
  const copy = p.d.slice();
  const at = function (x, y) { return (x < 0 || y < 0 || x >= p.w || y >= p.h) ? null : copy[y * p.w + x]; };
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (copy[y * p.w + x]) continue;
    if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) px(p, x, y, c);
  }
}
function eye(p, x, y, c) { px(p, x, y, c || PAL.ink3); p.eye = [x | 0, y | 0]; }

const A = {};
const NF = 8;
const TAU = 6.2831853;
function ph(f) { return (f % NF) / NF * TAU; }
function gait(f, amp) { const a = ph(f); return [Math.sin(a) * amp, -Math.sin(a) * amp]; }
function gallop(f, amp) {
  const a = ph(f);
  const fr = Math.sin(a) * amp * 1.25;
  const bk = Math.sin(a + 2.35) * amp * 1.25;
  const lift = Math.max(0, Math.sin(a + 1.15)) * (0.9 + amp * 0.42);
  return [fr, bk, lift];
}
function bobOf(f, amt) { return -Math.round((0.5 + 0.5 * Math.sin(ph(f) * 2)) * (amt === undefined ? 1 : amt)); }
function breath(f) { return -Math.round(0.5 + 0.5 * Math.sin(ph(f))) * 0.5; }
function dip(f, amt) { return (0.5 + 0.5 * Math.sin(ph(f))) * amt; }
function lap(f, amt) { return (0.5 + 0.5 * Math.sin(ph(f) * 2)) * amt; }

A.grasshopper = function (f, pose, v) {
  const p = P(9, 7);
  const hop = pose === 2 ? -Math.round(1 + Math.sin(ph(f)) * 1) : bobOf(f, 1);
  const y = 5 + hop;
  cap(p, 4.6, y, 2.6, y - 2.2, 0.55, PAL.g3);
  cap(p, 2.6, y - 2.2, 1.2, y + 0.8, 0.5, PAL.g3);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 4.4, y - 0.6, 2.6, 1.25 * belly, PAL.g1);
  ell(p, 6.6, y - 1.0, 1.3, 1.1, PAL.g1);
  shade(p, PAL.g1, '#c2e884', PAL.g3);
  cap(p, 7.4, y - 1.8 + Math.sin(ph(f)) * 0.4, 8.6, y - 3.0 + Math.sin(ph(f)) * 0.8, 0.35, PAL.g3);
  outline(p, PAL.ink);
  eye(p, 7.0, y - 1.2);
  return p;
};

function fishBody(L, D, base, light, dark, mark) {
  const w = Math.round(L * 3.1), h = Math.round(D * 3.8);
  return function (f, pose, v) {
    const p = P(w, h);
    const amp = pose === 2 ? 2.0 : (pose === 3 ? 0.7 : 1.3);
    const wig = Math.sin(ph(f)) * amp * (mark && mark.stiff ? mark.stiff : 1);
    const y = h / 2, cx = L * 1.55, belly = (v & 2) ? 1.25 : 1;
    tri(p, cx - L * 0.95, y + wig * 0.4, cx - L * 1.4, y - D * 1.15 + wig,
        cx - L * 1.4, y + D * 1.15 + wig, dark);
    ell(p, cx, y, L, D * belly, base);
    tri(p, cx - L * 0.2, y - D * 0.85, cx + L * 0.45, y - D * 0.75, cx + L * 0.1, y - D * 1.6, dark);
    shade(p, base, light, dark);
    ell(p, cx + L * 0.05, y + D * 0.66, L * 0.7, D * 0.38, PAL.belly);
    cap(p, cx - L * 0.3, y + D * 0.8 + wig * 0.3, cx + L * 0.25, y + D * 0.9 + wig * 0.3, 0.5, dark);
    if (mark && mark.bars) for (const k of [-0.42, 0.12]) {
      const hgt = D * 0.62 * Math.sqrt(Math.max(0, 1 - k * k * 1.6));
      cap(p, cx + k * L, y - hgt, cx + k * L, y + hgt * 0.5, 0.4, mark.bars);
    }
    if (mark && mark.spots) for (const k of [[-0.45, -0.3], [0.05, 0.18], [0.45, -0.22]])
      px(p, Math.round(cx + k[0] * L), Math.round(y + k[1] * D), mark.spots);
    if (mark && mark.flank)
      cap(p, cx - L * 0.35, y + D * 0.05, cx + L * 0.45, y + D * 0.05, 0.45, mark.flank);
    outline(p, PAL.ink);
    eye(p, Math.round(cx + L * 0.72), Math.round(y - D * 0.32), PAL.ink3);
    px(p, Math.round(cx + L * 0.92), Math.round(y - D * 0.5), PAL.white);
    return p;
  };
}
A.perch  = fishBody(4.2, 2.2, PAL.perch, PAL.perchL, PAL.perchD, { bars: PAL.perchD });
A.smelt  = fishBody(3.2, 1.5, PAL.smelt, PAL.smeltL, PAL.smeltD, null);
A.trout  = fishBody(4.4, 2.0, PAL.trout, PAL.troutL, PAL.troutD, { spots: PAL.spot });
A.salmon = fishBody(5.2, 2.1, PAL.salm, PAL.salmL, PAL.salmD, { flank: PAL.rose });
A.pike   = fishBody(6.4, 1.8, PAL.pike, PAL.pikeL, PAL.pikeD, { spots: PAL.mark, stiff: 0.55 });

A.fishorig = function (f, pose, v) {
  const p = P(13, 8);
  const amp = pose === 2 ? 2.0 : (pose === 3 ? 0.7 : 1.3);
  const wig = Math.sin(ph(f)) * amp;
  const y = 4;
  tri(p, 2.4, y + wig * 0.4, 0.6, y - 2.4 + wig, 0.6, y + 2.4 + wig, PAL.fishD);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 6.4, y, 4.2, 2.1 * belly, PAL.fish);
  tri(p, 5.6, y - 1.8, 8.2, y - 1.6, 6.8, y - 3.4, PAL.fishD);
  shade(p, PAL.fish, PAL.fishL, PAL.fishD);
  ell(p, 6.6, y + 1.4, 3.0, 0.8, PAL.belly);
  cap(p, 5.0, y + 1.6 + wig * 0.3, 7.4, y + 1.8 + wig * 0.3, 0.5, PAL.fishD);
  outline(p, PAL.ink);
  eye(p, 9.6, y - 0.5, PAL.ink3);
  px(p, 9.9, y - 0.9, PAL.white);
  return p;
};

A.rabbit = function (f, pose, v) {
  const p = P(15, 15), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1.4 + Math.sin(ph(f)) * 1.4) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 1.8) : gait(f, 0.8));
  const hd = pose === 1 ? 2.0 + dip(f, 1.0) : pose === 4 ? 3.1 + lap(f, 0.5)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 10 + bob - (L[2] || 0) + (rest ? 2.6 : 0);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 2.0, y - 2.0, 1.7, 1.7 * belly, PAL.white);
  ell(p, 4.8, y - 1.8, 3.3, 3.0, PAL.tan);
  ell(p, 8.2, y - 1.1, 3.1, 2.3, PAL.tan);
  ell(p, 10.9, y - 2.8 + hd, 2.3, 2.1, PAL.tan);
  if (rest) {
    cap(p, 10.4, y - 4.0, 7.6, y - 4.6, 0.85, PAL.tan);
    cap(p, 10.8, y - 3.4, 8.0, y - 3.4, 0.8, PAL.tan);
  } else {
    const flick = Math.sin(ph(f)) * 0.5;
    cap(p, 10.2, y - 4.3 + hd * 0.5, 9.4 - flick, y - 7.4 + hd * 0.4, 0.9, PAL.tan);
    cap(p, 11.9, y - 4.3 + hd * 0.5, 12.5 + flick, y - 7.6 + hd * 0.4, 0.95, PAL.tan);
  }
  shade(p, PAL.tan, PAL.cream, PAL.tanD);
  if (!rest) cap(p, 11.9, y - 5.0 + hd * 0.5, 12.4, y - 7.2 + hd * 0.4, 0.38, PAL.pink);
  ell(p, 7.8, y + 0.8, 2.6, 0.9, PAL.cream);
  if (rest) cap(p, 5.6, y + 1.6, 8.6, y + 1.6, 0.8, PAL.tanD);
  else {
    cap(p, 4.9 + L[0], y + 1.5, 4.9 + L[0] * 1.4, y + 3.7, 0.85, PAL.tanD);
    cap(p, 9.4 + L[1], y + 1.3, 9.4 + L[1] * 1.4, y + 3.7, 0.75, PAL.tanD);
  }
  ell(p, 12.6, y - 2.3 + hd, 1.0, 0.9, PAL.cream);
  outline(p, PAL.ink);
  eye(p, 11.6, y - 3.4 + hd);
  return p;
};

A.fox = function (f, pose, v) {
  const p = P(22, 15), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1 + Math.sin(ph(f)) * 1) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 2.4) : gait(f, 1.5));
  const hd = pose === 1 ? 2.4 + dip(f, 1.2) : pose === 4 ? 3.5 + lap(f, 0.6)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 9 + bob - (L[2] || 0) + (rest ? 2.4 : 0);
  if (rest) cap(p, 6.0, y + 1.6, 15.0, y + 1.8, 1.8, PAL.rustL);
  else {
    const sway = Math.sin(ph(f)) * 0.9;
    cap(p, 5.2, y + 1.2, 1.4 - sway, y - 3.0 + sway * 0.5, 1.9, PAL.rustL);
    ell(p, 1.7 - sway, y - 3.2 + sway * 0.5, 1.5, 1.4, PAL.white);
  }
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 10.2, y, 5.8, 2.7 * belly, PAL.rust);
  ell(p, 16.2, y - 2.6 + hd, 2.5, 2.2, PAL.rust);
  tri(p, 18.0, y - 3.0 + hd, 21.0, y - 1.5 + hd, 17.8, y - 0.7 + hd, PAL.rust);
  tri(p, 14.6, y - 4.4 + hd, 15.2, y - 8.0 + hd, 17.2, y - 4.6 + hd, PAL.rust);
  tri(p, 16.8, y - 4.4 + hd, 18.2, y - 8.3 + hd, 19.4, y - 4.6 + hd, PAL.rust);
  shade(p, PAL.rust, PAL.rustL, PAL.rustD);
  ell(p, 10.5, y + 2.0, 4.0, 1.2, PAL.cream);
  if (rest) cap(p, 8.0, y + 2.4, 13.0, y + 2.4, 0.8, PAL.rustD);
  else {
    cap(p, 7.2 + L[0], y + 2.3, 7.2 + L[0] * 1.5, y + 4.7, 0.9, PAL.ink2);
    cap(p, 13.2 + L[1], y + 2.3, 13.2 + L[1] * 1.5, y + 4.7, 0.9, PAL.ink2);
    cap(p, 8.4 + L[1], y + 2.3, 8.4 + L[1] * 1.4, y + 4.7, 0.8, PAL.rustD);
    cap(p, 14.2 + L[0], y + 2.3, 14.2 + L[0] * 1.4, y + 4.7, 0.8, PAL.rustD);
  }
  outline(p, PAL.ink);
  eye(p, 16.8, y - 3.2 + hd);
  px(p, 20.8, y - 1.6 + hd, PAL.ink3);
  return p;
};

A.lynx = function (f, pose, v) {
  const p = P(25, 22), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1.4 + Math.sin(ph(f)) * 1.3) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 2.6) : gait(f, 1.4));
  const hd = pose === 1 ? 3.0 + dip(f, 1.2) : pose === 4 ? 4.2 + lap(f, 0.6) : pose === 5 ? -1.5 - dip(f, 0.8)
          : pose === 6 ? 1.8 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 14 + bob - (L[2] || 0) + (rest ? 3.0 : 0);
  const big = (v & 1) ? 1.07 : 1;
  const belly = (v & 2) ? 1.28 : 1;

  if (rest) { cap(p, 6.2, y - 0.6, 4.2, y - 0.4, 1.4, PAL.lynx); ell(p, 3.8, y - 0.4, 1.0, 0.95, PAL.tuft); }
  else { cap(p, 6.2, y - 1.6, 4.6, y - 3.0, 1.4, PAL.lynx); ell(p, 4.3, y - 3.3, 1.05, 1.0, PAL.tuft); }

  ell(p, 9.6, y - 2.2, 3.7 * big, 3.1 * belly, PAL.lynx);
  ell(p, 14.8, y - 1.2, 3.3 * big, 2.8 * belly, PAL.lynx);
  cap(p, 10.6, y - 3.6, 15.6, y - 2.6, 1.7, PAL.lynx);
  cap(p, 17.0, y - 2.4, 19.0, y - 5.2 + hd, 1.8, PAL.lynx);

  ell(p, 20.0, y - 5.9 + hd, 2.5, 2.3, PAL.lynx);

  shade(p, PAL.lynx, PAL.lynxL, PAL.lynxD);

  cap(p, 18.3, y - 4.8 + hd, 17.6, y - 2.4 + hd, 0.8, PAL.lynxD);
  cap(p, 21.6, y - 4.6 + hd, 22.3, y - 2.6 + hd, 0.65, PAL.lynxD);

  ell(p, 21.7, y - 4.9 + hd, 1.2, 1.0, PAL.cream);
  px(p, 21, y - 4 + hd, PAL.cream); px(p, 22, y - 4 + hd, PAL.cream);

  tri(p, 18.2, y - 7.0 + hd, 18.2, y - 8.9 + hd, 19.8, y - 7.2 + hd, PAL.lynx);
  tri(p, 20.5, y - 7.2 + hd, 21.9, y - 8.8 + hd, 21.9, y - 6.9 + hd, PAL.lynx);
  px(p, 18, y - 8 + hd, PAL.lynxD); px(p, 22, y - 8 + hd, PAL.lynxD);
  px(p, 18, y - 9 + hd, PAL.tuft); px(p, 22, y - 9 + hd, PAL.tuft);

  ell(p, 12.2, y + 1.0, 4.8, 1.1, PAL.cream);

  px(p, 9, y - 3, PAL.lynxD); px(p, 12, y - 3, PAL.lynxD);
  px(p, 10, y - 1, PAL.lynxD); px(p, 13, y - 1, PAL.lynxD);

  if (rest) {
    cap(p, 9.2, y + 1.9, 15.2, y + 2.1, 1.0, PAL.lynxD);
    ell(p, 16.6, y + 2.1, 1.7, 0.95, PAL.cream);
  } else {
    cap(p, 9.0 + L[0], y + 0.8, 9.0 + L[0] * 1.7, y + 5.4, 1.1, PAL.ink2);
    cap(p, 10.9 + L[1], y + 0.8, 10.9 + L[1] * 1.6, y + 5.2, 0.95, PAL.lynxD);
    cap(p, 15.2 + L[1], y + 1.6, 15.2 + L[1] * 1.6, y + 5.3, 1.0, PAL.ink2);
    cap(p, 16.8 + L[0], y + 1.6, 16.8 + L[0] * 1.5, y + 5.1, 0.9, PAL.lynxD);
    ell(p, 9.0 + L[0] * 1.7, y + 5.8, 1.9, 0.95, PAL.cream);
    ell(p, 15.2 + L[1] * 1.6, y + 5.7, 1.8, 0.9, PAL.cream);
  }
  outline(p, PAL.ink);
  eye(p, 20.4, y - 6.3 + hd);
  px(p, 22, y - 5 + hd, PAL.ink3);
  return p;
};

A.beaver = function (f, pose, v) {
  const p = P(21, 13), rest = pose === 3;
  const bob = rest ? breath(f) : bobOf(f, 0.8);
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 1.5) : gait(f, 1.0));
  const hd = pose === 1 ? 2.0 + dip(f, 0.9) : pose === 4 ? 2.6 + lap(f, 0.5) : pose === 5 ? -1.0 - dip(f, 0.6)
          : pose === 6 ? 1.3 + Math.sin(ph(f) * 2) * 1.2 : 0;
  const y = 8 + bob - (L[2] || 0) + (rest ? 1.6 : 0);
  const slap = pose === 2 ? Math.sin(ph(f)) * 1.4 : 0;
  ell(p, 3.4, y + 1.4 + slap, 3.4, 1.5, PAL.tail);
  px(p, 2, y + 1 + slap, PAL.bvrD); px(p, 4, y + 2 + slap, PAL.bvrD); px(p, 5, y + 1 + slap, PAL.bvrD);
  const belly = (v & 2) ? 1.25 : 1;
  ell(p, 10.4, y, 5.6, 3.2 * belly, PAL.bvr);
  ell(p, 15.4, y - 0.8 + hd, 3.0, 2.5, PAL.bvr);
  ell(p, 18.2, y - 0.2 + hd, 1.6, 1.4, PAL.bvrL);
  ell(p, 14.6, y - 3.0 + hd, 0.95, 0.9, PAL.bvrD);
  shade(p, PAL.bvr, PAL.bvrL, PAL.bvrD);
  ell(p, 10.6, y + 2.4, 3.8, 1.0, PAL.bvrL);
  if (rest) {
    cap(p, 8.4, y + 2.8, 12.8, y + 2.9, 0.8, PAL.bvrD);
  } else {
    cap(p, 8.0 + L[0], y + 2.6, 8.0 + L[0] * 1.4, y + 4.4, 0.95, PAL.bvrD);
    cap(p, 12.8 + L[1], y + 2.6, 12.8 + L[1] * 1.4, y + 4.4, 0.95, PAL.bvrD);
  }
  outline(p, PAL.ink);
  eye(p, 16.2, y - 1.6 + hd);
  px(p, 18.6, y + 0.6 + hd, PAL.gold); px(p, 19.0, y + 0.6 + hd, PAL.gold);
  return p;
};

A.raven = function (f, pose, v) {
  const walk = pose === 7;
  const p = P(15, 13), perch = pose === 3 || pose === 1 || pose === 4 || walk;
  const flap = pose === 2 ? -(2.5 + Math.sin(ph(f)) * 3.5) : (perch ? 0 : -(1.5 + Math.sin(ph(f)) * 2.2));
  const hd = pose === 1 ? 1.2 + dip(f, 0.9) : pose === 4 ? 2.3 + lap(f, 0.45)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const step = walk ? Math.sin(ph(f)) : 0;
  const y = (perch ? 9 : 8) + (walk ? -Math.round(Math.abs(step) * 0.8) : perch ? breath(f) : 0);
  cap(p, 1.6, y + 1.4, 5.2, y + 0.2, 1.3, PAL.crow);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 7.6, y - 0.6, 4.0, 2.4 * belly, PAL.crow);
  ell(p, 11.6, y - 2.6 + hd, 2.0, 1.8, PAL.crow);
  tri(p, 13.0, y - 3.0 + hd, 15.0, y - 2.0 + hd, 13.0, y - 1.2 + hd, PAL.ink2);
  shade(p, PAL.crow, PAL.crowL, PAL.ink3);
  if (perch) {
    taper(p, [[8.4, y - 1.2, 1.9], [5.6, y + 0.2, 1.4]], PAL.crowL);
    if (walk) {
      cap(p, 6.8, y + 2.2, 6.8 + step * 1.6, y + 3.8, 0.5, PAL.ink2);
      cap(p, 8.6, y + 2.2, 8.6 - step * 1.6, y + 3.8, 0.5, PAL.ink2);
    } else {
      cap(p, 6.6, y + 2.2, 6.6, y + 3.6, 0.5, PAL.gold);
      cap(p, 8.8, y + 2.2, 8.8, y + 3.6, 0.5, PAL.gold);
    }
  } else {
    taper(p, [[8.0, y - 1.4, 2.0], [5.4, y - 1.2 + flap, 1.6], [2.6, y - 1.4 + flap * 1.35, 0.9]], PAL.crowL);
    px(p, 5, y - 0.8 + flap, PAL.sheen);
    cap(p, 7.4, y + 1.8, 6.6, y + 2.6, 0.45, PAL.gold);
  }
  outline(p, PAL.ink);
  eye(p, 12.1, y - 3.1 + hd, PAL.white);
  return p;
};

A.eagle = function (f, pose, v) {
  const walk = pose === 7;
  const p = P(30, 18), perch = pose === 3 || pose === 1 || pose === 4 || walk;
  const flap = pose === 2 ? -(3 + Math.sin(ph(f)) * 3.6) : -(1.6 + Math.sin(ph(f)) * 2.4);
  const hd = pose === 1 ? 1.4 + dip(f, 1.0) : pose === 4 ? 2.5 + lap(f, 0.5)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const step = walk ? Math.sin(ph(f)) : 0;
  const y = 11 + (walk ? -Math.round(Math.abs(step) * 0.7) : perch ? breath(f) : 0);
  if (perch) {
    if (walk) taper(p, [[15.0, y - 0.4, 2.2], [10.6, y + 0.4 + step * 0.6, 1.6]], PAL.brownD);
    cap(p, 9.0, y + 3.0, 14.0, y + 2.6, 1.8, PAL.white);
    ell(p, 16.0, y, 4.2, 3.2, PAL.brown);
    taper(p, [[16.0, y - 1.0, 2.6], [12.6, y + 1.6, 2.0]], PAL.brownD);
    shade(p, PAL.brown, PAL.brownL, PAL.brownD);
    ell(p, 17.6, y - 4.0 + hd, 2.4, 2.1, PAL.white);
    tri(p, 19.4, y - 4.4 + hd, 22.4, y - 3.4 + hd, 19.4, y - 2.4 + hd, PAL.gold);
    shade(p, PAL.white, '#ffffff', PAL.bone);
    cap(p, 15.0, y + 3.0, 15.0 + step * 1.8, y + 5.0, 0.7, PAL.gold);
    cap(p, 17.6, y + 3.0, 17.6 - step * 1.8, y + 5.0, 0.7, PAL.gold);
    outline(p, PAL.ink);
    eye(p, 18.2, y - 4.6 + hd);
    return p;
  }
  taper(p, [[14.0, y - 1.0, 2.6], [9.0, y - 1.4 + flap, 2.3], [3.0, y - 1.8 + flap * 1.5, 1.2]], PAL.brownD);
  taper(p, [[15.0, y - 1.0, 2.6], [20.5, y - 1.4 + flap, 2.3], [26.5, y - 1.8 + flap * 1.5, 1.2]], PAL.brownD);
  cap(p, 12.0, y + 2.4, 17.6, y + 2.4, 1.9, PAL.white);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 15.0, y, 4.0, 2.9 * belly, PAL.brown);
  shade(p, PAL.brown, PAL.brownL, PAL.brownD);
  ell(p, 15.0, y - 3.4 + hd, 2.4, 2.1, PAL.white);
  tri(p, 16.8, y - 3.8 + hd, 19.8, y - 2.8 + hd, 16.8, y - 1.8 + hd, PAL.gold);
  shade(p, PAL.white, '#ffffff', PAL.bone);
  outline(p, PAL.ink);
  eye(p, 16.0, y - 3.9 + hd);
  return p;
};

A.deer = function (f, pose, v) {
  const p = P(28, 30), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1.2 + Math.sin(ph(f)) * 1.4) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 2.8) : gait(f, 1.9));
  const hd = pose === 1 ? 10.2 + dip(f, 1.6) : pose === 4 ? 11.7 + lap(f, 0.8)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 16 + bob - (L[2] || 0) + (rest ? 7.4 : 0);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 12.4, y, 6.6, 3.6 * belly, PAL.brownL);
  cap(p, 17.2, y - 1.6, 20.2, y - 6.6 + hd, 2.0, PAL.brownL);
  ell(p, 21.2, y - 7.8 + hd, 2.5, 2.1, PAL.brownL);
  tri(p, 22.6, y - 8.0 + hd, 25.4, y - 6.6 + hd, 22.6, y - 5.4 + hd, PAL.brownL);
  ell(p, 5.8, y - 1.8 + (rest ? 0 : Math.sin(ph(f)) * 0.4), 1.5, 1.4, PAL.white);
  if (v & 1) {
    cap(p, 19.8, y - 9.6 + hd, 19.0, y - 13.0 + hd, 0.5, PAL.bone);
    cap(p, 19.3, y - 11.6 + hd, 17.6, y - 12.4 + hd, 0.45, PAL.bone);
    cap(p, 22.3, y - 9.6 + hd, 23.3, y - 13.2 + hd, 0.5, PAL.bone);
    cap(p, 23.0, y - 11.8 + hd, 24.6, y - 12.6 + hd, 0.45, PAL.bone);
  }
  cap(p, 19.6, y - 9.2 + hd, 18.4, y - 10.6 + hd, 0.75, PAL.brownL);
  cap(p, 22.6, y - 9.2 + hd, 23.9, y - 10.6 + hd, 0.75, PAL.brownL);
  shade(p, PAL.brownL, PAL.cream, PAL.brownD);
  ell(p, 12.4, y + 2.6, 4.8, 1.2, PAL.cream);
  if (rest) cap(p, 8.6, y + 3.2, 16.4, y + 3.2, 1.0, PAL.brown);
  else {
    cap(p, 8.4 + L[0], y + 3.0, 8.4 + L[0] * 1.3, y + 11.4, 0.95, PAL.brown);
    cap(p, 16.4 + L[1], y + 3.0, 16.4 + L[1] * 1.3, y + 11.4, 0.95, PAL.brown);
    cap(p, 10.0 + L[1], y + 3.0, 10.0 + L[1] * 1.2, y + 11.4, 0.8, PAL.brownD);
    cap(p, 17.9 + L[0], y + 3.0, 17.9 + L[0] * 1.2, y + 11.4, 0.8, PAL.brownD);
  }
  outline(p, PAL.ink);
  eye(p, 21.8, y - 8.4 + hd);
  px(p, 25.2, y - 6.7 + hd, PAL.ink3);
  return p;
};

A.wolf = function (f, pose, v) {
  const p = P(28, 18), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1.2 + Math.sin(ph(f)) * 1.4) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 3.0) : gait(f, 2.1));
  const hd = pose === 1 ? 3.0 + dip(f, 1.3) : pose === 4 ? 4.1 + lap(f, 0.65)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 10 + bob - (L[2] || 0) + (rest ? 3.2 : 0);
  if (rest) cap(p, 7.0, y + 2.0, 15.0, y + 2.4, 1.9, PAL.grey);
  else {
    const sway = Math.sin(ph(f)) * 0.8;
    cap(p, 5.6, y + 0.6, 1.6 - sway, y - 3.2 + sway, 2.0, PAL.grey);
  }
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 12.6, y, 7.0, 3.5 * belly, PAL.grey);
  cap(p, 18.0, y - 1.4, 20.8, y - 4.2 + hd, 2.2, PAL.grey);
  ell(p, 21.6, y - 4.8 + hd, 2.9, 2.5, PAL.grey);
  tri(p, 23.4, y - 5.0 + hd, 26.8, y - 3.4 + hd, 23.2, y - 2.4 + hd, PAL.grey);
  tri(p, 19.6, y - 6.6 + hd, 20.0, y - 9.6 + hd, 21.8, y - 6.8 + hd, PAL.grey);
  tri(p, 21.8, y - 6.8 + hd, 23.0, y - 9.8 + hd, 24.0, y - 6.8 + hd, PAL.grey);
  shade(p, PAL.grey, PAL.greyL, PAL.greyD);
  ell(p, 13.0, y + 2.5, 5.2, 1.5, PAL.cream);
  if (rest) cap(p, 9.0, y + 3.2, 17.0, y + 3.2, 1.1, PAL.greyD);
  else {
    cap(p, 8.6 + L[0], y + 2.9, 8.6 + L[0] * 1.4, y + 6.4, 1.15, PAL.greyD);
    cap(p, 16.6 + L[1], y + 2.9, 16.6 + L[1] * 1.4, y + 6.4, 1.15, PAL.greyD);
    cap(p, 10.2 + L[1], y + 2.9, 10.2 + L[1] * 1.3, y + 6.4, 1.0, PAL.ink2);
    cap(p, 18.0 + L[0], y + 2.9, 18.0 + L[0] * 1.3, y + 6.4, 1.0, PAL.ink2);
  }
  outline(p, PAL.ink);
  eye(p, 22.2, y - 5.6 + hd, PAL.yellow);
  px(p, 26.6, y - 3.6 + hd, PAL.ink3);
  return p;
};

A.bear = function (f, pose, v) {
  const p = P(32, 22), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1 + Math.sin(ph(f)) * 1.2) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 2.8) : gait(f, 1.9));
  const hd = pose === 1 ? 3.6 + dip(f, 1.6) : pose === 4 ? 4.7 + lap(f, 0.8)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 12 + bob - (L[2] || 0) + (rest ? 4.4 : 0);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 14.0, y - 0.6, 8.4, 5.0 * belly, PAL.bear);
  ell(p, 10.0, y - 3.8, 4.4, 2.6, PAL.bear);
  ell(p, 23.4, y - 3.0 + hd, 3.6, 3.1, PAL.bear);
  tri(p, 25.8, y - 3.4 + hd, 29.6, y - 1.6 + hd, 25.8, y - 0.4 + hd, PAL.bearL);
  ell(p, 21.6, y - 6.2 + hd, 1.4, 1.3, PAL.bear);
  ell(p, 25.2, y - 6.2 + hd, 1.4, 1.3, PAL.bear);
  ell(p, 3.6, y - 1.0, 1.3, 1.2, PAL.bear);
  shade(p, PAL.bear, PAL.bearL, PAL.bearD);
  if (rest) cap(p, 9.0, y + 4.2, 20.0, y + 4.2, 1.6, PAL.bearD);
  else {
    cap(p, 8.6 + L[0], y + 3.6, 8.6 + L[0] * 1.3, y + 8.4, 1.7, PAL.bearD);
    cap(p, 18.6 + L[1], y + 3.6, 18.6 + L[1] * 1.3, y + 8.4, 1.7, PAL.bearD);
    cap(p, 10.8 + L[1], y + 3.6, 10.8 + L[1] * 1.2, y + 8.4, 1.5, PAL.bear);
    cap(p, 20.4 + L[0], y + 3.6, 20.4 + L[0] * 1.2, y + 8.4, 1.5, PAL.bear);
  }
  outline(p, PAL.ink);
  eye(p, 24.4, y - 3.8 + hd);
  px(p, 29.2, y - 1.8 + hd, PAL.ink3);
  return p;
};

A.moose = function (f, pose, v) {
  const p = P(44, 44), rest = pose === 3;
  const bob = rest ? breath(f) : (pose === 2 ? -Math.round(1.2 + Math.sin(ph(f)) * 1.4) : bobOf(f, 1));
  const L = rest ? [0, 0, 0] : (pose === 2 ? gallop(f, 3.6) : gait(f, 2.5));
  const hd = pose === 1 ? 14.4 + dip(f, 2.0) : pose === 4 ? 16.2 + lap(f, 1.0)  : pose === 5 ? -1.2 - dip(f, 0.7)
          : pose === 6 ? 1.6 + Math.sin(ph(f) * 2) * 1.4 : 0;
  const y = 24 + bob - (L[2] || 0) + (rest ? 10.6 : 0);
  const belly = (v & 2) ? 1.3 : 1;
  ell(p, 18.0, y - 1.0, 10.0, 5.4 * belly, PAL.moose);
  ell(p, 12.0, y - 5.4, 5.4, 3.0, PAL.moose);
  cap(p, 25.0, y - 3.4, 30.0, y - 10.4 + hd, 2.8, PAL.moose);
  ell(p, 32.0, y - 12.0 + hd, 3.4, 2.6, PAL.moose);
  tri(p, 34.2, y - 12.4 + hd, 39.4, y - 9.6 + hd, 34.2, y - 7.6 + hd, PAL.moose);
  cap(p, 32.6, y - 9.4 + hd, 32.2, y - 6.6 + hd, 1.1, PAL.mooseD);
  cap(p, 30.0, y - 13.6 + hd, 28.6, y - 15.4 + hd, 0.9, PAL.moose);
  cap(p, 34.0, y - 13.6 + hd, 35.4, y - 15.4 + hd, 0.9, PAL.moose);
  if (v & 1) {
    tri(p, 29.8, y - 14.6 + hd, 23.4, y - 18.2 + hd, 29.4, y - 19.4 + hd, PAL.bone);
    tri(p, 34.2, y - 14.6 + hd, 40.6, y - 18.2 + hd, 34.6, y - 19.4 + hd, PAL.bone);
    for (let k = 0; k < 3; k++) {
      cap(p, 25.6 - k * 0.9, y - 18.0 + hd, 24.6 - k * 1.1, y - 20.2 - k * 0.5 + hd, 0.45, PAL.bone);
      cap(p, 38.4 + k * 0.9, y - 18.0 + hd, 39.4 + k * 1.1, y - 20.2 - k * 0.5 + hd, 0.45, PAL.bone);
    }
  }
  shade(p, PAL.bone, PAL.cream, PAL.tanD);
  shade(p, PAL.moose, PAL.mooseL, PAL.mooseD);
  if (rest) cap(p, 13.0, y + 4.6, 25.0, y + 4.6, 1.5, PAL.mooseD);
  else {
    cap(p, 12.4 + L[0], y + 4.2, 12.4 + L[0] * 1.3, y + 16.4, 1.5, PAL.mooseD);
    cap(p, 23.4 + L[1], y + 4.2, 23.4 + L[1] * 1.3, y + 16.4, 1.5, PAL.mooseD);
    cap(p, 14.6 + L[1], y + 4.2, 14.6 + L[1] * 1.2, y + 16.4, 1.3, PAL.ink2);
    cap(p, 25.6 + L[0], y + 4.2, 25.6 + L[0] * 1.2, y + 16.4, 1.3, PAL.ink2);
  }
  outline(p, PAL.ink);
  eye(p, 33.0, y - 12.8 + hd);
  px(p, 39.0, y - 9.8 + hd, PAL.ink3);
  return p;
};

const S = {};
const LEAF = [
  [PAL.g2, PAL.g1, PAL.g3],
  [PAL.g2, PAL.g3, PAL.g4],
  [PAL.aut2, PAL.aut1, PAL.aut3],
  [null, null, null]
];

S.tree = function (v, season) {
  const p = P(46, 58);
  const tw = v ? 2.6 : 2.2;
  cap(p, 23, 57, 23, 34, tw, PAL.brownD);
  cap(p, 23, 40, 15, 31, 1.3, PAL.brownD);
  cap(p, 23, 38, 31, 29, 1.3, PAL.brownD);
  cap(p, 23, 46, 17, 39, 1.1, PAL.brownD);
  shade(p, PAL.brownD, PAL.brown, PAL.ink2);
  const L = LEAF[season];
  if (L[0]) {
    const o = v ? 1 : 0;
    ell(p, 23, 20 + o, 16.5, 12.5, L[0]);
    ell(p, 13, 17 + o, 9.0, 7.4, L[1]);
    ell(p, 33, 18 + o, 8.6, 7.0, L[1]);
    ell(p, 23, 10 + o, 9.6, 7.0, L[1]);
    shade(p, L[1], season === 2 ? PAL.aut4 : PAL.g1, L[2]);
    shade(p, L[0], L[1], L[2]);
    if (season === 0) for (let k = 0; k < 7; k++) px(p, 10 + k * 4, 11 + (k % 4) * 4, PAL.pink);
  } else {
    for (let k = 0; k < 7; k++) {
      const a = -2.5 + k * 0.42;
      cap(p, 23, 33, 23 + Math.cos(a) * 15, 33 + Math.sin(a) * 15, 0.75, PAL.brownD);
    }
    for (let k = 0; k < 9; k++) px(p, 10 + (k * 5) % 28, 20 + (k * 7) % 14, PAL.snow);
  }
  outline(p, PAL.ink);
  return p;
};

S.conifer = function (v, season) {
  const p = P(38, 66);
  cap(p, 19, 65, 19, 50, 2.3, PAL.brownD);
  const dark = season === 3 ? '#2a4a26' : PAL.g4, lite = season === 3 ? '#35593048' : PAL.g3;
  for (let k = 0; k < 5; k++) {
    const yy = 54 - k * 8.6, w = 17 - k * 3.0;
    tri(p, 19 - w, yy, 19 + w, yy, 19, yy - 15, k % 2 ? dark : (season === 3 ? '#31543089' : PAL.g3));
  }
  shade(p, PAL.g3, PAL.g2, PAL.g4);
  shade(p, PAL.g4, PAL.g3, PAL.g5);
  if (season === 3) {
    for (let k = 0; k < 5; k++) {
      const yy = 54 - k * 8.6, w = 17 - k * 3.0;
      for (let x = -w; x <= w; x += 2) px(p, 19 + x, yy - Math.abs(x) * 0.12, PAL.snow);
    }
  }
  outline(p, PAL.ink);
  return p;
};

S.bush = function (n, season) {
  const p = P(18, 15);
  const c = season === 3 ? PAL.brownD : (season === 2 ? PAL.aut3 : PAL.g3);
  const c2 = season === 3 ? PAL.brown : (season === 2 ? PAL.aut2 : PAL.g2);
  ell(p, 6.0, 9.5, 4.6, 3.9, c);
  ell(p, 11.6, 9.0, 4.8, 4.1, c);
  ell(p, 8.8, 6.0, 5.0, 3.7, c2);
  shade(p, c2, season === 2 ? PAL.aut1 : PAL.g1, c);
  shade(p, c, c2, PAL.g5);
  outline(p, PAL.ink);
  const spots = [[4, 7], [12, 5], [8, 3], [14, 9], [3, 11], [10, 11]];
  for (let i = 0; i < Math.min(n, 6); i++) {
    px(p, spots[i][0], spots[i][1], PAL.red);
    px(p, spots[i][0] + 1, spots[i][1], PAL.red);
    px(p, spots[i][0], spots[i][1] - 1, '#e8705c');
  }
  if (season === 3) for (let k = 0; k < 4; k++) px(p, 4 + k * 4, 4 + (k % 2) * 2, PAL.snow);
  return p;
};

S.shrub = function (v, season) {
  const p = P(15, 11);
  const c = season === 3 ? PAL.brownD : (season === 2 ? PAL.aut3 : PAL.g3);
  ell(p, 4.8, 7.4, 3.8, 3.0, c);
  ell(p, 9.6, 7.0, 4.0, 3.2, c);
  ell(p, 7.2, 4.6 - (v ? 1 : 0), 3.8, 2.8, season === 2 ? PAL.aut2 : (season === 3 ? PAL.brown : PAL.g2));
  shade(p, c, season === 2 ? PAL.aut1 : PAL.g2, PAL.g5);
  outline(p, PAL.ink);
  if (season === 3) for (let k = 0; k < 3; k++) px(p, 4 + k * 4, 3 + (k % 2), PAL.snow);
  return p;
};

S.fern = function (v, season) {
  const p = P(15, 13);
  const c = season === 3 ? PAL.bone : (season === 2 ? PAL.aut4 : (v ? PAL.g3 : PAL.g4));
  for (let k = -2; k <= 2; k++) {
    const ang = -1.57 + k * 0.42;
    cap(p, 7, 12, 7 + Math.cos(ang) * 6.4, 12 + Math.sin(ang) * 9.0, 0.75, c);
  }
  shade(p, c, PAL.g2, PAL.g5);
  outline(p, PAL.ink2);
  return p;
};

S.log = function (v, season) {
  const p = P(22, 10);
  cap(p, 3, 6, 19, 5.4 + (v ? 0.8 : 0), 2.8, PAL.brown);
  shade(p, PAL.brown, PAL.brownL, PAL.brownD);
  ell(p, 3.2, 6, 1.2, 2.3, PAL.brownD);
  px(p, 3.2, 6, PAL.brownL);
  for (let k = 0; k < 4; k++) px(p, 7 + k * 3.5, 4 + (k % 2), PAL.brownD);
  if (season === 3) for (let k = 0; k < 6; k++) px(p, 4 + k * 3, 3, PAL.snow);
  outline(p, PAL.ink);
  return p;
};

S.rockPile = function (v, season) {
  const p = P(22, 16);
  tri(p, 2, 15, 9, 15, 5.5, 6 - (v ? 1 : 0), PAL.r2);
  tri(p, 6, 15, 15, 15, 11, 4 - (v ? 1 : 0), PAL.r1);
  tri(p, 13, 15, 21, 15, 17.5, 8, PAL.r2);
  for (let x = 2; x < 21; x++) px(p, x, 15, PAL.r3);
  shade(p, PAL.r1, season === 3 ? PAL.snow : '#aaa394', PAL.r3);
  shade(p, PAL.r2, season === 3 ? PAL.snowD : PAL.r1, PAL.r3);
  outline(p, PAL.ink);
  return p;
};

S.scree = function (v, season) {
  const p = P(14, 9);
  tri(p, 1, 8, 6, 8, 3.5, 4.4, PAL.r2);
  tri(p, 5, 8, 10, 8, 7.5, 3.2 - (v ? 0.8 : 0), PAL.r1);
  tri(p, 9, 8, 13, 8, 11, 5, PAL.r3);
  shade(p, PAL.r1, season === 3 ? PAL.snow : '#aaa394', PAL.r3);
  outline(p, PAL.ink2);
  return p;
};

S.reed = function (v, season) {
  const p = P(14, 24);
  const c = season === 3 ? PAL.bone : (season === 2 ? PAL.aut4 : PAL.g3);
  cap(p, 7, 23, 7 + (v ? 1.5 : -1.5), 6, 0.9, c);
  cap(p, 3.4, 23, 2.2, 10, 0.8, season === 3 ? PAL.bone : PAL.g4);
  cap(p, 10.6, 23, 11.8, 11, 0.8, season === 3 ? PAL.bone : PAL.g4);
  shade(p, c, PAL.g2, PAL.g4);
  ell(p, 7 + (v ? 1.5 : -1.5), 5.0, 1.4, 3.0, PAL.brownD);
  outline(p, PAL.ink2);
  return p;
};

S.flower = function (k, season) {
  const p = P(8, 9);
  if (season === 3) return p;
  cap(p, 4, 8, 4, 4, 0.5, PAL.g3);
  const c = season === 2 ? [PAL.aut1, PAL.aut4, PAL.white, PAL.gold][k % 4]
                         : [PAL.yellow, PAL.white, PAL.pink, '#b98fd0'][k % 4];
  px(p, 4, 3, c); px(p, 3, 4, c); px(p, 5, 4, c); px(p, 4, 5, c);
  px(p, 4, 4, PAL.gold);
  outline(p, PAL.ink2);
  return p;
};

S.lily = function (v) {
  const p = P(12, 8);
  ell(p, 6, 4, 4.8, 2.8, PAL.g2);
  shade(p, PAL.g2, PAL.g1, PAL.g3);
  px(p, 9.6, 4, null); px(p, 9.8, 3.4, null);
  outline(p, PAL.ink2);
  if (v) { px(p, 4, 2, PAL.white); px(p, 4, 3, PAL.pink); }
  return p;
};

S.tuft = function (level, v, season) {
  const p = P(10, 9);
  const h = 1.4 + level * 6;
  const c = season === 3 ? PAL.bone
          : season === 2 ? (level > 0.5 ? PAL.aut4 : PAL.aut1)
          : (level > 0.6 ? PAL.g2 : (level > 0.3 ? PAL.g3 : PAL.g4));
  cap(p, 2 + v, 8, 1 + v, 8 - h, 0.7, c);
  cap(p, 4.8 + v, 8, 5.8 + v, 8 - h * 0.82, 0.7, c);
  if (level > 0.45) cap(p, 7.4, 8, 7.2, 8 - h * 0.6, 0.6, c);
  return p;
};

S.skeleton = function (L, Hh, plan, wear, horns, meat) {
  const w = Math.max(7, Math.round(L)), h = Math.max(6, Math.round(Hh));
  const p = P(w, h);
  let seed = w * 73 + h * 31 + plan * 17;
  const rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) / 8388608; };
  const keeps = function (q) { return rnd() > wear * q; };
  const drift = function () { return wear * (rnd() * 2 - 1) * 2.2; };
  const col = wear > 0.55 ? PAL.boneOld : PAL.bone;
  const colD = wear > 0.55 ? PAL.boneOld : PAL.boneD;

  if (plan === 2) {
    const y = h * 0.55;
    for (let k = 0; k < Math.round(w * 0.62); k++) {
      if (!keeps(0.8)) continue;
      px(p, Math.round(w * 0.2 + k) , Math.round(y + drift() * 0.4), col);
    }
    for (let k = 0; k < 6; k++) {
      if (!keeps(1.0)) continue;
      const bx = w * 0.3 + k * w * 0.08;
      cap(p, bx, y - 0.6, bx - 0.8, y - h * 0.26, 0.4, colD);
      cap(p, bx, y + 0.6, bx - 0.8, y + h * 0.24, 0.4, colD);
    }
    if (keeps(0.55)) ell(p, w * 0.84, y, w * 0.07, h * 0.15, col);
    if (keeps(0.9)) tri(p, w * 0.19, y, w * 0.06, y - h * 0.3, w * 0.06, y + h * 0.3, colD);
  } else if (plan === 1) {
    const y = h * 0.6;
    for (let k = 0; k < Math.round(w * 0.4); k++)
      if (keeps(0.8)) px(p, Math.round(w * 0.3 + k), Math.round(y + drift() * 0.4), col);
    if (keeps(0.9)) cap(p, w * 0.36, y, w * 0.2, y - h * 0.34, 0.5, colD);
    if (keeps(0.9)) cap(p, w * 0.52, y, w * 0.72, y - h * 0.3, 0.5, colD);
    if (keeps(0.5)) ell(p, w * 0.76, y - h * 0.06, w * 0.09, h * 0.14, col);
    if (keeps(0.7)) tri(p, w * 0.86, y - h * 0.06, w * 0.99, y - h * 0.02, w * 0.86, y + h * 0.06, colD);
  } else if (plan === 3) {
    for (let k = 0; k < 5; k++)
      if (keeps(0.9)) px(p, Math.round(w * 0.3 + rnd() * w * 0.4), Math.round(h * 0.5 + rnd() * 2), colD);
  } else {
    const y = h * 0.44, x0 = w * 0.2, x1 = w * 0.82;
    const n = Math.max(5, Math.round((x1 - x0) * 0.8));
    for (let k = 0; k <= n; k++) {
      if (!keeps(0.75)) continue;
      const t = k / n;
      px(p, Math.round(x0 + (x1 - x0) * t + drift() * 0.5),
            Math.round(y - Math.sin(t * 3.14) * h * 0.08 + drift() * 0.4), col);
    }
    for (let k = 0; k < 7; k++) {
      if (!keeps(1.05)) continue;
      const bx = x0 + (x1 - x0) * (0.34 + k * 0.075);
      const dp = h * (0.3 - Math.abs(k - 3) * 0.028);
      cap(p, bx, y + 0.8, bx - w * 0.03, y + dp, 0.42, colD);
    }
    if (keeps(0.85)) ell(p, x0 + w * 0.05, y + h * 0.06, w * 0.07, h * 0.1, colD);
    for (let k = 0; k < 4; k++) {
      if (!keeps(1.0)) continue;
      const bx = x0 + (x1 - x0) * (k < 2 ? 0.12 + k * 0.1 : 0.62 + (k - 2) * 0.1);
      const a = (k % 2 ? 1 : -1) * (0.75 + rnd() * 0.45);
      cap(p, bx, y + h * 0.16, bx + Math.cos(a) * w * 0.12, y + h * 0.16 + Math.sin(a) * h * 0.3 + h * 0.08, 0.45, col);
    }
    if (keeps(0.42)) {
      const sx = x1 + w * 0.06, sy = y - h * 0.02;
      ell(p, sx, sy, w * 0.075, h * 0.13, col);
      tri(p, sx + w * 0.03, sy - h * 0.06, sx + w * 0.14, sy + h * 0.02, sx + w * 0.03, sy + h * 0.08, col);
      px(p, Math.round(sx), Math.round(sy - 1), PAL.ink2);
      if (horns) {
        cap(p, sx, sy - h * 0.1, sx - w * 0.06, sy - h * 0.34, 0.42, colD);
        cap(p, sx + w * 0.02, sy - h * 0.1, sx + w * 0.09, sy - h * 0.3, 0.42, colD);
      }
    }
  }
  if (meat) {
    const y = h * (plan === 0 ? 0.44 : 0.55);
    const lump = function (cx2, cy2, rx2, ry2) {
      ell(p, cx2, cy2, rx2, ry2, PAL.gore);
      ell(p, cx2 - rx2 * 0.25, cy2 - ry2 * 0.3, rx2 * 0.5, ry2 * 0.45, PAL.goreL);
    };
    if (plan === 0) {
      lump(w * 0.3, y + h * 0.12, w * 0.14, h * 0.2);
      lump(w * 0.55, y + h * 0.1, w * 0.12, h * 0.17);
      if (meat > 0.6) lump(w * 0.7, y + h * 0.04, w * 0.09, h * 0.13);
    } else {
      lump(w * 0.45, y, w * 0.16, h * 0.2);
    }
    for (let k = 0; k < 4; k++)
      px(p, Math.round(w * (0.2 + k * 0.05)), Math.round(y + h * 0.3), PAL.goreD);
  }
  outline(p, PAL.ink);
  return p;
};

S.nest = function (big, v) {
  const w = big ? 17 : 11, h = big ? 15 : 11;
  const p = P(w, h);
  let sd = (big ? 31 : 17) + v * 7;
  const rnd = function () { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >>> 9) / 4194304; };
  cap(p, w * 0.5, h - 1, w * 0.26, h * 0.52, 1.1, PAL.brownD);
  cap(p, w * 0.5, h - 1, w * 0.76, h * 0.5, 1.1, PAL.brownD);
  ell(p, w / 2, h * 0.62, w * 0.46, h * 0.34, PAL.brownD);
  shade(p, PAL.brownD, PAL.brown, PAL.ink2);
  for (let k = 0; k < (big ? 16 : 10); k++) {
    const a = rnd() * 3.14159 + 3.14159 * 0.0;
    const r0 = w * 0.3 + rnd() * w * 0.22;
    const x0 = w / 2 + Math.cos(a) * r0 * (rnd() > 0.5 ? 1 : -1);
    const y0 = h * 0.52 - rnd() * h * 0.2;
    const ln = 2 + rnd() * 3;
    const dx = (rnd() - 0.5) * 2.2, dy = (rnd() - 0.5) * 0.9;
    const L = Math.hypot(dx, dy) || 1;
    for (let q = 0; q < ln; q++)
      px(p, Math.round(x0 + dx / L * q), Math.round(y0 + dy / L * q),
         rnd() > 0.55 ? PAL.brownL : PAL.brownD);
  }
  ell(p, w / 2, h * 0.46, w * 0.26, h * 0.16, PAL.ink2);
  ell(p, w / 2, h * 0.44, w * 0.2, h * 0.1, PAL.r2);
  outline(p, PAL.ink);
  return p;
};

S.carcass = function (stage, big) {
  const w = big ? 22 : 14, p = P(w, big ? 12 : 9);
  const cy = p.h - 4;
  if (stage > 0.55) {
    ell(p, w / 2, cy, w * 0.34, p.h * 0.26, PAL.rustD);
    shade(p, PAL.rustD, PAL.rust, PAL.ink2);
  }
  for (let k = 0; k < (big ? 5 : 4); k++)
    cap(p, w * 0.26 + k * (w * 0.12), cy + 1.4, w * 0.26 + k * (w * 0.12), cy - 2.2, 0.5, PAL.bone);
  cap(p, w * 0.2, cy + 1.6, w * 0.84, cy + 1.6, 0.6, PAL.bone);
  ell(p, w * 0.88, cy - 0.4, 1.7, 1.4, PAL.bone);
  outline(p, PAL.ink2);
  return p;
};

const api = { PAL: PAL, NF: NF, P: P, px: px, ell: ell, cap: cap, tri: tri, taper: taper,
              shade: shade, outline: outline, ANIMALS: A, SCENERY: S };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ART = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
