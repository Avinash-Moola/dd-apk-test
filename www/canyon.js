'use strict';
/* Canyon Road: for long stretches one side of the road falls away into a deep red valley, now left, now right.
   Also home to the telegraph line's rule (one side only, and not all the way) and the street's mining country props. */
const CANYON_X0 = 3.8, CANYON_X1 = 52, CAN_STEP = 2.6, CAN_ROWS = 96, CAN_FADE = 30, CAN_DEEP = 16;
let CANYON = [], canyonParts = null, canyonLast = 0;

/* which side the line of poles is on at this world distance (0: no poles here). Never both. */
function poleAt(w) { const i = Math.floor(w / 190), h = hash(i, 5.3); return h < .32 ? 0 : h < .66 ? -1 : 1; }

const onCanyonRoad = () => G.streetIndex === 1;
const smooth = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const stretchAt = (list, w, margin = 0) => list.find(s => w > s.a - margin && w < s.b + margin);
function canyonSideAt(w, margin = 0) { const s = stretchAt(CANYON, w, margin); return s ? s.side : 0; }
const canyonSide = (d, margin) => canyonSideAt((G.dist || 0) + d, margin);
/* any side where the ground is missing: creek or canyon */
const voidSide = (d, margin) => canyonSide(d, margin) || creekSide(d, margin);
/* how far from the middle of the road the ground ends there: usually a shoulder's width, now and then right at the verge */
function edgeOf(s, w) { return 3.8 - .95 * clamp((Math.sin(w / 31) + .5 * Math.sin(w / 13.3) - .15) * 1.8, 0, 1) * clamp((Math.min(w - s.a, s.b - w) - 30) / 14, 0, 1); }
function edgeAt(d) { const w = (G.dist || 0) + d, s = stretchAt(CANYON, w) || stretchAt(CREEK, w); return s ? edgeOf(s, w) : 3.8; }
/* the foot of the rock wall across from the drop; it opens into a cove now and then, where the diggings are */
function wallBase(w) { const i = Math.floor(w / 150), t = w - i * 150; return 4.75 + .3 * Math.sin(w / 9) + (hash(i, 8.8) < .55 ? 9.8 * smooth(Math.min(t - 35, 120 - t) / 16) : 0); }
/* Canyon Road climbs and dips */
let HILL = null;
/* Boot Hill: a slope that eases in, keeps on climbing, and eases out at the top */
const CLIMB = .13, CLIMB_EASE = 45;
const rampUp = x => { if (x <= 0) return 0; if (x >= CLIMB_EASE) return x - CLIMB_EASE / 2; const u = x / CLIMB_EASE; return CLIMB_EASE * u * u * u * (1 - u / 2); };
function climbHill() {
  const dist = G.dist || 0;
  if (G.cross || crossSoon(500)) return void canyonCut(dist + 192);
  if (!HILL) HILL = { a: dist + 8, b: Infinity, climb: true };
}
function heightAt(w) { if (!HILL) return 0; if (HILL.climb) return CLIMB * (rampUp(w - HILL.a) - rampUp(w - HILL.b + CLIMB_EASE)) + .55 * Math.sin(w / 23) * smooth(Math.min(w - HILL.a, HILL.b - w) / 60); const k = smooth(Math.min(w - HILL.a, HILL.b - w) / 90), x = w - HILL.a; return k * (3.2 * Math.sin(x / 55) + .5 * Math.sin(x / 27)); }
/* the road, the ground and the canyon ask for the same heights thousands of times a frame: each is worked out once,
   every half metre, and read off in between */
