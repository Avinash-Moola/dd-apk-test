'use strict';
/* Creek Street: a river runs beside the road. At each bridge it pours into the crossing river and carries on along the other side.
   Stretches are kept in world distance: { a, b, side, fromBridge, toBridge }. */
const CREEK_X0 = 3.8, CREEK_X1 = 13;           /* the strip of ground the river takes over */
const CREEK_Y = -.55, CSTEP = 1.6, CROWS = 190;
const GROUND_X = [-150,-120,-95,-72,-52,-36,-24,-13,-3.8,0,3.8,13,24,36,52,72,95,120,150];
let CREEK = [], creekParts = null;
const CREEK_DECO = {};

const creekOpen = () => CREEK.find(s => s.b === Infinity);
/* which side the water is on at this world distance (0: neither) */
function creekSideAt(w, margin = 0) { const s = CREEK.find(s => w > s.a - margin && w < s.b + margin); return s ? s.side : 0; }
const creekSide = (d, margin) => creekSideAt((G.dist || 0) + d, margin);
function creekStart(w, side = pick([-1, 1])) { if (!creekOpen()) CREEK.push({ a: w, b: Infinity, side, fromBridge: false, toBridge: false }); }
function creekEnd(w) { const s = creekOpen(); if (!s) return; s.b = Math.max(w, s.a); if (s.b - s.a < 20) CREEK.splice(CREEK.indexOf(s), 1); }
/* a bridge at world distance w: returns the side the water comes in on, for the bridge to open its bank there */
function creekBridge(w) {
  const s = creekOpen(); if (!s || w < s.a + 34) return 0;
  s.b = w - RIVER; s.toBridge = true;
  CREEK.push({ a: w + RIVER, b: Infinity, side: -s.side, fromBridge: true, toBridge: false });
  return s.side;
}
function creekClear() { CREEK = []; if (creekParts) { for (const m of creekParts.all) m.visible = false; for (const k in creekParts.deco) { scene.remove(creekParts.deco[k]); delete creekParts.deco[k]; } } }

/* how wide the water is here: it swells and narrows, and closes to nothing where a stretch begins or ends on dry land */
function creekShape(s, w) {
  let k = 1;
  if (!s.fromBridge) k = Math.min(k, (w - s.a) / 11); if (!s.toBridge) k = Math.min(k, (s.b - w) / 11);
  k = clamp(k, 0, 1);
  let n = 4.55 - (3.8 - edgeOf(s, w)) + .22 * Math.sin(w * .21) + .14 * Math.sin(w * .57), f = 10.5 + 1.05 * Math.sin(w * .075) + .45 * Math.sin(w * .19);
  const m = (n + f) / 2; n = m - (m - n) * k; f = m + (f - m) * k;
  let y = -.95 + (CREEK_Y + .95) * clamp((k - .5) * 2.2, 0, 1);
  if (s.toBridge) y -= .93 * clamp((w - (s.b - 2)) / 5, 0, 1);       /* rapids down into the crossing river */
  if (s.fromBridge) y -= .93 * clamp((s.a + 2 - w) / 5, 0, 1);
  return { n, f, k, y };
}
const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

function creekMeshes() {
  const make = (tris, map, mat) => {
    const geo = new THREE.BufferGeometry(), n = tris * 9;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris * 6), 2)); geo.computeVertexNormals();
    let m = mat; if (!m) { const t = new THREE.CanvasTexture(map); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; scene.add(mesh); return mesh;
  };
  const bank = make(CROWS * 9 * 2, DIRT.sand), water = make(CROWS * 6 * 2, DIRT.water), foam = make(CROWS * 2 * 2, null, material('lit'));
  return { bank, water, foam, all: [bank, water, foam], deco: {} };
}

