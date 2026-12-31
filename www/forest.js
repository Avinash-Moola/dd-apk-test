'use strict';
/* Apache Territory runs through a forest: a mud road, banks that rise and fall, grass in stretches, thick trees,
   big things in the way (with carts among them) and animals wandering out. */

/* ---------- the ground: a mud road laid over two wide forest banks ---------- */
let FOREST = null;
function forestTexture(w, h, seed, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); let s = seed;
  const r = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  /* an oval, drawn again above and below so the sheet repeats without a seam */
  const dab = (x, y, rx, ry, col, a = 1, turn = 0) => { g.globalAlpha = a; g.fillStyle = col; for (const o of [-h, 0, h]) { g.beginPath(); g.ellipse(x, y + o, rx, ry, turn, 0, TAU); g.fill(); } g.globalAlpha = 1; };
  paint(g, r, dab);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const MUD_HALF = 4.6;
function mudPaint(g, r, dab) {
  const W = 512, H = 1024, X = x => (x + MUD_HALF) / (2 * MUD_HALF) * W;
  /* the same road as everywhere else (its picture spans twelve units), a shade earthier to sit among the green */
  const img = DIRT.road, sw = img.width * MUD_HALF / 6;
  g.drawImage(img, (img.width - sw) / 2, 0, sw, img.height, 0, 0, W, H);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#d6c6ae'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const greens = ['#6f8a30', '#85983a', '#57722a', '#9a9c48'];
  const tuft = (x, y, n, len, a) => { for (let j = 0; j < n; j++) dab(x + r(-7, 7), y + r(-8, 8), r(.9, 1.7), r(len * .5, len), greens[r(0, 4) | 0], a, r(-.7, .7)); };
  /* a faded, patchy strip along the crown */
  for (let i = 0; i < 420; i++) { const y = r(0, H), x = X(r(-.45, .45)); if (Math.sin(y / H * TAU * 3) + .6 * Math.sin(y / H * TAU * 7) < -.7) continue; dab(x, y, r(6, 15), r(8, 20), '#6e7a34', r(.12, .28)); tuft(x, y, 4, 8, r(.4, .7)); }
  /* thin wisps elsewhere */
  for (let i = 0; i < 110; i++) tuft(X(r(-2.3, 2.3)), r(0, H), 4, 6, r(.25, .5));
  /* the grass creeps in from both sides, thicker the further out */
  for (const s of [-1, 1]) {
    for (let i = 0; i < 900; i++) { const t = Math.sqrt(r()), x = 2.15 + t * 1.9, y = r(0, H), edge = x + .25 * Math.sin(y / H * TAU * 5 + s) + .15 * Math.sin(y / H * TAU * 11);
      dab(X(s * edge), y, r(6, 18), r(8, 22), ['#5f7a2a', '#6c8a30', '#566e28'][i % 3], .12 + t * .4); }
  }
  /* melt into the grass beside it: fade right out before the edge of the sheet */
  g.globalCompositeOperation = 'destination-out';
  for (const [x0, x1] of [[0, X(-3.1)], [W, X(3.1)]]) { const f = g.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(.25, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); }
  g.globalCompositeOperation = 'source-over';
  for (const s of [-1, 1]) for (let i = 0; i < 800; i++) { const t = r(), x = 2.3 + t * t * 1.9; tuft(X(s * x), r(0, H), 5, 7 + t * 8, .5 + t * .45); }
}
/* pale and speckled: the colour comes from the corners of each piece, brown earth or green grass */
function floorPaint(g, r, dab) {
  g.fillStyle = '#cfcabd'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) dab(r(0, 256), r(0, 256), r(3, 16), r(3, 16), ['#fffaf0', '#8c867a', '#ece6d8', '#a8a294'][i % 4], r(.3, .65));
  for (let i = 0; i < 900; i++) dab(r(0, 256), r(0, 256), r(1, 2), r(4, 9), ['#ffffff', '#6f6a5e', '#f4ecd0'][i % 3], .8, r(-1.2, 1.2));
}
const FOREST_X = [2.3, 3.4, 4.3, 5.6, 7.2, 8.8, 10.4, 13.5, 19, 28, 46], FOREST_ROWS = 64;
/* how much of the forest there is at this world distance: the banks die away at both ends of the territory */
const forestFade = w => G.tribe ? smooth(Math.min(w - G.tribe.a, G.tribe.b - w) / 30) : 1;
const bankTop = (w, side) => 1.7 + 1.1 * Math.sin(w / 29 + side * 1.9) + .5 * Math.sin(w / 13 + side * .7);
/* is the railway running beside the road on this side here? */
const trackAt = (d, side) => !!G.rail && G.rail.side === side && d > G.rail.from - 10 && d < G.rail.from + RAILLEN + 10;
/* height of the bank at distance d ahead, x units to one side of the road's middle */
function bankY(d, x) {
  if (!tribeNear(d)) return 0;
  const w = (G.dist || 0) + d, side = Math.sign(x) || 1, ax = Math.abs(x);
  if (trackAt(d, side)) return 0;
  return forestFade(w) * bankTop(w, side) * smooth((ax - 4.3) / 6);
}
function forestInit() {
  const sheet = (cols, mat) => {
    const n = cols * FOREST_ROWS * 6, geo = new THREE.BufferGeometry(), nrm = new Float32Array(n * 3); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noHill = true; m.visible = false; scene.add(m); return m;
  };
  const floor = new THREE.MeshLambertMaterial({ map: forestTexture(256, 256, 5, floorPaint), vertexColors: true, side: THREE.DoubleSide });
  const mud = new THREE.MeshLambertMaterial({ map: forestTexture(512, 1024, 11, mudPaint), transparent: true, depthWrite: false });
  FOREST = { floor: sheet(2 * (FOREST_X.length - 1), floor), mud: sheet(2, mud) };
  FOREST.mud.renderOrder = -1;
}
function updateForest() {
  if (!FOREST) { if (!G.tribe && G.streetIndex !== APACHE_STREET) return; forestInit(); }
  const from = -14, to = 173, dist = G.dist || 0, C = G.cross, br = objs.find(o => o.kind === 'bridge' && !o.dead);
  const holes = [C && [C.d - 1, C.d + C.len + 1], br && [br.d - RIVER, br.d + RIVER]].filter(Boolean);
  /* rows end exactly where a gap starts, so nothing is laid over the drop or the river */
  const E = []; const cuts = holes.flat().filter(d => d > from && d < to), n = FOREST_ROWS - cuts.length;
  for (let i = 0; i <= n; i++) E.push(from + (to - from) * Math.pow(i / n, 1.25));
  E.push(...cuts); E.sort((a, b) => a - b);
  const writer = m => { const G3 = m.geometry.attributes, P = G3.position.array, U = G3.uv.array, K = G3.color.array; let o = 0, t = 0, k = 0;
    return (x, y, z, u, v, c) => { P[o++] = x; P[o++] = y; P[o++] = z; U[t++] = u; U[t++] = v; K[k++] = c[0]; K[k++] = c[1]; K[k++] = c[2]; }; };
  const F = writer(FOREST.floor), M = writer(FOREST.mud), flat = [1, 1, 1], none = [0, 0, 0, 0, 0, flat];
  const tint = (w, x, h) => { const k = (1.06 - clamp(h, 0, 3.5) * .05) * (.93 + .07 * Math.sin(w / 3.1 + x * 1.7)); return [.45 * k, .65 * k, .23 * k]; };
  let any = false;
  for (let i = 0; i < FOREST_ROWS; i++) {
    const d0 = E[i], d1 = E[i + 1], md = (d0 + d1) / 2, on = tribeNear(md) && !holes.some(([a, b]) => md > a && md < b);
    any = any || on;
    const c0 = curveX(d0), c1 = curveX(d1), h0 = hillY(d0), h1 = hillY(d1), w0 = dist + d0, w1 = dist + d1;
    for (const side of [-1, 1]) for (let j = 0; j + 1 < FOREST_X.length; j++) {
      /* always laid left to right: a piece laid the other way faces down and is lit from below, dark */
      const a = side > 0 ? FOREST_X[j] : -FOREST_X[j + 1], b = side > 0 ? FOREST_X[j + 1] : -FOREST_X[j];
      if (!on || voidSide(md) === side) { for (let q = 0; q < 6; q++) F(...none); continue; }
      const pt = (x, d, c, hy, w) => { const h = bankY(d, x), rail = trackAt(d, side) && Math.abs(x) > 3.6;
        F(c + (rail ? side * 3.6 : x), hy + h + .03, -d, x / 7, (w % 7000) / 7, tint(w, Math.abs(x), h)); };
      pt(a, d0, c0, h0, w0); pt(b, d0, c0, h0, w0); pt(b, d1, c1, h1, w1); pt(a, d0, c0, h0, w0); pt(b, d1, c1, h1, w1); pt(a, d1, c1, h1, w1);
    }
    for (const [a, b, ua, ub] of [[-MUD_HALF, 0, 0, .5], [0, MUD_HALF, .5, 1]]) {
      if (!on) { for (let q = 0; q < 6; q++) M(...none); continue; }
      const v0 = ((dist % 24) + d0) / 24, v1 = ((dist % 24) + d1) / 24, y0 = h0 + .04, y1 = h1 + .04;
      M(c0 + a, y0, -d0, ua, v0, flat); M(c0 + b, y0, -d0, ub, v0, flat); M(c1 + b, y1, -d1, ub, v1, flat);
      M(c0 + a, y0, -d0, ua, v0, flat); M(c1 + b, y1, -d1, ub, v1, flat); M(c1 + a, y1, -d1, ua, v1, flat);
    }
  }
  for (const m of [FOREST.floor, FOREST.mud]) { m.visible = any; const A = m.geometry.attributes; A.position.needsUpdate = A.uv.needsUpdate = A.color.needsUpdate = true; }
}
/* the road climbs and dips through the trees (the same hills as the canyon road) */
function forestHill() {
  const dist = G.dist || 0, here = G.tribe || (G.streetIndex === APACHE_STREET ? { a: dist, b: Infinity } : null);
  if (!here) return;
  if (G.cross || crossSoon(500)) return void canyonCut(dist + 192);
  if (!HILL && dist < here.b - 150) HILL = { a: Math.max(dist + 70, here.a), b: here.b };
  if (HILL) HILL.b = Math.min(HILL.b, here.b);
}