const HT = { hill: null, b: 0, dist: 0, base: 0, y: new Float64Array(1200) };
function hillY(d) {
  if (!HILL) return 0;
  const dist = G.dist || 0;
  if (HT.hill !== HILL || HT.b !== HILL.b || HT.dist !== dist) { HT.hill = HILL; HT.b = HILL.b; HT.dist = dist; HT.base = heightAt(dist); HT.y.fill(NaN); }
  const t = (d + 64) * 2, i = Math.floor(t);
  if (i < 0 || i > 1198) return heightAt(dist + d) - HT.base;
  const y = HT.y, a = y[i] === y[i] ? y[i] : (y[i] = heightAt(dist + i / 2 - 64)), c = y[i + 1] === y[i + 1] ? y[i + 1] : (y[i + 1] = heightAt(dist + (i + 1) / 2 - 64));
  return a + (c - a) * (t - i) - HT.base;
}
/* the shape of the rock at each step stays the same while it is in view */
function rockAt(s, profile, w) {
  if (w % CAN_STEP) return profile(s, w);
  if (s.cb !== s.b) { s.cb = s.b; s.cache = [new Map(), new Map()]; }
  const m = s.cache[profile === canyonProfile ? 0 : 1];
  let p = m.get(w);
  if (!p) { if (m.size > 200) m.clear(); m.set(w, p = profile(s, w)); }
  return p;
}
/* lifts the separate things standing on the road for the one picture, so that all the game's own sums stay flat */
function hillRender() {
  if (!HILL) return renderer.render(scene, camera);
  const moved = [];
  /* on Boot Hill the camera is left where it is, or it would tip up with the road and hide the climb */
  for (const o of (HILL.climb ? scene.children.filter(c => c !== camera) : fpOn() || G.cine ? scene.children : [...scene.children, camera])) { const z = o.position.z; if (o.userData.noHill || o.isLight || z < -185 || z > 30) continue; const y = hillY(-z); if (y) { moved.push(o, o.position.y); o.position.y += y; } }
  if (HILL.climb && (G.cine || G.roar)) {   /* the leader's shot climbs with the hill: move the eye up, and aim it at what is up there */
    moved.push(camera, camera.position.y); camera.position.y += hillY(-camera.position.z); const aim = G.cine ? clamp((G.cine.t - FIRE - .3) / .7, 0, 1) : roarW();   /* not while he sights along the gun, or it would sink out of view */
    camera.lookAt(camLook.x, camLook.y + hillY(-camLook.z) * aim, camLook.z); }
  renderer.render(scene, camera);
  for (let i = 0; i < moved.length; i += 2) moved[i].position.y = moved[i + 1];
}
function canyonClear() { CANYON = []; HILL = null; canyonLast = 0; if (canyonParts) { canyonParts.mesh.visible = false; for (const k in canyonParts.deco) { scene.remove(canyonParts.deco[k]); delete canyonParts.deco[k]; } } }
/* end the canyon at world distance w (a crossing or the next street is there) */
function canyonCut(w) { for (const s of CANYON) if (s.b > w) s.b = Math.max(s.a, w); CANYON = CANYON.filter(s => s.b - s.a > 2 * CAN_FADE); if (HILL) HILL.b = Math.min(HILL.b, w + 20); }
/* plans the canyon beyond the far end of the view, so that it never appears out of nowhere */
function canyonPlan() {
  const dist = G.dist || 0;
  if (HILL && dist > HILL.b + 60) HILL = null;
  if (onBoot()) return void climbHill();
  if (!onCanyonRoad()) return void forestHill();
  if (G.cross || crossSoon(500)) return void canyonCut(dist + 192);
  if (!HILL) HILL = { a: dist + 110, b: Infinity };
  const last = CANYON[CANYON.length - 1];
  if (last && last.b > dist + 200) return;
  const a = last && last.b > dist + 180 ? last.b : dist + 190, side = canyonLast ? -canyonLast : pick([-1, 1]);
  canyonLast = side; CANYON.push({ a, b: a + rand(190, 330), side });
}

