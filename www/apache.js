'use strict';
/* Apache Territory: a tribal village beside the road instead of the town, its own things in the way, fallen trees in
   place of telegraph poles and a dry-stone bridge over the road. */
const APACHE_STREET = 5;
/* where the village is, in world distance: set as its welcome arch and the next one come into view */
const tribeAt = w => G.tribe ? w >= G.tribe.a && w < G.tribe.b : G.streetIndex === APACHE_STREET;
const tribeNear = d => tribeAt((G.dist || 0) + d);

const HIDE = ['#d9bd8c', '#c9a26e', '#e3cda2', '#b98a5c'], TAN = ['#c9a87a', '#b8946a', '#d6b98c', '#9c8468', '#a88a68'];
const stick = (b, p, q, r, col = '#7a5434', n = 5) => b.use('bark').tube(p, q, r, col, r * .8, n);
function fire(b, x, z, s = 1) {
  b.use('rock'); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; b.blob(x + Math.cos(a) * .55 * s, .1 * s, z + Math.sin(a) * .55 * s, .17 * s, .13 * s, .17 * s, TAN[k % 5], .28, 0); }
  for (let k = 0; k < 4; k++) { const a = k * .8 + .3; stick(b, [x - Math.cos(a) * .42 * s, .08, z - Math.sin(a) * .42 * s], [x + Math.cos(a) * .42 * s, .2 * s, z + Math.sin(a) * .42 * s], .06 * s, '#4a2e1c'); }
  b.use('plain'); for (let k = 0; k < 7; k++) { const px = x + b.rnd(-.18, .18) * s, pz = z + b.rnd(-.18, .18) * s; b.tube([px, .14, pz], [px + b.rnd(-.07, .07), b.rnd(.4, .78) * s, pz], .1 * s, ['#ff6a14', '#ff9a1e', '#ffd23f'][k % 3], .004, 5); }
}
/* the tent: hides stretched round a cone of poles, painted bands, a dark door and the pole tips crossing at the top */
function tipiModel(b, v) {
  b.seed = 41 + v * 97;
  const N = 11, R = 1.75, H = 3.5, hide = HIDE[v], band = ['#a8402a', '#2f6f78', '#4a3424', '#b5651d'][v];
  const P = (i, t) => { const a = PI / 2 + (i + .5) / N * TAU, r = R * (1 - t * .93); return [Math.cos(a) * r, t * H, Math.sin(a) * r]; };
  const cuts = [0, .14, .2, .5, .72, .78, .9];
  for (let i = 0; i < N; i++) for (let k = 0; k + 1 < cuts.length; k++) b.use('wool').quad(P(i, cuts[k]), P(i + 1, cuts[k]), P(i + 1, cuts[k + 1]), P(i, cuts[k + 1]), k === 1 || k === 4 ? band : shadeHex(hide, i % 2 ? .9 : 1.03));
  for (let i = 0; i < N; i += 2) { b.use('plain').tri(P(i, .3).map((q, j) => q * (j === 1 ? 1 : 1.012)), P(i + 1, .3).map((q, j) => q * (j === 1 ? 1 : 1.012)), [0, 1, 2].map(j => (P(i, .46)[j] + P(i + 1, .46)[j]) / 2 * (j === 1 ? 1 : 1.012)), band); }
  b.use('plain'); b.tri([-.45, .02, R + .02], [.45, .02, R + .02], [0, 1.55, R * .6 + .06], '#1c0f08');
  b.use('wool').tri([.45, .02, R + .05], [.95, .1, R - .1], [0, 1.55, R * .6 + .09], shadeHex(hide, .8));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + v; stick(b, [Math.cos(a) * .12, H * .82, Math.sin(a) * .12], [-Math.cos(a) * .5, H + b.rnd(.4, .85), -Math.sin(a) * .5], .035); }
}
/* the wickiup: a dome of bent branches thatched with brush and grass */
function wickiupModel(b, v) {
  b.seed = 301 + v * 59;
  const N = 12, M = 5, R = 1.7 + v * .25, H = 1.9 + v * .25, at = (i, j) => { const a = PI / 2 + i / N * TAU, t = j / M * PI / 2; return [Math.cos(a) * Math.cos(t) * R, Math.sin(t) * H, Math.sin(a) * Math.cos(t) * R]; };
  const col = ['#b99a58', '#a88a4a', '#8f7a46', '#c7a866'];
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { b.use('straw').quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), col[b.rnd(0, 4) | 0]);
    for (let k = 0; k < 2; k++) { const p = at(i + b.rnd(), j + b.rnd(.2, .9)); b.tri([p[0] * 1.02, p[1], p[2] * 1.02], [p[0] * 1.16 + b.rnd(-.15, .15), p[1] - .34, p[2] * 1.16], [p[0] * 1.02 + .2, p[1] - .03, p[2] * 1.02], col[b.rnd(0, 4) | 0]); } }
  for (let i = 0; i < N; i += 2) for (let j = 0; j < M; j++) stick(b, at(i, j).map(q => q * 1.035), at(i, j + 1).map(q => q * 1.035), .035);
  b.use('plain'); b.tri([-.5, .02, R + .06], [.5, .02, R + .06], [0, 1.15, R * .82 + .1], '#1c0f08');
  for (const s of [-1, 1]) stick(b, [s * .55, 0, R + .1], [0, 1.25, R * .82 + .12], .06);
}
/* three poles and a cooking pot over a fire */
function tripodModel(b) {
  b.seed = 77; fire(b, 0, 0, 1.1);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5; stick(b, [Math.cos(a) * .95, 0, Math.sin(a) * .95], [-Math.cos(a) * .12, 2.25, -Math.sin(a) * .12], .055); }
  b.use('plain').tube([0, 2.05, 0], [0, 1.25, 0], .016, '#3a2a1a', .016, 4);
  b.use('metal'); b.tube([0, .8, 0], [0, .98, 0], .2, '#2c2a2c', .34, 10); b.tube([0, .98, 0], [0, 1.2, 0], .34, '#3a3638', .28, 10); b.use('plain').tube([0, 1.2, 0], [0, 1.23, 0], .29, '#6a4a2a', .29, 10);
  for (let k = 0; k < 5; k++) b.use('bark').tube([1.2 + (k % 3) * .17, .08 + (k > 2) * .15, -.5 + (k % 3) * .05], [1.2 + (k % 3) * .17, .08 + (k > 2) * .15, .35], .08, '#8a5a36', .08, 6);
}
/* a carcass turning on a spit between two forked posts */
function spitModel(b) {
  b.seed = 131; fire(b, -.35, 0); fire(b, .45, .05, .75);
  for (const x of [-1.15, 1.15]) { stick(b, [x, 0, 0], [x, 1.15, 0], .08); for (const s of [-1, 1]) stick(b, [x, 1.1, 0], [x, 1.4, s * .15], .045); }
  stick(b, [-1.5, 1.2, 0], [1.5, 1.2, 0], .045, '#8a6038');
  b.use('plain'); b.blob(0, 1.18, 0, .55, .26, .26, '#9a4a20', .1); b.blob(.62, 1.2, 0, .2, .17, .17, '#8a3c18', .12, 0); b.blob(-.5, 1.2, 0, .24, .22, .22, '#a85526', .12, 0);
  for (const x of [-.45, .35]) for (const s of [-1, 1]) { b.tube([x, 1.1, s * .17], [x - .12, .86, s * .26], .07, '#8a3c18', .03, 5); b.tube([x - .12, .86, s * .26], [x + .02, .95, s * .2], .025, '#e8d2a8', .02, 4); }
}
/* a small house of fitted stones with a flat roof on log beams */
function stoneHouseModel(b, v) {
  b.seed = 501 + v * 13;
  const W = 3.6, D = 2.8, H = 2.3 + v * .3;
  b.use('soil').box(0, H / 2, 0, W - .16, H, D - .16, '#8d735a');
  b.use('rock');
  for (let y = .18; y < H; y += .36) for (const s of [-1, 1]) {
    for (let x = -W / 2; x < W / 2 - .1;) { const w = Math.min(W / 2 - x, b.rnd(.35, .75)); b.box(x + w / 2, y, s * (D / 2 - .06), w - .04, .32, .16 + b.rnd(0, .07), TAN[b.rnd(0, 5) | 0]); x += w; }
    for (let z = -D / 2 + .08; z < D / 2 - .15;) { const w = Math.min(D / 2 - z, b.rnd(.35, .7)); b.box(s * (W / 2 - .06), y, z + w / 2, .16 + b.rnd(0, .07), .32, w - .04, TAN[b.rnd(0, 5) | 0]); z += w; }
  }
  b.use('adobe').box(0, H + .1, 0, W + .2, .2, D + .2, '#b9906a');
  b.use('bark'); for (let x = -1.4; x <= 1.4; x += .56) b.tube([x, H - .14, D / 2 - .2], [x, H - .14, D / 2 + .42], .09, '#8a5a36', .09, 7);
  b.use('plain').box(0, .8, D / 2 + .04, .85, 1.6, .08, '#22120a'); b.use('plankh').box(0, 1.68, D / 2 + .08, 1.15, .18, .16, '#7a5232');
  for (const x of [-1.15, 1.15]) { b.use('plain').box(x, 1.35, D / 2 + .04, .42, .42, .08, '#22120a'); b.use('plankh').box(x, 1.6, D / 2 + .1, .6, .09, .12, '#7a5232'); }
  b.use('plain'); for (const [x, c] of [[1.55, '#a85a34'], [-1.6, '#c07a44']]) { b.tube([x, 0, D / 2 + .35], [x, .25, D / 2 + .35], .14, c, .25, 8); b.tube([x, .25, D / 2 + .35], [x, .5, D / 2 + .35], .25, c, .1, 8); }
}
/* a ring of stones, two posts, a little thatch and the bucket */
function wellModel(b) {
  b.seed = 19;
  b.use('rock'); for (let row = 0; row < 3; row++) for (let k = 0; k < 11; k++) { const a = (k + row * .5) / 11 * TAU; b.box(Math.cos(a) * .82, .16 + row * .3, Math.sin(a) * .82, .34, .28, .46, TAN[(k + row * 2) % 5], -a); }
  b.use('plain').tube([0, .74, 0], [0, .75, 0], .68, '#14323a', .68, 12);
  for (const x of [-.88, .88]) stick(b, [x, 0, 0], [x, 2.15, 0], .08);
  stick(b, [-.95, 1.75, 0], [.95, 1.75, 0], .06);
  b.use('straw').quad([-1.15, 2.1, .65], [1.15, 2.1, .65], [1.15, 2.55, 0], [-1.15, 2.55, 0], '#b99a58'); b.quad([-1.15, 2.55, 0], [1.15, 2.55, 0], [1.15, 2.1, -.65], [-1.15, 2.1, -.65], '#a88a4a');
  b.use('plain').tube([.1, 1.75, 0], [.1, 1.2, 0], .014, '#d9c28a', .014, 3); b.use('plankv').tube([.1, .92, 0], [.1, 1.22, 0], .17, '#8a5a36', .21, 9);
}
/* a frame of stretched hides drying in the sun */
function hideRackModel(b) {
  for (const x of [-1.2, 1.2]) stick(b, [x, 0, 0], [x, 2, 0], .075);
  stick(b, [-1.35, 1.85, 0], [1.35, 1.85, 0], .055); stick(b, [-1.35, .45, 0], [1.35, .45, 0], .055);
  for (const [x, c] of [[-.55, '#c9a26e'], [.55, '#a8764c']]) { const P = [[-.4, .6], [-.28, 1.1], [-.45, 1.65], [0, 1.55], [.45, 1.68], [.3, 1.1], [.42, .62], [0, .72]].map(([px, y]) => [x + px, y, .02]); for (let i = 0; i < P.length; i++) b.use('fur').tri([x, 1.15, .02], P[i], P[(i + 1) % P.length], c); b.use('plain'); for (const i of [0, 2, 4, 6]) b.tube(P[i], [P[i][0] * 1 + (P[i][0] > x ? .08 : -.08), P[i][1] > 1 ? 1.85 : .45, 0], .01, '#4a3020', .01, 3); }
}
const tipi = () => { const v = Math.random() * 4 | 0; return tprop('ap_tipi' + v, b => tipiModel(b, v)); };
const wickiup = () => { const v = Math.random() * 2 | 0; return tprop('ap_wick' + v, b => wickiupModel(b, v)); };
const firePit = () => tprop('ap_tripod', tripodModel), spit = () => tprop('ap_spit', spitModel), well = () => tprop('ap_well', wellModel), hideRack = () => tprop('ap_hides', hideRackModel);
const stoneHouse = () => { const v = Math.random() * 2 | 0; return tprop('ap_house' + v, b => stoneHouseModel(b, v)); };
function beastOf(kind) {
  let a; if (kind === 'horse') { const h = new Actor('horselite'); poseHorse(h, 'idle', rand(0, 6)); a = h.mesh; } else a = ANIMAL[kind]();
  return a;
}
function herd() {
  const g = new THREE.Group(), kind = pick(['horse', 'horse', 'pig', 'cow', 'cow', 'longhorn', 'dog']), n = kind === 'horse' ? 2 : 3;
  for (let i = 0; i < n; i++) g.add(at(beastOf(kind), rand(-.6, .6), 0, (i - (n - 1) / 2) * 1.9, rand(-2.6, 2.6)));
  return g;
}
/* one item beside the village road; it faces the road */
function villageItem(side, slot, d) {
  const r = Math.random(), face = (m, k = 1) => { m.rotation.y = -side * PI / 2 * k; return m; };
  if (slot === 'near') return { m: forestVerge(side, d), x: 3.5 };
  if (slot === 'mid' && Math.random() < .2) { const m = villagers(Math.random() < .4); if (m) return { m, x: rand(3.6, 4), turn: -side * .5 }; }
  if (slot === 'mid' && Math.random() < .55) return { m: new THREE.Group(), x: 8 };
  if (slot === 'far') {
    if (r < .3) return { m: face(tipi(), .8), x: rand(13, 26) };
    if (r < .5) return { m: face(wickiup(), .8), x: rand(13, 26) };
    if (r < .62) return { m: herd(), x: rand(12, 20) };
    return { m: tprop('fw1r', b => woodModel(b, 1, 1)), x: rand(15, 30) };
  }
  if (r < .22) return { m: group(at(tipi(), 0, 0, 0), at(beastOf('dog'), 1.5, 0, 2, rand(-2, 2))), x: 7.4, turn: -side * PI / 2 * .8 };
  if (r < .38) return { m: face(wickiup(), .85), x: 6.9 };
  if (r < .50) return { m: firePit(), x: 5.6 };
  if (r < .61) return { m: spit(), x: 5.8, turn: -side * PI / 2 };
  if (r < .71) return { m: face(stoneHouse(), .85), x: 7.8 };
  if (r < .78) return { m: well(), x: 5.9 };
  if (r < .83) return { m: hideRack(), x: 5.6, turn: -side * PI / 2 * .7 };
  return { m: herd(), x: 6.2 };
}
/* the tall trees that stand where the telegraph poles would */
function tallPine(b, h) {
  stick(b, [0, 0, 0], [0, h, 0], .17, '#8a5e3c', 8);
  b.use('leaves'); for (let k = 0; k < 6; k++) { const y = h * .5 + k * h * .095, r = 1.0 - k * .13; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + k, c = (i + 1) / 8 * TAU + k; b.tri([Math.cos(a) * r, y + b.rnd(-.12, .06), Math.sin(a) * r], [Math.cos(c) * r, y + b.rnd(-.12, .06), Math.sin(c) * r], [0, y + h * .17, 0], i % 2 ? '#4f7a3a' : '#3f6a30'); } }
  b.use('rock'); for (let k = 0; k < 3; k++) b.blob(Math.cos(k * 2.1) * .28, .07, Math.sin(k * 2.1) * .28, .15, .11, .15, TAN[k], .25, 0);
}
function standingTree() { const g = new THREE.Group(); g.add(tprop('ap_pine', b => tallPine(b, 6.2))); g.userData.wires = new THREE.Group(); return g; }
/* a tree that has come down over the road. It works like the broken poles: down at the foot it crosses two lanes
   (jump), snapped half way up it hangs over one (slide) */