/* ---------- trees ---------- */
const TRUNKS = ['#8a6a4a', '#9a8264', '#6e5138', '#b09a7c'];
function broadTree(b, x, z, h, crown) {
  const lean = b.rnd(-.25, .25), col = TRUNKS[b.rnd(0, 4) | 0], r = b.rnd(.09, .17);
  b.use('bark').tube([x, -.3, z], [x + lean, h, z], r, col, r * .55, 6);
  for (let k = 0; k < 2; k++) { const y = h * b.rnd(.5, .75), s = k ? 1 : -1; stick(b, [x + lean * y / h, y, z], [x + s * b.rnd(.5, .9), y + b.rnd(.5, .9), z + b.rnd(-.4, .4)], .04, col); }
  b.use('leaves'); for (let k = 0; k < 6; k++) b.blob(x + lean + b.rnd(-.8, .8), h + b.rnd(-.7, .8), z + b.rnd(-.8, .8), b.rnd(.55, .95), b.rnd(.4, .65), b.rnd(.55, .95), crown[k % 3], .45, 0);
}
function bush(b, x, z, q) {
  b.use('leaves'); for (let k = 0; k < 3; k++) b.blob(x + b.rnd(-q, q), q * .55, z + b.rnd(-q, q), q * b.rnd(.7, 1.1), q * .75, q, ['#4f7a2e', '#6a8c34', '#3f6628'][k], .45, 0);
}
/* a patch of woodland seven units long; its near edge is at x = 0 and it spreads away from the road */
function woodModel(b, v, side) {
  b.seed = 1009 + v * 131;
  const crowns = [['#4f7f34', '#6b9a3c', '#3d6a2a'], ['#8aa23a', '#b7b23e', '#6f8c30'], ['#3f7032', '#57883a', '#2f5a2a'], ['#d09a2e', '#c2782a', '#a8a03a']];
  for (let i = 0; i < 6; i++) {
    const x = side * (b.rnd(0, 1.6) + i * 1.7), z = b.rnd(-3.4, 3.4);
    if ((i + v) % 3 === 0) tallPineAt(b, x, z, b.rnd(5.2, 8.4)); else broadTree(b, x, z, b.rnd(3.8, 6.6), crowns[(v + i) % (v === 3 ? 4 : 3)]);
  }
  for (let i = 0; i < 4; i++) bush(b, side * b.rnd(-.3, 7), b.rnd(-3.4, 3.4), b.rnd(.25, .55));
  b.use('rock'); for (let i = 0; i < 4; i++) { const q = b.rnd(.12, .42); b.blob(side * b.rnd(-.5, 3), q * .3, b.rnd(-3.4, 3.4), q, q * .65, q, ['#8d8a80', '#a29d8c', '#77756c'][i % 3], .3, 0); }
}
function tallPineAt(b, x, z, h) {
  stick(b, [x, -.3, z], [x, h * .75, z], .15, '#7a5436', 6);
  b.use('leaves'); for (let k = 0; k < 5; k++) { const y = h * .36 + k * h * .12, r = 1.25 - k * .2; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + k, c = (i + 1) / 7 * TAU + k; b.tri([x + Math.cos(a) * r, y + b.rnd(-.15, .1), z + Math.sin(a) * r], [x + Math.cos(c) * r, y + b.rnd(-.15, .1), z + Math.sin(c) * r], [x, y + h * .2, z], i % 2 ? '#3f6a32' : '#2f5628'); } }
}
function woodItem(side, d) {
  if (!tribeNear(d)) return { m: new THREE.Group(), x: 8 };
  const v = Math.random() * 4 | 0, key = 'fw' + v + (side > 0 ? 'r' : 'l');
  return { m: tprop(key, b => woodModel(b, v, side)), x: rand(5.3, 6.6) };
}
/* grass, ferns and stones at the lip of the road; green where the bank beside it is green */
function forestVerge(side, d) {
  const k = Math.random() * 3 | 0;
  return tprop('fverge' + k + side, b => {
    b.seed = 71 + k * 57;
    const cols = ['#6f9a30', '#86ad3a', '#557f2a', '#9ab844'];
    b.use('straw'); for (let i = 0; i < 22; i++) { const x = side * b.rnd(-.35, 1.7), z = b.rnd(-4.9, 4.9), h = b.rnd(.18, .5);
      for (let j = 0; j < 9; j++) { const a = b.rnd(0, TAU), q = b.rnd(.02, .18), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; b.tri([px - .028, 0, pz], [px + .028, 0, pz], [px + Math.cos(a) * q * 1.4, h * b.rnd(.6, 1.2), pz + Math.sin(a) * q * 1.4], cols[(i + j) % 4]); } }
    for (let i = 0; i < 2; i++) bush(b, side * b.rnd(1, 1.9), b.rnd(-4.5, 4.5), b.rnd(.2, .38));
    b.use('rock'); for (let i = 0; i < 9; i++) { const q = b.rnd(.07, .2); b.blob(side * b.rnd(-.4, 1.3), q * .3, b.rnd(-4.8, 4.8), q, q * .65, q * b.rnd(.7, 1.3), ['#8d8a80', '#a5957c', '#77756c'][i % 3], .25, 0); }
  });
}