/* rim to rim cross section: [x, y, colour] */
const CAN_ROCK = { lip: [.93, .81, .68], sand: [1, 1, 1], tan: [.9, .65, .49], red: [.72, .4, .31], dark: [.55, .3, .25], pale: [.94, .76, .62], deep: [.45, .26, .24], floor: [.83, .67, .53] };
function canyonProfile(s, w) {
  const k0 = clamp(Math.min(w - s.a, s.b - w) / CAN_FADE, 0, 1), k = k0 * k0 * (3 - 2 * k0), id = Math.round(w / CAN_STEP);
  const F = 22 + 8 * k + Math.sin(w * .047) * 2.6 * k + Math.sin(w * .13) * 1.2 * k;
  const R = CAN_ROCK, P = (x, y, col, jx = 0, jy = 0) => { const n = x * 3.1 + y * 1.7 + s.side * 11; return [x + (hash(id, n) - .5) * jx * k, y * k * CAN_DEEP / 16 + (hash(id, n + 7) - .5) * jy * k, col]; };
  const bulge = Math.sin(w * .11 + s.side) * 1.1 + Math.sin(w * .29) * .6;
  /* broad terraces that step away from the road, so that their tops and faces can be seen from it */
  const e = edgeOf(s, w), o = e - 3.8;
  const pts = [[3.62, -.012, R.sand], [3.95, .005, R.lip], P(4.2, -1.2, R.tan, .25, .2), P(4.5 + bulge * .2, -2.4, R.red, .5, .4), P(7.4 + bulge, -2.9, R.pale, 1.3, .5), P(7.8 + bulge, -4.6, R.tan, .9, .6),
    P(8.2 + bulge, -6.6, R.dark, .9, .8), P(11.2 + bulge, -7.1, R.pale, 1.5, .6), P(11.7 + bulge, -9.6, R.red, 1, .7), P(12.4 + bulge * .5, -12, R.dark, 1, .8),
    P(14.5, -12.6, R.tan, 1.5, .7), P(15.4, -16, R.deep, 1.2, .4), P((15.4 + F - 5.6) / 2, -16.3, R.floor, 1.5, .8), P(F - 5.6, -16, R.floor, 1, .5),
    P(F - 5 - bulge * .5, -11.5, R.deep, 1.2, 1), P(F - 4.4 - bulge * .5, -8.4, R.dark, 1.1, .7), P(F - 2.7, -7.9, R.pale, 1.2, .6), P(F - 2.1, -5, R.red, 1, .8), P(F - 1.4, -2.5, R.tan, .9, .6), P(F - .2, -2.1, R.pale, 1, .4),
    [F + .25 + (hash(id, 3) - .5) * k, -.012 + .9 * k * hash(id, 9), R.red], [F + 4.5, -.012, R.lip], [CANYON_X1 + .2, -.012, R.sand]];
  for (let i = 0; i < 7; i++) pts[i][0] += o * (1 - i / 7);      /* the lip and the first ledge move in with the edge */
  pts[0][0] = e - .18; pts[1][0] = e + .08;
  return pts;
}
/* the other side of the road: a cliff in ledges, rising well over the runner's head. x runs away from the road */
function wallProfile(s, w) {
  const k = smooth(Math.min(w - s.a, s.b - w) / CAN_FADE), id = Math.round(w / CAN_STEP), B = wallBase(w), R = CAN_ROCK;
  const tall = k * (.82 + .22 * Math.sin(w * .033 + s.side) + .12 * Math.sin(w * .12)), bulge = Math.sin(w * .17) * .6 + Math.sin(w * .43) * .35;
  const P = (x, y, col, jx = 0, jy = 0) => { const n = x * 5.7 + y * 1.3; return [B + x + (hash(id, n) - .5) * jx, y * tall + (y ? (hash(id, n + 4) - .5) * jy * k : -.012), col]; };
  return [P(-.9, 0, R.sand), P(0, .35, R.tan, .3, .2), P(.7, 1.7, R.lip, .6, .4), P(.9 + bulge, 5.4, R.red, 1, .7), P(2.3 + bulge, 5.9, R.pale, 1.2, .5), P(2.5 + bulge, 9, R.dark, .9, .8), P(3 + bulge, 11.4, R.tan, .8, .8),
    P(5 + bulge * .5, 12, R.pale, 1.4, .6), P(5.4 + bulge * .5, 15.8, R.red, 1, .9), P(7.2, 18.4, R.dark, 1.2, .8), P(11, 19, R.lip, 2, 1.6), P(30, 18, R.sand, 2, 2), [56, -.05, R.sand]];
}
function canyonMeshes() {
  const geo = new THREE.BufferGeometry(), n = CAN_ROWS * 40 * 2 * 9;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n / 3 * 2), 2)); geo.computeVertexNormals();
  const t = new THREE.CanvasTexture(DIRT.sand); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide })); mesh.frustumCulled = false; scene.add(mesh);
  return { mesh, deco: {} };
}
/* one side of the gorge, row by row. Written straight into the sheet's own arrays: making a little list for every
   corner of every face, sixty times a second, was what made this road uneven */