function breakTree(side, low) {
  const g = new THREE.Group(), x = side * (POLE_X - LANE), h = low ? .55 : 1.95, L = POLE_H - h, key = low ? 'lo' : 'mid';
  const stump = tprop('ap_stump' + key, b => { stick(b, [0, 0, 0], [0, h, 0], .19, '#8a5e3c', 8); splinters(b, h, 1, .17); });
  stump.position.set(x, 0, 0); g.add(stump);
  const top = new THREE.Group(); top.position.set(x, h, 0); g.add(top);
  top.add(tprop('ap_log' + key, b => {
    b.use('bark').tube([0, .02, 0], [0, L, 0], .19, '#8a5e3c', .11, 9); splinters(b, .06, -1, .17);
    for (let k = 0; k < 4; k++) { const y = L * (.25 + k * .17), a = k * 2.3; stick(b, [0, y, 0], [Math.cos(a) * .34, y + .22, Math.sin(a) * .34], .04, '#6a4428'); }
    b.use('leaves'); for (let k = 0; k < 9; k++) b.blob(b.rnd(-.2, .2), L - b.rnd(-.25, .55), b.rnd(-.2, .2), .25, .22, .25, k % 2 ? '#4f7a3a' : '#628a40', .35, 0);
  }));
  const rest = low ? Math.acos((.18 - h) / L) : PI / 2 + .3;
  g.userData.pole = { top, arm: new THREE.Group(), tail: new THREE.Group(), side, rest, low, t: 0, len: L };
  posePole(g, 0); return g;
}