/* one normal a triangle, worked out in place: the library's own way makes thousands of little objects each frame */
function flatNormals(g, used) {
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  for (let i = 0; i < used; i += 9) {
    const ax = P[i+6] - P[i+3], ay = P[i+7] - P[i+4], az = P[i+8] - P[i+5], bx = P[i] - P[i+3], by = P[i+1] - P[i+4], bz = P[i+2] - P[i+5];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
    const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
    for (let k = i; k < i + 9; k += 3) { N[k] = x; N[k+1] = y; N[k+2] = z; }
  }
  g.attributes.normal.needsUpdate = true;
}
/* writes triangles into a mesh, then blanks whatever is left over */
function filler(mesh) {
  const g = mesh.geometry, P = g.attributes.position.array, C = g.attributes.color.array, U = g.attributes.uv.array; let i = 0, j = 0;
  return {
    P, C, U, get i() { return i; }, set i(v) { i = v; }, get j() { return j; }, set j(v) { j = v; },
    tri(p, cols, uvs) { if (i + 9 > P.length) return; for (let v = 0; v < 3; v++) { P[i] = p[v][0]; P[i+1] = p[v][1]; P[i+2] = p[v][2]; const c = cols.length === 3 && cols[0].length ? cols[v] : cols; C[i] = c[0]; C[i+1] = c[1]; C[i+2] = c[2]; i += 3; U[j++] = uvs ? uvs[v][0] : 0; U[j++] = uvs ? uvs[v][1] : 0; } },
    done() { P.fill(0, i); for (const k of ['position', 'color', 'uv']) g.attributes[k].needsUpdate = true; flatNormals(g, i); }
  };
}