const ROCK_CORNERS = [[[0, 1, 2], [0, 2, 3]], [[0, 1, 3], [1, 2, 3]]];
const RX4 = new Float64Array(4), RY4 = new Float64Array(4), RZ4 = new Float64Array(4), RU4 = new Float64Array(4), RV4 = new Float64Array(4);
function layRock(B, s, profile, flip, R, dist) {
  const Q = B.P, C = B.C, U = B.U;
  let a = rockAt(s, profile, R[0]);
  for (let i = 0; i + 1 < R.length; i++) {
    const w0 = R[i], w1 = R[i + 1], b = rockAt(s, profile, w1), id = Math.round(w0 / CAN_STEP);
    const d0 = w0 - dist, d1 = w1 - dist, x0 = curveX(d0), x1 = curveX(d1), h0 = hillY(d0), h1 = hillY(d1);
    for (let c = 0; c + 1 < a.length; c++) {
      if (B.i + 18 > Q.length) return;
      const m = a[c], n = a[c + 1], o = b[c + 1], p = b[c];
      RX4[0] = x0 + flip * m[0]; RY4[0] = m[1] + h0; RZ4[0] = -d0; RX4[1] = x0 + flip * n[0]; RY4[1] = n[1] + h0; RZ4[1] = -d0;
      RX4[2] = x1 + flip * o[0]; RY4[2] = o[1] + h1; RZ4[2] = -d1; RX4[3] = x1 + flip * p[0]; RY4[3] = p[1] + h1; RZ4[3] = -d1;
      RU4[0] = m[0] / 12; RU4[1] = n[0] / 12 + n[1] / 9; RU4[2] = o[0] / 12 + o[1] / 9; RU4[3] = p[0] / 12; RV4[0] = RV4[1] = w0 / 12; RV4[2] = RV4[3] = w1 / 12;
      const sh = c === 0 || c === a.length - 2 ? 1 : .9 + hash(id, c) * .17;
      const two = ROCK_CORNERS[(id + c) % 2 ? 0 : 1];
      for (let t = 0; t < 2; t++) for (let v = 0; v < 3; v++) {
        const q = two[t][v], col = (q === 0 ? m : q === 1 ? n : q === 2 ? o : p)[2], at = B.i;
        Q[at] = RX4[q]; Q[at + 1] = RY4[q]; Q[at + 2] = RZ4[q]; C[at] = col[0] * sh; C[at + 1] = col[1] * sh; C[at + 2] = col[2] * sh; B.i = at + 3;
        U[B.j++] = RU4[q]; U[B.j++] = RV4[q];
      }
    }
    a = b;
  }
}
function updateCanyon() {
  if (!CANYON.length) { if (canyonParts && canyonParts.mesh.visible) { canyonParts.mesh.visible = false; for (const k in canyonParts.deco) { scene.remove(canyonParts.deco[k]); delete canyonParts.deco[k]; } } return; }
  if (!canyonParts) canyonParts = canyonMeshes();
  const dist = G.dist || 0, near = dist - 32, far = dist + 190, want = {};
  CANYON = CANYON.filter(s => s.b > near);
  const B = filler(canyonParts.mesh); canyonParts.mesh.visible = true;
  for (const s of CANYON) {
    const lo = Math.max(s.a, near), hi = Math.min(s.b, far); if (hi <= lo) continue;
    const R = [lo]; for (let w = Math.floor(lo / CAN_STEP + 1) * CAN_STEP; w < hi - .05; w += CAN_STEP) R.push(w); R.push(hi);
    layRock(B, s, canyonProfile, s.side, R, dist);
    layRock(B, s, wallProfile, -s.side, R, dist);
    /* rock towers on the valley floor, buttes and cactus on the far rim: one group every 22 m */
    for (let k = Math.ceil((s.a + CAN_FADE * .7) / 22); k * 22 < Math.min(s.b - CAN_FADE * .7, far); k++) {
      const w = k * 22; if (w < near) continue;
      const key = s.side + ':' + k; want[key] = 1;
      let g = canyonParts.deco[key];
      if (!g) {
        g = canyonParts.deco[key] = new THREE.Group();
        const h = n => hash(k, n + s.side * 3), pr = canyonProfile(s, w), F = pr[pr.length - 3][0];
        const put = (m, x, y, z, sc, turn) => { m.position.set(s.side * x, y, z); m.scale.set(sc, sc, sc); m.rotation.y = turn; g.add(m); };
        /* tall spires that rise past the road */
        if (h(23) < .62) put(spire(h(24) * 2 | 0), 10 + h(25) * Math.max(1, F - 17), -16.4, h(26) * 12 - 6, .82 + h(27) * .36, h(28) * TAU);
        if (h(1) < .5) put(butte(h(2) * 3 | 0), 18 + h(3) * Math.max(1, F - 25), -16.4, h(4) * 8 - 4, .7 + h(5) * .4, h(6) * TAU);
        put(butte(h(7) * 3 | 0), F + 7 + h(8) * 9, -.3, h(9) * 10 - 5, .55 + h(10) * .6, h(11) * TAU);
        if (h(12) < .6) put(tprop('nature0', NATURE[0]), 16.5 + h(13) * 5, -16.1, h(14) * 14 - 7, 1.3, h(15) * TAU);
        if (h(16) < .5) put(tprop('nature4', NATURE[4]), 16 + h(17) * 6, -16.2, h(18) * 14 - 7, 2.2, h(19) * TAU);
        if (h(20) < .5) put(tprop('nature1', NATURE[1]), F + 1.5 + h(21) * 3, 0, h(22) * 14 - 7, 1.1, 0);
        /* green scrub clinging to the first ledge */
        for (let j = 0; j < 4; j++) if (h(42 + j) < .65) { const z = h(46 + j) * 22 - 11, wl = wallProfile(s, w - z), q = h(50 + j), x = wl[3][0] + (wl[4][0] - wl[3][0]) * q, y = wl[3][1] + (wl[4][1] - wl[3][1]) * q; put(tprop('nature5', NATURE[5]), -x, y - .12, z, .7 + h(54 + j) * .6, h(58 + j) * TAU); }
        /* boulders and scrub fallen to the foot of the wall */
        for (let j = 0; j < 3; j++) if (h(30 + j) < .7) { const z = h(33 + j) * 20 - 10; put(tprop('nature' + (j % 2 ? 5 : 4), NATURE[j % 2 ? 5 : 4]), -(wallBase(w - z) + .1), 0, z, .7 + h(36 + j) * .5, h(39 + j) * TAU); }
        scene.add(g);
      }
      const d = w - dist; g.position.set(curveX(d), 0, -d); g.visible = !overRail(d, 11);
    }
  }
  B.done();
  for (const key in canyonParts.deco) if (!want[key]) { scene.remove(canyonParts.deco[key]); delete canyonParts.deco[key]; }
}
/* scenery standing over the drop or inside the rock steps aside */
function canyonScenery(s) {
  if (s.slot === 'pole') return;
  const c = stretchAt(CANYON, (G.dist || 0) + s.d, 4); if (!c) return;
  if (s.side === c.side) { if (Math.abs(s.x) > edgeOf(c, (G.dist || 0) + s.d) - .6 && Math.abs(s.x) < CANYON_X1) s.mesh.visible = false; }
  else if (Math.abs(s.x) + (s.slot === 'mid' ? 3 : 1) > wallBase((G.dist || 0) + s.d)) s.mesh.visible = false;
}