/* ---------- things in the way ---------- */
/* a tumbled length of dry-stone wall */
function stoneWallModel(b, v) {
  b.seed = 61 + v * 37;
  b.use('rock');
  for (let row = 0; row < 3; row++) for (let x = -.68; x < .6;) { const w = b.rnd(.24, .42); if (row < 2 || b.rnd() < .55) b.box(x + w / 2, .1 + row * .18, b.rnd(-.05, .05), w - .03, .17, .42 - row * .05, TAN[b.rnd(0, 5) | 0], b.rnd(-.12, .12)); x += w; }
  for (let i = 0; i < 9; i++) { const s = b.rnd(.07, .14); b.blob(b.rnd(-.72, .72), s * .5, b.rnd(.24, .55), s, s * .7, s, TAN[b.rnd(0, 5) | 0], .3, 0); }
}
function sandbagModel(b) {
  b.seed = 23;
  const bag = (x, y, z, col) => { b.use('wool').blob(x, y, z, .26, .13, .2, col, .07); b.use('plain').box(x, y + .005, z + .19, .02, .2, .03, '#7a6038'); b.tube([x + .23, y, z], [x + .31, y + .03, z], .05, '#a98c5c', .07, 5); };
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - (row % 2) - (row === 2 ? 1 : 0); i++) bag(-.46 + i * .46 + (row % 2) * .23 + (row === 2 ? .23 : 0), .13 + row * .2, 0, ['#cdb083', '#bfa070', '#d8c096'][(i + row) % 3]);
}
/* sharpened logs: a leaning palisade lashed to two rails, or crossed stakes with iron collars */
function spikeModel(b, v) {
  const stake = (p, q, r, bands) => {
    const m = p.map((c, i) => c + (q[i] - c) * .68);
    b.use('bark').tube(p, m, r, '#6a4a32', r, 8); b.use('plankv').tube(m, q, r * .98, '#d9b380', .006, 8);
    if (bands) { b.use('metal'); for (const t of [.12, .62]) b.tube(p.map((c, i) => c + (q[i] - c) * t), p.map((c, i) => c + (q[i] - c) * (t + .08)), r * 1.14, '#8a9096', r * 1.14, 8); }
  };
  if (v === 0) {
    for (let i = 0; i < 6; i++) { const x = -.6 + i * .24; stake([x, 0, i % 2 ? -.12 : .08], [x, i % 2 ? .82 : .68, i % 2 ? -.02 : .2], .095, false); }
    b.use('bark'); for (const z of [.2, -.17]) b.tube([-.74, .27, z], [.74, .27, z], .055, '#54402e', .055, 7);
  } else {
    b.use('bark').tube([-.72, .34, 0], [.72, .34, 0], .11, '#6a5038', .11, 9);
    for (let i = 0; i < 4; i++) { const x = -.51 + i * .34; stake([x, 0, -.34], [x, .76, .42], .082, true); stake([x + .1, 0, .34], [x + .1, .62, -.32], .075, true); }
  }
}
/* a pole on two forked posts, hung with a hide and feathers: slide under it */
function rackObstacle(b) {
  for (const x of [-.72, .72]) { stick(b, [x, 0, 0], [x, 1.75, 0], .07); for (const s of [-1, 1]) stick(b, [x, 1.68, 0], [x + s * .1, 1.92, 0], .035); }
  stick(b, [-.86, 1.72, 0], [.86, 1.72, 0], .065, '#8a5e3c', 7);
  const P = [[-.56, 1.68], [-.6, 1.12], [-.3, 1.22], [0, 1.02], [.3, 1.22], [.6, 1.12], [.56, 1.68]];
  for (let i = 0; i + 1 < P.length; i++) b.use('fur').tri([0, 1.69, .06], [P[i][0], P[i][1], .06], [P[i + 1][0], P[i + 1][1], .06], i % 2 ? '#b98a5c' : '#cfa676');
  b.use('plain').box(0, 1.46, .075, .95, .09, .02, '#a8402a'); b.box(0, 1.31, .075, .7, .05, .02, '#2f6f78');
  for (const x of [-.6, -.3, 0, .3, .6]) { const y = x ? (Math.abs(x) > .4 ? 1.13 : 1.2) : 1.03; b.tri([x - .05, y, .07], [x + .05, y, .07], [x, y - .24, .07], '#f2ead8'); b.tri([x - .022, y - .17, .075], [x + .022, y - .17, .075], [x, y - .24, .075], '#3a2418'); }
}
Object.assign(EXTRA_OBST, {
  stonewall: () => { const v = Math.random() * 2 | 0; const m = tprop('ap_wall' + v, b => stoneWallModel(b, v)); m.scale.set(1.08, 1.3, 1.15); return m; },
  sandbags: () => tprop('ap_sandbags', sandbagModel),
  spikes: () => { const v = Math.random() * 2 | 0; const m = tprop('ap_spikes' + v, b => spikeModel(b, v)); m.scale.set(1.08, 1.2, 1.15); return m; },
  rack: () => tprop('ap_rack', rackObstacle)
});
Object.assign(OBST, { stonewall: { h: .5 }, sandbags: { h: .45 }, spikes: { h: .55 }, rack: { h: 0, duck: true } });
const APACHE_JUMPS = ['stonewall', 'sandbags', 'spikes'];
const APACHE_TYPES = ['stonewall', 'stonewall', 'sandbags', 'sandbags', 'spikes', 'spikes', 'rack', 'rack', 'rock', 'cactus', 'gap'];

