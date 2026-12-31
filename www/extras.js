'use strict';
/* roadside boards, the covered cart and the rocks that stand in the road */
const GOLD = '#8a5a34', GOLD2 = '#6f4426', NAIL = '#4a4a52';

/* One lane wide. `side` is which edge of the road the post stands on (-1 left, +1 right); the board reaches in over the edge lane.
   Low: planks nailed to a stubby post, to be jumped. High: a board on chains from an arm, to be slid under. */
function signModel(b, side, high) {
  const px = side * 1.14, X = x => side * x;
  const post = h => { b.use('plankv').box(px, h / 2, -.06, .17, h, .15, GOLD2); b.use('stone'); for (const [dx, dz, r] of [[-.14, .12, .1], [.13, .06, .08], [.02, -.18, .09]]) b.blob(px + dx, r * .5, dz, r, r * .7, r, '#a8917a', .25, 0); };
  const nail = (x, y, z) => b.use('plain').box(x, y, z, .045, .045, .02, NAIL);
  /* a plank with split, uneven ends */
  const plank = (y, h, x0, x1, col, z = .05) => {
    b.use('plankh');
    const L = [[x0 + .05, y], [x0 - .03, y + h * .3], [x0 + .04, y + h * .55], [x0 - .02, y + h]], R = [[x1 - .04, y], [x1 + .04, y + h * .42], [x1 - .03, y + h * .7], [x1 + .02, y + h]];
    for (let i = 0; i < 3; i++) for (const dz of [z + .05, z - .05]) b.quad([L[i][0], L[i][1], dz], [R[i][0], R[i][1], dz], [R[i + 1][0], R[i + 1][1], dz], [L[i + 1][0], L[i + 1][1], dz], col);
    b.quad([L[3][0], y + h, z + .05], [R[3][0], y + h, z + .05], [R[3][0], y + h, z - .05], [L[3][0], y + h, z - .05], '#a8744a');
    b.quad([L[0][0], y, z + .05], [R[0][0], y, z + .05], [R[0][0], y, z - .05], [L[0][0], y, z - .05], '#4a2a16');
    for (const [e, d] of [[L, 1], [R, -1]]) for (let i = 0; i < 3; i++) b.quad([e[i][0], e[i][1], z + .05], [e[i + 1][0], e[i + 1][1], z + .05], [e[i + 1][0], e[i + 1][1], z - .05], [e[i][0], e[i][1], z - .05], '#5e3a20');
  };
  if (!high) {
    post(.95);
    const a = X(-.68), c = X(1.3), lo = Math.min(a, c), hi = Math.max(a, c);
    plank(.13, .27, lo + .01, hi - .01, GOLD, .08); plank(.42, .29, lo - .02, hi + .02, GOLD2, .08);
  } else {
    post(2.85);
    b.use('plankh').box(X(.3), 2.55, .06, 1.95, .2, .13, GOLD);
    b.tri([X(-.675), 2.65, .12], [X(-.675), 2.45, .12], [X(-.84), 2.55, .12], GOLD);
    for (const dx of [-.05, .05]) for (const dy of [-.05, .05]) nail(px + dx, 2.55 + dy, .14);
    b.use('metal'); for (const x of [X(-.48), X(.62)]) for (let k = 0; k < 5; k++) { const y = 2.42 - k * .12, flat = k % 2; b.box(x - (flat ? .035 : 0), y, .06, flat ? .016 : .022, .12, .022, '#c4c8d0'); b.box(x + (flat ? .035 : 0), y, .06, flat ? .016 : .022, .12, .022, '#c4c8d0'); }
    const lo = Math.min(X(-.68), X(.84)), hi = Math.max(X(-.68), X(.84));
    for (let k = 0; k < 4; k++) plank(1.06 + k * .2, .19, lo, hi, k % 2 ? GOLD : GOLD2, .06);
  }
}
/* broken red-brown boulders: big, jagged and too tall to jump */
function boulder(b, seed, stones) {
  b.seed = seed;
  b.use('rock'); for (const [x, y, z, rx, ry, rz, col] of stones) b.blob(x, y, z, rx, ry, rz, col, .24);
  for (let i = 0; i < 9; i++) { const x = b.rnd(-.62, .62), z = b.rnd(.2, .55), r = b.rnd(.05, .13); b.blob(x, r * .5, z, r, r * .7, r, i % 2 ? '#a5684a' : '#c58d63', .3, 0); }
  b.use('straw'); for (let i = 0; i < 22; i++) { const x = (i % 2 ? 1 : -1) * b.rnd(.35, .66), z = b.rnd(-.1, .45), h = b.rnd(.14, .34); b.tri([x - .025, 0, z], [x + .025, 0, z], [x + b.rnd(-.1, .1), h, z + b.rnd(-.08, .08)], i % 3 ? '#c9a95c' : '#8f9a48'); }
}
const BOULDERS = [
  b => boulder(b, 311, [[-.08, .55, -.05, .52, .74, .48, '#a65a3c'], [.36, .3, .14, .34, .42, .32, '#bf7a4e'], [-.4, .2, .2, .26, .28, .27, '#8f4c36'], [.06, 1.14, -.12, .27, .26, .25, '#c4855a']]),
  b => boulder(b, 977, [[-.24, .42, -.02, .4, .58, .42, '#96563e'], [.28, .58, -.08, .38, .8, .38, '#b56a44'], [.02, .22, .3, .32, .32, .26, '#c99066']])
];
const EXTRA_OBST = {
  rock: () => { const i = Math.random() * 2 | 0; return tprop('boulder' + i, BOULDERS[i]); },
  signlow: lane => group(tprop('signlow' + lane, b => signModel(b, lane, false)), at(adSign(1.84, .52), lane * .31, .42, .142)),
  signhigh: lane => group(tprop('signhigh' + lane, b => signModel(b, lane, true)), at(adSign(1.44, .74), lane * .08, 1.45, .122)),
  hoodcart: () => { const g = new THREE.Group(), m = roadCart(); m.scale.set(.9, .95, .95); m.position.z = -.2; g.add(m); return g; }
};

/* ---------- the motorcycle's paint ---------- */
const BIKE_PAINT = [null, [.1, .5, .55], [.14, .26, .7], [.12, .48, .2], [.9, .66, .08], [.86, .82, .7], [.9, .36, .05], [.45, .16, .62], [.2, .2, .23]];
const BIKE_GEO = {};
let bikeHue = 0;
/* a different colour every time one is asked for */
const nextPaint = () => (bikeHue = (bikeHue + 1 + (Math.random() * (BIKE_PAINT.length - 1) | 0)) % BIKE_PAINT.length);
function bikeBody(hue) {
  const base = packGeo('m_body', PROPS.m_body), paint = BIKE_PAINT[hue];
  if (!paint) return base;
  if (!BIKE_GEO[hue]) {
    const c = Float32Array.from(base.attributes.color.array);
    for (let i = 0; i < c.length; i += 3) { const r = c[i], g = c[i + 1], b = c[i + 2]; if (r > .07 && g < r * .42 && b < r * .6) { const k = .45 + r * 1.5; c[i] = paint[0] * k; c[i + 1] = paint[1] * k; c[i + 2] = paint[2] * k; } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', base.attributes.position); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
    BIKE_GEO[hue] = geo;
  }
  return BIKE_GEO[hue];
}