/* ---------- mining country ---------- */
/* a ragged column of rock in coloured layers */
function strata(b, x, z, y, rx, rz, layers, seed) {
  const N = 8, ring = (r, h, l) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU + seed, q = .74 + .5 * hash(i + seed * 13, l); return [x + Math.cos(a) * rx * r * q, h, z + Math.sin(a) * rz * r * q]; });
  const cols = ['#a8502f', '#c96a3c', '#d9895a', '#b55a34', '#e0a06a', '#984628'];
  let low = ring(1.12, y, 0);
  layers.forEach(([h, r], l) => {
    const top = ring(r, y + h, l + 1), col = cols[(l + (seed * 7 | 0)) % cols.length];
    b.use('rock'); for (let i = 0; i < N; i++) { const j = (i + 1) % N; b.quad(low[i], low[j], top[j], top[i], col); }
    const ledge = ring(r * .9, y + h + .05, l + 1); for (let i = 0; i < N; i++) { const j = (i + 1) % N; b.quad(top[i], top[j], ledge[j], ledge[i], '#e6b27c'); }
    low = ledge; y += h;
  });
  for (let i = 1; i + 1 < N; i++) b.tri(low[0], low[i], low[i + 1], '#e2a872');
}
const BUTTES = [
  b => { strata(b, 0, 0, 0, 3.1, 2.7, [[2, .98], [2.4, .86], [2.6, .8], [1.8, .72]], .3); strata(b, 3.1, 1, 0, 1.5, 1.4, [[1.6, .95], [1.8, .7]], 1.1); strata(b, -2.8, -.8, 0, 1.3, 1.2, [[1.4, .9]], 2); },
  b => { strata(b, 0, 0, 0, 1.9, 1.8, [[3, .92], [3.4, .74], [2.8, .66], [1.2, .78]], 1.7); strata(b, 2.1, -.6, 0, 1.1, 1, [[2.4, .85], [1.6, .6]], .6); },
  b => { strata(b, 0, 0, 0, 4.8, 3, [[1.5, 1], [1.8, .9], [1.3, .84]], 2.4); strata(b, -1.4, .2, 4.6, 2, 1.7, [[2.2, .85], [1, .7]], .9); }
];
const butte = i => tprop('butte' + i, BUTTES[i]);
const SPIRES = [
  b => { strata(b, 0, 0, 0, 2.3, 2.1, [[3.5, .92], [4, .7], [3.6, .62], [3, .52], [2.4, .6], [1.6, .4]], .9); strata(b, 2, .8, 0, 1.2, 1.1, [[3.2, .85], [2.6, .6]], 2.2); },
  b => { strata(b, 0, 0, 0, 2.6, 2.2, [[4, .9], [3.8, .78], [3.4, .74], [2.6, .6], [1.2, .78]], 2.7); strata(b, -2.1, .5, 0, 1.1, 1.2, [[5, .7], [3, .52]], .4); }
];
const spire = i => tprop('spire' + i, SPIRES[i]);