/* ---------- the dry-stone bridge over the road ---------- */
function drystoneBridge() {
  return tprop('over_apache', b => {
    b.seed = 909;
    const A = { x: 0, a: 6.3, y0: 1.1, rise: 5.7, n: 2.3 }, RING = .95, DEPTH = 2.5, END = 22;
    const top = x => 8.5 - 7.2 * Math.pow(Math.min(1, Math.abs(x) / END), 1.6);
    const col = () => TAN[b.rnd(0, 5) | 0];
    /* tall narrow wedge stones round the opening */
    voussoirs(b, A, RING, DEPTH + .25, 34);
    /* coursed stones everywhere else, up to the humped top */
    for (let y = 0; y < 8.5; y += .44) for (let x = -END; x < END;) {
      const w = b.rnd(.5, 1.15), cx = x + w / 2, y1 = Math.min(y + .44, top(cx) - .02);
      x += w;
      const under = Math.abs(cx) < A.a + .7 ? archY(A, Math.sign(cx) * Math.max(0, Math.abs(cx) - .45)) + RING * .72 : -1;
      if (y1 - y < .1 || (Math.abs(cx) < A.a + .5 && y < under)) continue;
      const c = col(), h = y1 - y; b.use('rock').box(cx, (y + y1) / 2 + b.rnd(-.03, .03), 0, w - .08, h - .07, DEPTH + b.rnd(-.3, .2), c);
      for (const z of [-1, 1]) if (b.rnd() < .6) b.blob(cx + b.rnd(-.08, .08), (y + y1) / 2, z * DEPTH * .46, w * .45, h * .47, .26, c, .28, 0);
    }
    /* a row of upright coping stones along the hump, on both faces */
    for (let x = -END; x < END; x += .42) for (const z of [-DEPTH / 2 + .15, DEPTH / 2 - .15]) { const h = b.rnd(.42, .6); b.use('rock').box(x + .2, top(x + .2) + h / 2 - .06, z, b.rnd(.26, .38), h, .34, col()); }
    b.use('soil'); for (let x = -END; x < END; x += 1) b.quad([x, top(x) + .02, -1], [x + 1, top(x + 1) + .02, -1], [x + 1, top(x + 1) + .02, 1], [x, top(x) + .02, 1], '#b9986c');
    /* boulders and brush round the feet */
    for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const x = s * b.rnd(4.7, 14), z = (k % 2 ? 1 : -1) * b.rnd(1.3, 2.3), q = b.rnd(.18, .5);
      if (k % 3) b.use('rock').blob(x, q * .4, z, q, q * .7, q, col(), .3, 0); else b.use('leaves').blob(x, q * .7, z, q, q * .8, q, b.rnd() < .5 ? '#7a8a3a' : '#c9762c', .35, 0); }
  });
}
/* the village starts or ends at distance d: lay the scenery beyond it out afresh */
function rezone(d) {
  for (let i = 0; i < scenery.length; i++) { const s = scenery[i]; if (s.fixed || s.d < d) continue; scene.remove(s.mesh); scenery[i] = sceneryItem(s.side, s.d, s.slot); }
}