const SAND = [1, 1, 1], DAMP = [.84, .7, .56], WET = [.56, .43, .33], BED = [.2, .3, .34];
const WATER = [[.2,.55,.72], [.25,.62,.77], [.17,.48,.68], [.3,.68,.8], [.22,.58,.74]], GLINT = [.72,.9,.93];
function updateCreek() {
  if (!CREEK.length) { if (creekParts && creekParts.bank.visible) creekClear(); return; }
  if (!creekParts) creekParts = creekMeshes();
  const dist = G.dist || 0, near = dist - 30, far = dist + 178, time = G.time || 0, flow = time * 1.6;
  CREEK = CREEK.filter(s => s.b > near);
  const B = filler(creekParts.bank), W = filler(creekParts.water), F = filler(creekParts.foam), want = {};
  for (const m of creekParts.all) m.visible = true;
  for (const s of CREEK) {
    const lo = Math.max(s.a, near), hi = Math.min(s.b, far); if (hi <= lo) continue;
    /* rows sit at fixed world distances, so that the facets travel with the ground */
    const rows = (from, to) => { const r = [from]; for (let w = Math.floor(from / CSTEP + 1) * CSTEP; w < to - .05; w += CSTEP) r.push(w); r.push(to); return r; };
    const P = (w, x, y) => { const d = w - dist; return [curveX(d) + s.side * x, y, -d]; };
    const profile = w => { const q = creekShape(s, w), k = q.k, j = n => (hash(Math.round(w / CSTEP), n + s.side * 9) - .5) * k;
      const e = edgeOf(s, w);
      return [[e - .18, -.012, SAND], [e + .08, .004, SAND], [q.n - .28, -.16 * k + j(1) * .08, DAMP], [q.n, -.66 * k, WET], [q.n + .55, -1.0 * k, BED],
        [q.f - .55, -1.0 * k, BED], [q.f, -.66 * k, WET], [q.f + .4 + j(2) * .3, -.14 * k + j(3) * .1, DAMP], [q.f + 1.15 + j(4) * .5, -.04 * k + Math.max(0, j(5)) * .5, SAND], [CREEK_X1 + .15, -.012, SAND]]; };
    const R = rows(lo, hi);
    for (let i = 0; i + 1 < R.length; i++) {
      const w0 = R[i], w1 = R[i+1], a = profile(w0), b = profile(w1), sh = .94 + hash(Math.round(w0 / CSTEP), 3) * .09;
      for (let c = 0; c + 1 < a.length; c++) {
        const p = [P(w0, a[c][0], a[c][1]), P(w0, a[c+1][0], a[c+1][1]), P(w1, b[c+1][0], b[c+1][1]), P(w1, b[c][0], b[c][1])];
        const col = [a[c][2], a[c+1][2], b[c+1][2], b[c][2]].map(v => v.map(x => x * (c === 0 || c === 8 ? 1 : sh)));
        const uv = [[a[c][0] / 12, w0 / 12], [a[c+1][0] / 12, w0 / 12], [b[c+1][0] / 12, w1 / 12], [b[c][0] / 12, w1 / 12]];
        for (const t of [[0,1,2], [0,2,3]]) B.tri(t.map(n => p[n]), t.map(n => col[n]), t.map(n => uv[n]));
      }
    }
    /* an earth skirt under each cut end, so that no hole shows where the bank meets the bridge's bank */
    for (const [w, on] of [[s.a, s.fromBridge], [s.b, s.toBridge]]) {
      if (!on || w <= near || w >= far) continue;
      const a = profile(w);
      for (let c = 0; c + 1 < a.length; c++) {
        const top = [P(w, a[c][0], a[c][1]), P(w, a[c+1][0], a[c+1][1])], low = [P(w, a[c][0], -1.9), P(w, a[c+1][0], -1.9)];
        const uv = [[a[c][0] / 12, 0], [a[c+1][0] / 12, 0], [a[c+1][0] / 12, .16], [a[c][0] / 12, .16]], q = [top[0], top[1], low[1], low[0]], col = [a[c][2], a[c+1][2], WET, WET];
        for (const t of [[0,1,2], [0,2,3]]) B.tri(t.map(n => q[n]), t.map(n => col[n]), t.map(n => uv[n]));
      }
    }
    /* the water: broad facets that bob a little, each its own blue, with the ripple picture sliding downstream */
    const wl = s.fromBridge ? Math.max(s.a - 3.5, near) : lo, wh = s.toBridge ? Math.min(s.b + 3.5, far) : hi, V = rows(wl, wh), NC = 6;
    const vert = (w, c) => { const q = creekShape(s, clamp(w, s.a, s.b)), rq = creekShape(s, w), t = c / NC, inner = c > 0 && c < NC, id = Math.round(w / CSTEP);
      const x = q.n - .2 + (q.f - q.n + .4) * t + (inner ? (hash(id, c) - .5) * .75 : 0), y = rq.y + (inner ? Math.sin(time * 2.2 + w * 1.3 + c * 2.1) * .055 * q.k : 0);
      return { p: P(w, x, y), uv: [x / 4.2, (w + flow) / 4.2], q }; };
    let prev = V.length ? Array.from({ length: NC + 1 }, (_, c) => vert(V[0], c)) : [];
    for (let i = 1; i < V.length; i++) {
      const row = Array.from({ length: NC + 1 }, (_, c) => vert(V[i], c)), id = Math.round(V[i] / CSTEP);
      for (let c = 0; c < NC; c++) {
        const q = [prev[c], prev[c+1], row[c+1], row[c]], flip = (id + c) % 2 ? [[0,1,2], [0,2,3]] : [[0,1,3], [1,2,3]];
        flip.forEach((t, n) => { const h = hash(id * 2 + n, c), edge = c === 0 || c === NC - 1; let col = WATER[h * 5 | 0];
          if (edge) col = col.map((v, k) => v + [.16, .14, .08][k]); if (hash(id * 3 + n, c + 17) > .955) col = GLINT;
          W.tri(t.map(m => q[m].p), col, t.map(m => q[m].uv)); });
      }
      /* broken white water along both shores */
      for (const [c, dir] of [[0, 1], [NC, -1]]) {
        const q = row[c].q; if (q.k < .8 || hash(id, c + 40) < .3) continue;
        const w0 = V[i-1], w1 = V[i], x = dir > 0 ? q.n + .05 : q.f - .05, y = creekShape(s, w1).y + .035 + Math.sin(time * 3 + w1) * .012;
        F.tri([P(w0, x, y), P((w0 + w1) / 2, x + dir * (.18 + hash(id, c) * .34), y), P(w1, x, y)], [.93, .97, .98]);
      }
      prev = row;
    }
    /* rocks, reeds and bushes along the shores, in ten metre pieces */
    for (let k = Math.ceil(lo / 10); (k + 1) * 10 < hi; k++) {
      const w = k * 10 + 5, q = creekShape(s, w); if (q.k < .95) continue;
      const v = Math.floor(hash(k, s.side) * 5), key = s.side + ':' + k;
      want[key] = 1;
      let g = creekParts.deco[key];
      if (!g) { g = creekParts.deco[key] = new THREE.Group(); g.add(creekShore('near', s.side, v), creekShore('far', s.side, (v + k) % 5 < 0 ? 0 : v)); scene.add(g); }
      const d = w - dist, dx = curveX(d + 5) - curveX(d - 5);
      g.position.set(curveX(d), 0, -d); g.rotation.y = -Math.atan2(dx, 10);
      g.children[0].position.x = s.side * q.n; g.children[1].position.x = s.side * q.f;
    }
  }
  B.done(); W.done(); F.done();
  for (const key in creekParts.deco) if (!want[key]) { scene.remove(creekParts.deco[key]); delete creekParts.deco[key]; }
}
/* one piece of shore. x is measured from the water's edge, outwards from the road being positive */
function creekShore(which, s, v) {
  return tprop('shore' + which + s + v, b => {
    b.seed = 101 + v * 977 + (which === 'far' ? 53 : 0);
    const rock = (x, y, z, r, col) => { b.use('rock').blob(s * x, y, z, r * b.rnd(.85, 1.35), r * b.rnd(.55, .9), r * b.rnd(.85, 1.3), col || ['#a99a8a', '#8f8478', '#bda58c', '#b9764c'][b.rnd(0, 4) | 0], .26, 0); };
    const reeds = (x, z, n) => { b.use('straw'); for (let i = 0; i < n; i++) { const px = s * (x + b.rnd(-.2, .2)), pz = z + b.rnd(-.35, .35), h = b.rnd(.45, .95), lean = b.rnd(-.18, .18); b.tri([px - .03, -.55, pz], [px + .03, -.55, pz], [px + lean, h - .4, pz + lean * .4], i % 3 ? '#7fa844' : '#c2b458'); if (i % 4 === 0) b.tube([px + lean, h - .45, pz + lean * .4], [px + lean * 1.1, h - .27, pz + lean * .45], .035, '#7a4a2a', .03, 5); } };
    if (which === 'near') {
      for (let i = 0; i < 4; i++) rock(b.rnd(-.25, .15), b.rnd(-.55, -.3), b.rnd(-5, 5), b.rnd(.14, .34));
      if (v % 2) reeds(.3, b.rnd(-3, 3), 11);
      if (v === 3) { rock(1.2, -.5, b.rnd(-3, 3), .5, '#8f8478'); b.use('plain'); }
    } else {
      for (let i = 0; i < 5; i++) rock(b.rnd(-.1, .9), b.rnd(-.45, .05), b.rnd(-5, 5), b.rnd(.2, .55));
      reeds(-.25, b.rnd(-3, 3), 9);
      const z = b.rnd(-3.5, 3.5);
      if (v === 0) { rock(2.1, .35, z, 1.15, '#b9764c'); rock(2.9, .2, z + 1.1, .7, '#a86844'); rock(2.3, 1.15, z - .1, .6, '#d18a58'); }
      if (v === 1) { b.use('bark').tube([s * 2, 0, z], [s * 2.05, 1.3, z], .16, '#8a6244', .1, 7); b.use('leaves').blob(s * 2.05, 1.85, z, .9, .7, .9, '#7aa83e', .24); b.blob(s * 2.5, 1.55, z + .4, .55, .45, .55, '#94c04e', .24, 0); }
      if (v === 2) { b.use('leaves'); for (let i = 0; i < 3; i++) b.blob(s * (1.6 + i * .5), .22, z + i * .6, .42, .34, .42, '#8fa04a', .3, 0); rock(2.6, .15, z - 1.6, .4); }
      if (v === 4) { limb(b, [s * 2.2, 0, z], [s * 2.2, 1.9, z], .17, '#5fa050'); limb(b, [s * 2.2, .8, z], [s * 2.6, .95, z], .1, '#5fa050'); limb(b, [s * 2.6, .9, z], [s * 2.62, 1.45, z], .1, '#6aae58'); rock(1.4, .08, z + 1.3, .3); }
      /* a rowing boat tied up under the far bank */
      if (v === 3) { boatModel(b, s * -.75, -.5, z, PI / 2 + s * .12, .85); b.use('bark').tube([s * .5, -.1, z + 1.4], [s * .5, .55, z + 1.4], .08, '#7a5230', .07, 6); b.use('plain').tube([s * .5, .45, z + 1.4], [s * -.55, -.2, z + 1.1], .015, '#d9c28a', .015, 3); }
      b.use('straw'); for (let i = 0; i < 4; i++) { const x = b.rnd(1, 2.3), zz = b.rnd(-5, 5); for (let j = 0; j < 7; j++) b.tri([s * x, 0, zz], [s * x + .04, 0, zz], [s * x + b.rnd(-.18, .18), b.rnd(.18, .38), zz + b.rnd(-.18, .18)], '#c7a35a'); }
    }
  });
}