/* ---------- carts left across a lane ---------- */
function spoked(b, x, z, r, n, rim, iron = true) {
  const P = (a, q) => [x, r + Math.sin(a) * q, z + Math.cos(a) * q];
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, c = (k + 1) / 16 * TAU; b.use('plankv').tube(P(a, r * .9), P(c, r * .9), r * .11, rim, r * .11, 5); if (iron) b.use('metal').tube(P(a, r), P(c, r), .028, '#4a4a50', .028, 4); }
  b.use('plankv'); for (let k = 0; k < n; k++) b.tube([x, r, z], P(k / n * TAU, r * .86), r * .06, rim, r * .05, 4);
  b.tube([x - .11, r, z], [x + .11, r, z], r * .2, shadeHex(rim, .8), r * .2, 8); b.use('metal').tube([x - .14, r, z], [x + .14, r, z], r * .08, '#55555a', r * .08, 6);
}
/* the two-wheeled hand cart, resting on its long shafts */
function handCartModel(b) {
  const wood = '#9a8468', dark = '#776350';
  for (const x of [-.68, .68]) spoked(b, x, -.25, .7, 12, wood);
  b.use('plankh'); for (let i = 0; i < 6; i++) b.quad([-.55 + i * .185, .86, -1.2], [-.385 + i * .185, .86, -1.2], [-.385 + i * .185, .58, .75], [-.55 + i * .185, .58, .75], i % 2 ? wood : shadeHex(wood, .86));
  for (const x of [-.56, .56]) {
    stick(b, [x, .84, -1.25], [x * .82, .06, 1.75], .07, dark, 6);
    for (const k of [0, 1]) b.quad([x, .98 + k * .24, -1.2], [x, .68 + k * .24, .8], [x, .84 + k * .24, .8], [x, 1.14 + k * .24, -1.2], k ? wood : dark);
    for (const [y, z] of [[.86, -1.15], [.72, -.3], [.6, .55]]) { b.use('plankv').box(x, y + .28, z, .1, .66, .1, dark); }
    b.use('metal'); for (const t of [.62, .86]) b.box(x * (1 - t * .15), .84 - t * .78, -1.25 + t * 3, .16, .16, .09, '#55565c'); b.use('plankh');
  }
  for (const [y, z] of [[.93, -1.22], [.66, .72]]) for (const k of [0, .26]) b.box(0, y + k, z, 1.16, .2, .07, shadeHex(wood, k ? 1 : .85));
  b.use('plankh').box(0, .35, 1.25, 1.05, .08, .09, dark);
}
/* the open wagon bound with iron */
function boxWagonModel(b) {
  const red = '#7a3f30', iron = '#3f4046';
  for (const x of [-.7, .7]) for (const z of [-.72, .72]) spoked(b, x, z, .48, 8, '#6a3628');
  b.use('plankh'); b.box(0, .68, 0, 1.06, .14, 2.3, shadeHex(red, .7));
  for (let k = 0; k < 4; k++) { const y = .86 + k * .23, col = shadeHex(red, k % 2 ? 1.08 : .92); for (const x of [-.55, .55]) b.box(x, y, 0, .1, .215, 2.2, col); for (const z of [-1.08, 1.08]) b.box(0, y, z, 1.02, .215, .1, col); }
  b.use('metal'); for (const z of [-1.05, -.36, .36, 1.05]) for (const x of [-.61, .61]) { b.box(x, 1.2, z, .035, .98, .11, iron); for (const y of [.8, 1.15, 1.6]) b.blob(x * 1.04, y, z, .035, .035, .035, '#8c8f96', 0, 0); }
  for (const x of [-.54, .54]) for (const z of [-1.13, 1.13]) b.box(x, 1.2, z, .13, 1.0, .04, iron);
  b.box(0, 1.72, 1.09, 1.2, .07, .13, iron); b.box(0, 1.72, -1.09, 1.2, .07, .13, iron);
  for (const x of [-.3, .3]) stick(b, [x, .75, 1.15], [x, 1.25, 1.65], .055, '#5a2e22', 6); stick(b, [-.4, 1.25, 1.65], [.4, 1.25, 1.65], .06, '#5a2e22', 6);
  for (let i = 0; i < 7; i++) b.use('soil').blob(b.rnd(-.3, .3), 1.65, b.rnd(-.8, .8), .28, .17, .3, ['#b59a6a', '#a3855a'][i % 2], .2, 0);
}
/* the covered wagon */
function coveredWagonModel(b) {
  const wood = '#9a6838';
  for (const x of [-.74, .74]) { spoked(b, x, -.78, .54, 10, '#7a4c28'); spoked(b, x, .8, .42, 8, '#7a4c28'); }
  b.use('plankh'); for (let k = 0; k < 3; k++) { const y = .72 + k * .2, l = 2.15 + k * .2; for (const x of [-.56, .56]) b.box(x, y, 0, .09, .185, l, shadeHex(wood, k % 2 ? 1.1 : .9)); for (const z of [-l / 2, l / 2]) b.box(0, y, z, 1.14, .185, .09, shadeHex(wood, .85)); }
  b.box(0, .62, 0, 1.0, .1, 2.0, shadeHex(wood, .65));
  const hoop = (t, z, q = 1) => [Math.cos(t) * .66 * q, 1.2 + Math.sin(t) * 1.05 * q, z];
  const Z = [-1.3, -.86, -.43, 0, .43, .86, 1.3];
  b.use('wool'); for (let s = 0; s + 1 < Z.length; s++) for (let i = 0; i < 10; i++) { const a = i / 10 * PI, c = (i + 1) / 10 * PI, q = z => 1 - (Math.round(z / .43) % 2 ? .07 : 0); b.quad(hoop(a, Z[s], q(Z[s])), hoop(c, Z[s], q(Z[s])), hoop(c, Z[s + 1], q(Z[s + 1])), hoop(a, Z[s + 1], q(Z[s + 1])), s % 2 ? '#d9bd8a' : '#e6cd9c'); }
  b.use('plain'); for (let i = 0; i < 10; i++) { const a = i / 10 * PI, c = (i + 1) / 10 * PI; for (const z of [-1.31, 1.31]) { b.tube(hoop(a, z), hoop(c, z), .035, '#8a6a44', .035, 4); b.tri(hoop(a, z * .9, .8), hoop(c, z * .9, .8), [0, 1.2, z * .9], '#4a3020'); } }
}
/* the slatted hay wagon */
function hayWagonModel(b) {
  const wood = '#c97c34';
  for (const x of [-.72, .72]) for (const z of [-.78, .78]) spoked(b, x, z, .44, 8, '#8a4c20');
  b.use('plankh').box(0, .66, 0, 1.12, .12, 2.4, shadeHex(wood, .8));
  for (const x of [-.6, .6]) {
    for (const y of [.86, 1.58]) b.use('plankh').box(x * (y > 1 ? 1.08 : 1), y, 0, .09, .1, 2.5, wood);
    for (let z = -1.15; z <= 1.2; z += .29) stick(b, [x, .7, z], [x * 1.1, 1.62, z], .035, shadeHex(wood, 1.12), 5);
  }
  for (const z of [-1.2, 1.2]) { for (const y of [.88, 1.5]) b.use('plankh').box(0, y, z, 1.22, .1, .08, wood); for (let x = -.45; x <= .46; x += .22) stick(b, [x, .7, z], [x, 1.55, z], .035, wood, 5); }
  b.use('straw'); for (let i = 0; i < 16; i++) b.blob(b.rnd(-.36, .36), b.rnd(.95, 1.55), b.rnd(-.95, .95), .3, .24, .32, ['#d8b45a', '#c9a048', '#e3c46e'][i % 3], .4, 0);
  for (let i = 0; i < 60; i++) { const x = b.rnd(-.55, .55), y = b.rnd(1.45, 1.85), z = b.rnd(-1.1, 1.1); b.tri([x - .02, y - .2, z], [x + .02, y - .2, z], [x + b.rnd(-.2, .2), y + .14, z + b.rnd(-.2, .2)], '#e8cc78'); }
  stick(b, [0, .6, 1.2], [0, .25, 1.9], .06, '#8a4c20', 6);
}
const CART_MODELS = { handcart: handCartModel, boxwagon: boxWagonModel, covwagon: coveredWagonModel, haywagon: hayWagonModel };
for (const [k, make] of Object.entries(CART_MODELS)) {
  EXTRA_OBST[k] = () => { const m = tprop('ap_' + k, b => { b.seed = 37; make(b); }); m.scale.set(.8, .85, .85); return m; };
  OBST[k] = { h: 99, long: 1.1 };
}
APACHE_TYPES.splice(APACHE_TYPES.indexOf('cactus'), 1);   /* no cactus in a forest */
APACHE_TYPES.push('handcart', 'boxwagon', 'covwagon', 'haywagon');