/* a prospectors' camp: tents, the headframe over the shaft, an ore cart and a fire */
function campModel(b) {
  const tent = (x, z, w, col, edge) => { b.use('wool'); b.quad([x - w, 0, z + .9], [x, 1.7, z + .8], [x, 1.7, z - .8], [x - w, 0, z - .9], col); b.quad([x + w, 0, z + .9], [x + w, 0, z - .9], [x, 1.7, z - .8], [x, 1.7, z + .8], shadeHex(col, .88)); b.tri([x - w, 0, z - .9], [x, 1.7, z - .8], [x + w, 0, z - .9], edge); b.tri([x - w, 0, z + .9], [x - .12, 0, z + .88], [x, 1.7, z + .8], col); b.tri([x + w, 0, z + .9], [x, 1.7, z + .8], [x + .12, 0, z + .88], col); b.use('plain').tri([x - .3, .01, z + .5], [x + .3, .01, z + .5], [x, 1.25, z + .55], '#2a1a12'); b.use('bark').tube([x, 0, z + .84], [x, 1.85, z + .84], .05, '#7a5230', .04, 5); };
  tent(-2.1, -.2, 1.15, '#e8d9b4', '#c9b88e'); tent(2.35, -.7, .95, '#cdbb92', '#a8966e');
  b.use('bark'); for (const x of [-.75, .75]) for (const z of [-1.5, -.3]) b.tube([x, 0, z], [x * .45, 3.6, z * .7 - .28], .1, '#8a5a36', .08, 6);
  b.use('plankh'); b.box(0, 3.66, -.9, 1.1, .16, 1.3, '#6a4228'); b.box(0, 1.8, -1.2, 1.2, .1, .1, '#6a4228'); b.box(0, 1.8, -.55, 1.2, .1, .1, '#6a4228');
  b.use('plain'); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, c = (k + 1) / 10 * TAU; b.tube([Math.cos(a) * .36, 4.05 + Math.sin(a) * .36, -.9], [Math.cos(c) * .36, 4.05 + Math.sin(c) * .36, -.9], .045, IRON, .045, 4); if (k % 2) b.tube([0, 4.05, -.9], [Math.cos(a) * .36, 4.05 + Math.sin(a) * .36, -.9], .02, IRON, .02, 3); }
  b.tube([.36, 4.05, -.9], [.36, 1.0, -.9], .016, '#d9c28a', .016, 3); b.use('plankv').tube([.36, .65, -.9], [.36, 1.0, -.9], .2, '#8a5a36', .24, 9);
  b.use('stone').tube([0, 0, -.9], [0, .42, -.9], .62, '#a8927c', .58, 10); b.use('plain').tube([0, .43, -.9], [0, .44, -.9], .46, '#120a06', .46, 10);
  b.use('plankh'); for (let z = .4; z < 2.6; z += .34) b.box(.2, .03, z, .9, .05, .14, DARK); b.use('plain'); for (const x of [-.08, .48]) b.box(x, .08, 1.45, .06, .06, 2.4, '#8a8f98');
  b.use('metal'); for (const t of [-1, 1]) { b.quad([-.14, .3, 1.5 + t * .3], [.54, .3, 1.5 + t * .3], [.68, .78, 1.5 + t * .42], [-.28, .78, 1.5 + t * .42], '#8a7a70'); b.quad([.2 + t * .34, .3, 1.2], [.2 + t * .34, .3, 1.8], [.2 + t * .48, .78, 1.92], [.2 + t * .48, .78, 1.08], '#766860'); }
  b.use('plain'); for (const x of [-.14, .54]) for (const z of [1.25, 1.75]) b.tube([x - .05, .2, z], [x + .05, .2, z], .14, IRON, .14, 8);
  b.use('rock'); for (let k = 0; k < 14; k++) b.blob(.2 + b.rnd(-.38, .38), b.rnd(.72, .9), 1.5 + b.rnd(-.3, .3), .13, .11, .13, k % 3 ? '#8d6a52' : '#ffc629', .3, 0);
  for (let k = 0; k < 9; k++) b.blob(1.5 + b.rnd(-.45, .45), b.rnd(.05, .34), .9 + b.rnd(-.4, .4), .2, .16, .2, k % 4 ? '#a8785a' : '#e8b23a', .3, 0);
  b.use('bark'); for (let k = 0; k < 4; k++) { const a = k * .8; b.tube([-1.35 - Math.cos(a) * .3, .06, 1.7 - Math.sin(a) * .3], [-1.35 + Math.cos(a) * .3, .12, 1.7 + Math.sin(a) * .3], .06, '#7a5230', .06, 5); }
  b.use('plain'); for (let k = 0; k < 5; k++) { const x = -1.35 + b.rnd(-.14, .14), z = 1.7 + b.rnd(-.14, .14); b.tube([x, .1, z], [x + b.rnd(-.08, .08), b.rnd(.4, .65), z], .09, k % 2 ? '#ff7a1e' : '#ffd23f', .004, 5); }
  crate(b, -2.7, 1.4, .6); crate(b, -2.65, 1.35, .42, .6, -.3); barrel(b, 2.6, 1.0);
  b.use('plankv').tube([1.9, 0, 1.6], [2.3, 1.15, 1.2], .035, WOOD, .035, 5); b.use('plain').tube([2.0, 1.05, 1.25], [2.6, 1.22, 1.15], .05, IRON, .015, 5);
}
/* a timber yard: felled trunks, sawn planks, a sawhorse and a stump with its axe */
function lumberModel(b) {
  const log = (x, y, z, len, r) => { b.use('bark').tube([x - len / 2, y, z], [x + len / 2, y, z], r, '#9a6a43', r, 9); b.use('plain'); for (const s of [-1, 1]) { b.tube([x + s * len / 2, y, z], [x + s * (len / 2 + .02), y, z], r * .84, '#e0b57a', r * .84, 9); b.tube([x + s * (len / 2 + .02), y, z], [x + s * (len / 2 + .03), y, z], r * .4, '#c2905a', r * .4, 9); } };
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) log(-.8, .28 + row * .48, -1.2 + i * .56 + row * .28, 3.4 - row * .2, .28);
  b.use('plankh'); for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) b.box(1.9 + (k % 2) * .06, .1 + k * .15, -.6 + j * .32, 1.7, .1, .26, k % 2 ? '#e4b87a' : '#d6a466');
  for (const x of [-.55, .55]) for (const s of [-1, 1]) b.tube([x, 0, 1.3 + s * .3], [x, .68, 1.3 - s * .06], .045, '#8a5a36', .045, 4);
  log(0, .82, 1.3, 2, .17);
  b.use('bark').tube([2.1, 0, 1.4], [2.1, .46, 1.4], .34, '#8a5a36', .3, 9); b.use('plain').tube([2.1, .46, 1.4], [2.1, .48, 1.4], .27, '#e0b57a', .27, 9);
  b.use('plankv').tube([2.1, .48, 1.4], [2.55, 1.15, 1.45], .035, WOOD, .035, 5); b.use('plain').tri([2.05, .44, 1.4], [2.36, .66, 1.4], [2.02, .76, 1.4], '#8a8f98');
  b.use('soil').blob(.4, .05, 2.0, .9, .2, .5, '#e0b980', .25);
}
const miningCamp = () => group(tprop('camp', campModel), at(sign('MINING CAMP', 2, .42), 0, 2.45, -.22));
const lumberYard = () => tprop('lumber', lumberModel);