/* ---------- the ground, with the river's strip left out ---------- */
function layGround(m, from, to, ease) {
  const rows = m.userData.rows, P = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array;
  const dist = G.dist || 0, tile = 12, phase = ((dist % tile) + tile) % tile, E = [];
  const cuts = []; for (const s of [...CREEK, ...CANYON]) for (const w of [s.a, s.b]) { const d = w - dist; if (d > from && d < to) cuts.push(d); }
  const n = rows - cuts.length;
  for (let i = 0; i <= n; i++) E.push(from + (to - from) * Math.pow(i / n, ease));
  E.push(...cuts); E.sort((a, b) => a - b);
  let o = 0, t = 0;
  for (let i = 0; i < rows; i++) {
    const d0 = E[i], d1 = E[i + 1], c0 = curveX(d0), c1 = curveX(d1), v0 = (phase + d0) / tile, v1 = (phase + d1) / tile, md = (d0 + d1) / 2, cs = canyonSide(md), side = cs || creekSide(md), x1 = cs ? CANYON_X1 : CREEK_X1;
    for (let j = 0; j + 1 < GROUND_X.length; j++) {
      const a = GROUND_X[j], b = GROUND_X[j + 1], hole = side && side * (a + b) / 2 > CREEK_X0 && side * (a + b) / 2 < x1, ua = (a + 6) / 12, ub = (b + 6) / 12;
      /* the strip beside the road stops short where the edge has closed in */
      const trim = (x, d) => side && side * x > 0 && Math.abs(x) <= CREEK_X0 && Math.abs(x) > 0 ? side * Math.min(Math.abs(x), edgeAt(d)) : x;
      const a0 = c0 + trim(a, d0), b0 = c0 + trim(b, d0), a1 = c1 + trim(a, d1), b1 = c1 + trim(b, d1);
      for (const [x, d, u, v] of [[a0, d0, ua, v0], [b0, d0, ub, v0], [b1, d1, ub, v1], [a0, d0, ua, v0], [b1, d1, ub, v1], [a1, d1, ua, v1]]) { P[o++] = hole ? c0 : x; P[o++] = hillY(d) - (HILL ? .04 : 0); P[o++] = -(hole ? d0 : d); U[t++] = u; U[t++] = v; }
    }
  }
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
}