/* ---------- animals ---------- */
/* an elk: pale body, dark neck and legs, great branching antlers */
function elk() {
  const g = new THREE.Group(), PALE = '#e2d8c2', DARKC = '#4a3020';
  const body = tprop('elk_body', b => { b.use('wool').blob(0, 1.08, -.04, .29, .33, .62, PALE, .08); b.blob(0, 1.12, .34, .27, .34, .3, '#8a6a4c', .1); b.blob(0, 1.1, -.55, .25, .29, .2, '#f4eede', .08); });
  const head = tprop('elk_head', b => {
    b.use('wool').tube([0, 1.15, .42], [0, 1.72, .78], .2, DARKC, .11, 7); b.blob(0, 1.78, .84, .13, .14, .17, DARKC, .06); b.tube([0, 1.77, .92], [0, 1.66, 1.18], .1, '#5a3c28', .055, 7); b.use('plain').blob(0, 1.66, 1.2, .055, .05, .05, '#1c1008', 0, 0);
    for (const s of [-1, 1]) {
      b.use('wool').tri([s * .1, 1.86, .8], [s * .34, 2.02, .74], [s * .12, 1.9, .72], '#6a4a32'); b.use('plain').blob(s * .11, 1.82, .93, .022, .022, .022, '#0c0804', 0, 0);
      const beam = [[s * .07, 1.88, .84], [s * .3, 2.22, .7], [s * .55, 2.45, .46], [s * .66, 2.72, .28], [s * .6, 2.98, .2]];
      b.use('bark'); for (let i = 0; i + 1 < beam.length; i++) b.tube(beam[i], beam[i + 1], .045 - i * .007, '#c9ac82', .038 - i * .007, 5);
      for (const [i, dx, dy, dz] of [[1, .02, .3, .36], [2, .06, .42, .18], [3, .26, .2, .02]]) b.tube(beam[i], [beam[i][0] + s * dx, beam[i][1] + dy, beam[i][2] + dz], .028, '#d9c29a', .006, 5);
    }
  });
  const tail = tprop('elk_tail', b => { b.use('wool').tri([-.07, 1.2, -.72], [.07, 1.2, -.72], [0, .92, -.84], '#f4eede'); });
  g.add(body, head, tail);
  g.userData.body = body; g.userData.head = new THREE.Group(); g.userData.tail = new THREE.Group(); g.add(g.userData.head, g.userData.tail);
  g.userData.legs = [0, 1, 2, 3].map(i => {
    const u = new THREE.Group(), front = i < 2; u.position.set(i % 2 ? .19 : -.19, .98, front ? .36 : -.42);
    u.add(tprop('elk_up' + (front ? 'f' : 'b'), b => b.use('wool').tube([0, .1, 0], [0, -.48, front ? 0 : -.05], front ? .11 : .14, DARKC, .055, 6)));
    const low = new THREE.Group(); low.position.set(0, -.48, front ? 0 : -.05);
    low.add(tprop('elk_low', b => { b.use('wool').tube([0, 0, 0], [0, -.44, .02], .055, '#3c2618', .038, 6); b.use('plain').tube([0, -.44, .02], [0, -.5, .05], .05, '#1c140e', .062, 6); }));
    u.add(low); u.userData = { low, ph: [0, .5, PI, PI + .5][i], front }; g.add(u); return u;
  });
  return g;
}
ANIMAL.elk = () => { const g = elk(), o = new THREE.Group(); g.scale.set(.8, .8, .8); o.add(g); o.userData = g.userData; return o; };
const FOREST_CRITTERS = ['donkey', 'donkey', 'donkey', 'elk', 'elk', 'elk', 'longhorn', 'cow', 'pig', 'sheep', 'dog', 'snake', 'rabbit', 'prairie'];