/* what stands beside Canyon Road: sawmills, smithies and diggings, hardly any of the town's trades */
const TOWNFOLK = SHOPS.map((s, i) => i).filter(i => SHOPS[i][0] !== 'BLACKSMITH');
function canyonBuilding(side) {
  const r = Math.random(), face = (m, x, k = 1) => { m.rotation.y = -side * PI / 2 * k; return { m, x }; };
  if (r < .22) return face(PLACES[3](), 8.4, .8);                                  /* sawmill */
  if (r < .40) return face(shop(SHOPS.findIndex(s => s[0] === 'BLACKSMITH')), 7.8);
  if (r < .58) return face(miningCamp(), 8.2, .85);
  if (r < .70) return face(pick([PLACES[4], PLACES[5]])(), 8.6, .8);              /* gold and silver mines */
  if (r < .80) return face(lumberYard(), 7.8, .9);
  if (r < .90) { const m = butte(Math.random() * 3 | 0), s = rand(.35, .55); m.scale.set(s, s, s); m.rotation.y = rand(0, TAU); return { m, x: 9.5 }; }
  if (r < .95) return face(pick([PLACES[7], PLACES[8]])(), 8.4, .8);              /* cabin, bunkhouse */
  return face(shop(pick(TOWNFOLK)), 7.6);
}
function canyonDistant() {
  const r = Math.random();
  if (r < .55) { const m = butte(Math.random() * 3 | 0), s = rand(.6, 1.15); m.scale.set(s, s, s); m.rotation.y = rand(0, TAU); return { m, x: rand(17, 34) }; }
  const k = pick([0, 0, 1, 2, 4, 5]), m = tprop('nature' + k, NATURE[k]), s = rand(.85, 1.3); m.scale.set(s, s, s); return { m, x: rand(11, 26) };
}