/* scenery already standing where the water now is steps aside; the roadside gets its fence */
function creekScenery(s) {
  if (s.slot === 'pole' || creekSide(s.d, 6) !== s.side) return;
  if (s.slot === 'near') s.mesh.visible = false;      /* no fence or tufts along the water */
  else if (Math.abs(s.x) < 15 && !s.over) s.mesh.visible = false;
}

/* ---------- what the fishing folk left on the road ---------- */
function fish(b, x, y, z, a, len = .34, col = '#a9c4d6') {
  const c = Math.cos(a), n = Math.sin(a), P = (l, h, w = 0) => [x + c * l - n * w, y + h, z + n * l + c * w];
  b.use('plain');
  for (const s of [-1, 1]) { b.tri(P(len*.5, 0), P(len*.12, len*.17), P(len*.1, 0, s*len*.1), col); b.tri(P(len*.5, 0), P(len*.1, 0, s*len*.1), P(len*.12, -len*.14), '#e8eef2'); b.tri(P(len*.12, len*.17), P(-len*.34, 0), P(len*.1, 0, s*len*.1), '#7fa0b8'); b.tri(P(len*.1, 0, s*len*.1), P(-len*.34, 0), P(len*.12, -len*.14), '#d5dee6'); }
  b.tri(P(-len*.3, 0), P(-len*.52, len*.18), P(-len*.45, 0), '#6f90a8'); b.tri(P(-len*.3, 0), P(-len*.45, 0), P(-len*.52, -len*.18), '#6f90a8');
  b.box(...P(len*.36, len*.04), .022, .022, len*.14, '#1a1a1e', -a);
}
/* wet patch on the road */
function puddle(b, x, z, r) { b.use('plain'); const P = (k, m) => { const a = k / 11 * TAU, q = r * (.75 + .35 * hash(k % 11, x * 7 + z)) * m; return [x + Math.cos(a) * q, .03 + (1 - m) * .004, z + Math.sin(a) * q * .7]; }; for (let k = 0; k < 11; k++) { b.tri([x, .036, z], P(k, 1), P(k + 1, 1), '#8a7a6a'); b.tri([x + .05, .04, z], P(k, .55), P(k + 1, .55), k % 4 ? '#7f94a0' : '#b4cbd4'); } }
/* a net of cords over a surface given as f(u, v) */
function net(b, f, nu, nv, col = '#3f6a52') { b.use('plain'); for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) b.tube(f(i / nu, j / nv), f(i / nu, (j + 1) / nv), .012, col, .012, 3); for (let j = 1; j <= nv; j++) for (let i = 0; i < nu; i++) b.tube(f(i / nu, j / nv), f((i + 1) / nu, j / nv), .012, col, .012, 3); }
/* a rowing boat, keel along x before turning */
function boatModel(b, x, y, z, turn, s = 1) {
  const c = Math.cos(turn), n = Math.sin(turn), P = (l, h, w) => [x + (c * l - n * w) * s, y + h * s, z + (n * l + c * w) * s];
  const L = [-.82, -.6, -.2, .25, .62, .88], W = [.2, .34, .42, .4, .24, .02];
  b.use('plankh');
  for (let i = 0; i + 1 < L.length; i++) for (const q of [-1, 1]) {
    b.quad(P(L[i], .46, q*W[i]), P(L[i+1], .46, q*W[i+1]), P(L[i+1], .24, q*W[i+1]*.94), P(L[i], .24, q*W[i]*.94), '#a8744a');
    b.quad(P(L[i], .24, q*W[i]*.94), P(L[i+1], .24, q*W[i+1]*.94), P(L[i+1], .05, q*W[i+1]*.55), P(L[i], .05, q*W[i]*.55), '#8a5a36');
    b.quad(P(L[i], .05, q*W[i]*.55), P(L[i+1], .05, q*W[i+1]*.55), P(L[i+1], .04, 0), P(L[i], .04, 0), '#6f4628');
    b.tube(P(L[i], .47, q*W[i]), P(L[i+1], .47, q*W[i+1]), .035*s, '#5a3a24', .035*s, 5);
  }
  b.quad(P(L[0], .46, -W[0]), P(L[0], .46, W[0]), P(L[0], .05, W[0]*.55), P(L[0], .05, -W[0]*.55), '#8a5a36');
  for (const [l, w] of [[-.45, .36], [.2, .4]]) b.quad(P(l-.08, .34, -w), P(l+.08, .34, -w), P(l+.08, .34, w), P(l-.08, .34, w), '#c59866');
  b.use('plankv'); for (const q of [-1, 1]) { b.tube(P(-.6, .5, q*.1), P(.45, .52, q*.3), .022*s, '#d0a468', .022*s, 5); b.quad(P(.42, .52, q*.24), P(.7, .53, q*.32), P(.68, .53, q*.45), P(.42, .52, q*.34), '#d0a468'); }
  b.use('straw'); for (let k = 0; k < 12; k++) { const a = k/12*TAU, d = (k+1)/12*TAU; for (const r of [.14, .09]) b.tube(P(.05 + Math.cos(a)*r, .09 + (.14-r)*.4, Math.sin(a)*r), P(.05 + Math.cos(d)*r, .09 + (.14-r)*.4, Math.sin(d)*r), .022*s, '#d9c28a', .022*s, 4); }
}
const CREEK_OBST = {
  /* two barrels, one tipped over and leaking, with a net thrown across */
  netbarrel(b) {
    puddle(b, .1, .25, .7); barrel(b, .25, -.05, 0, .72);
    b.use('plankv').tube([-.62, .2, .12], [-.3, .21, .14], .17, '#9a6a3c', .22, 9); b.tube([-.3, .21, .14], [.0, .2, .16], .22, '#9a6a3c', .17, 9);
    b.use('plain'); for (const x of [-.53, -.09]) b.tube([x, .2, .128], [x+.05, .2, .13], .2, IRON, .2, 9); b.tube([-.63, .2, .12], [-.65, .2, .12], .13, '#3a2416', .13, 9);
    net(b, (u, v) => { const x = -.5 + u * 1.1, z = -.28 + v * .75; return [x, Math.max(.04, .66 - Math.abs(x - .25) * .85 - Math.max(0, z - .2) * 1.3), z + Math.sin(u * 9) * .02]; }, 7, 6);
    for (const [x, z] of [[.55, .42], [-.45, .4], [.62, .1]]) b.use('bark').blob(x, .07, z, .07, .07, .07, '#c98a4a', .1, 0);
    b.use('plain').tube([.42, .3, .2], [.5, .03, .32], .025, '#8fc4d8', .05, 5);
  },
  /* a river boulder, still wet, with water splashing off it */
  wetrock(b) {
    puddle(b, 0, 0, .72);
    /* a huddle of round, dark river boulders with mossy crowns */
    b.use('rock'); for (const [x, y, z, rx, ry, rz, col] of [[-.14, .24, -.04, .34, .34, .32, '#5f6a72'], [.3, .18, .08, .26, .25, .26, '#77828a'], [-.4, .11, .24, .17, .16, .17, '#8b949a'], [.12, .09, .34, .15, .13, .14, '#69737a'], [.48, .07, -.22, .12, .1, .12, '#959da2']]) { b.blob(x, y, z, rx, ry, rz, col, .1); }
    b.use('leaves'); b.blob(-.16, .52, -.07, .23, .08, .2, '#6f9a3f', .2); b.blob(.32, .39, .05, .15, .06, .15, '#80a848', .2, 0);
    b.use('plain'); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x = Math.cos(a) * .56, z = Math.sin(a) * .46, h = .08 + hash(k, 2) * .14; b.tri([x - .06, .035, z], [x + .06, .035, z], [x * 1.22, h, z * 1.22], k % 2 ? '#dff2f8' : '#a8d8ea'); }
  },
  /* a rack of fishing rods */
  rods(b) {
    b.use('bark'); for (const x of [-.6, .6]) { b.tube([x, 0, -.18], [x, .52, 0], .045, '#7a5230', .04, 5); b.tube([x, 0, .18], [x, .52, 0], .045, '#7a5230', .04, 5); }
    b.use('plankh').box(0, .46, 0, 1.36, .08, .08, '#a9743f'); b.box(0, .15, 0, 1.3, .06, .1, '#8a5a36');
    for (let k = 0; k < 4; k++) { const x = -.42 + k * .28; b.use('plankv').tube([x, .05, .1], [x + .03, 1.0, -.14], .022, '#c58c4c', .008, 5); b.use('plain').tube([x, .26, .05], [x + .1, .26, .05], .045, IRON, .045, 7); b.tube([x + .03, 1.0, -.14], [x + .05, .28, -.04], .004, '#e8eef2', .004, 3); b.blob(x + .05, .28, -.04, .035, .045, .035, k % 2 ? '#e23b2a' : '#f4efe0', 0, 0); }
    b.use('metal').tube([.42, .0, .28], [.42, .24, .28], .11, '#9aa0a8', .15, 9); fish(b, .42, .28, .28, .4, .26);
  },
  /* a low handcart heaped with the day's catch */
  fishcart(b) {
    b.use('plankh').box(0, .34, 0, 1.12, .09, .8, '#a9743f'); for (const z of [-.38, .38]) b.box(0, .47, z, 1.12, .2, .06, '#b5804c'); for (const x of [-.54, .54]) b.box(x, .47, 0, .06, .2, .8, '#9a6a3c');
    for (const s of [-1, 1]) { const x = s * .64; b.use('plankv'); for (let k = 0; k < 12; k++) { const a = k/12*TAU, c = (k+1)/12*TAU; b.tube([x, .28 + Math.sin(a)*.27, Math.cos(a)*.27], [x, .28 + Math.sin(c)*.27, Math.cos(c)*.27], .038, '#6a4228', .038, 4); if (k % 2 === 0) b.tube([x, .28, 0], [x, .28 + Math.sin(a)*.27, Math.cos(a)*.27], .018, '#c09258', .018, 4); } b.use('plain').tube([x - .05, .28, 0], [x + .05, .28, 0], .06, IRON, .06, 7); }
    b.use('plankv'); for (const x of [-.4, .4]) b.tube([x, .34, .4], [x, .2, .78], .028, '#8a5a36', .028, 5);
    b.use('plain').box(0, .48, 0, 1.0, .1, .68, '#cfe2ea');
    for (let i = 0; i < 17; i++) fish(b, -.36 + (i % 5) * .18 + hash(i, 1) * .06, .56 + (i % 3) * .035, -.24 + (i / 5 | 0) * .16, .5 + hash(i, 4) * 2.2, .34, i % 4 ? '#a9c4d6' : '#d99a7a');
  },
  /* a rowing boat dragged across two lanes */
  rowboat(b) { puddle(b, -.2, .15, 1.0); boatModel(b, 0, 0, 0, .14, 1.42); },
  /* a bleached driftwood branch */
  driftwood(b) {
    puddle(b, .1, 0, .6); b.use('bark');
    b.tube([-.68, .16, .12], [.66, .2, -.1], .13, '#b8a085', .08, 7);
    for (const [p, q, r] of [[[-.25, .18, .05], [-.5, .5, -.3], .06], [[.12, .2, -.02], [.3, .52, .28], .065], [[.4, .2, -.06], [.68, .38, -.38], .05], [[-.1, .18, .03], [-.05, .12, .5], .055], [[.3, .52, .28], [.5, .62, .3], .03]]) b.tube(p, q, r, '#a8917a', r * .35, 5);
  }
};
/* drawn larger than life so that they can be told apart at a glance */
const CREEK_SIZE = { rods: [1.2, 1.25, 1.3], rowboat: [1.08, 1.4, 1.35], driftwood: [1.15, 1.5, 1.45] };
const creekMesh = type => { const m = tprop('creek_' + type, CREEK_OBST[type]); m.scale.set(...(CREEK_SIZE[type] || [1.22, 1.45, 1.4])); return m; };