/* ---------- the people of the village ---------- */
/* the same pose the spears were modelled for (props/apaches.py), with a slow breath and a look round */
function folkPose(t, seed) {
  const b = Math.sin(t * 2.1 + seed), look = Math.sin(t * .45 + seed * 3);
  return { Spine: [.012 * b, 0, 0], Head: [-.012 * b, .32 * look * Math.abs(look), 0], LeftUpperArm: [-.22, 0, .2], LeftLowerArm: [-1.1, 0, 0],
    RightUpperArm: [0, 0, -.1 - .015 * b], RightLowerArm: [-.12 - .02 * b, 0, 0], LeftUpperLeg: [0, 0, .05], RightUpperLeg: [0, 0, -.05], LeftFoot: [0, 0, -.05], RightFoot: [0, 0, .05] };
}
/* a skinned figure is costly to make, so a handful are kept and moved to wherever the next villager is wanted */
const FOLK = { apacheMan: [], apacheWoman: [] }, FOLK_MAX = 4;
const inScene = o => { while (o.parent) o = o.parent; return o === scene; };
function villager(name) {
  let p = FOLK[name].find(p => !p.used || (p.seen && !inScene(p.actor.mesh)));
  if (!p) {
    if (FOLK[name].length >= FOLK_MAX) return null;
    const actor = new Actor(name); p = { actor, seed: rand(0, 9) }; p.y = actor.ground(folkPose(0, p.seed)); FOLK[name].push(p);
  }
  p.used = true; p.seen = false;
  return p;
}
/* one or two of them standing together; null when all are busy elsewhere */
function villagers(pair) {
  const first = pick(['apacheMan', 'apacheWoman']), names = pair ? [first, first === 'apacheMan' ? 'apacheWoman' : 'apacheMan'] : [first];
  const g = new THREE.Group(), list = [];
  for (const [i, name] of names.entries()) {
    const p = villager(name); if (!p) continue;
    const holder = group(p.actor.mesh); holder.position.set((i - (names.length - 1) / 2) * 1.05, 0, i ? -.35 : 0); g.add(holder); list.push(p);
  }
  g.userData.folk = list;
  return list.length ? g : null;
}
function updateFolk() {
  const t = G.time || 0;
  for (const s of scenery) for (const p of s.mesh.userData.folk || []) {
    p.seen = true;
    if (s.mesh.visible && s.d < 60) p.actor.apply(folkPose(t, p.seed), [0, p.y, 0]);
  }
}
