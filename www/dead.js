'use strict';
/* Dead Man's Alley: open desert. There is no road: the runner goes along the edge of a great dune, with rolling dunes
   all round and, now and then, a pass between red cliffs. Nothing man made stands here, only bones and dead wood. */
const DEAD_STREET = 6;
/* where the dead land begins and ends, in distance run */
/* a run started inside the desert has passed no arch: note where it began, once, so that the lap count turning over does not move it */
const deadZone = () => G.deadLand || (G.streetIndex === DEAD_STREET ? (G.deadLand = { a: STREETS[DEAD_STREET][1] + (G.loops || 0) * LOOP, b: Infinity }) : null);
const deadNear = d => { const z = deadZone(), w = (G.dist || 0) + d; return !!z && w >= z.a && w < z.b; };
const soft = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
const noise = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

/* ---------- the shape of the land ---------- */
/* a cliff pass: 150 m in every 520, easing in and out over 45 m */
function cliffAmount(w) {
  const z = deadZone(); if (!z) return 0;
  const u = (((w - z.a + 90) % 520) + 520) % 520;
  return soft((u - 320) / 45) * (1 - soft((u - 470) / 45));
}
const cliffNear = d => deadNear(d) && cliffAmount((G.dist || 0) + d) > .85;
/* which side the steep face of the ridge falls away on: mostly the left, now and then the right */
const slipMix = w => soft(Math.sin(w / 240) * 3 + 2.2);   /* 1: falls to the left, 0: to the right */
const crestEdge = (w, side) => 2.45 + .22 * Math.sin(w / 6.3 + side) + .12 * Math.sin(w / 2.9 + side * 2);
const ridge = (p, sharp) => Math.pow(1 - Math.abs(Math.sin(p * PI)), sharp);
/* rolling dunes, far enough out not to touch the ridge */
function rolling(w, x) {
  const a = ridge((w + x * 1.7) / 47 + .55 * Math.sin(x / 19), 1.5), c = ridge((w * .55 - x) / 29 + .4 * Math.sin(w / 61), 1.8);
  return a * 7.2 + c * 3.6 + 1.6 * Math.sin(x / 11 + w / 37) - 1.4;
}
const COLS = 17;
/* one cross-section, from the middle of the crest outwards: how far out, and how high, for each of the columns */
function duneSection(w, side, steep, out) {
  const e = crestEdge(w, side), deep = 5.4 + 1.3 * Math.sin(w / 43 + side), easy = 2.1 + .7 * Math.sin(w / 31 + side * 2);
  const X = [0, 1.4, e, e + .8, e + 2.1, e + 3.8, e + 5.8, 10.4, 12.6, 15.5, 19, 23.5, 29, 37, 49, 68, 100];
  for (let j = 0; j < COLS; j++) {
    const ax = X[j], t = Math.max(0, ax - e);
    /* the slipface drops straight and hard; the windward side slides away gently */
    const fall = -(steep * Math.min(t * .86, deep) + (1 - steep) * easy * (1 - Math.exp(-Math.pow(t / 5.5, 1.25))));
    const far = soft((ax - 5.5) / 11);
    out[j][0] = ax; out[j][1] = fall * (1 - soft((ax - 16) / 20) * .6) + rolling(w, side * ax) * far * (1 + Math.max(0, ax - 30) / 45);
  }
}
/* a pass between cliffs: flat sand to the foot of the wall, then ledge on ledge of red rock */
function cliffSection(w, side, out) {
  const e = crestEdge(w, side), foot = 7.4 + 1.3 * Math.sin(w / 11 + side * 2) + .8 * Math.sin(w / 4.7 + side);
  const H = 10.5 + 2.8 * Math.sin(w / 37 + side * 2.3) + 1.6 * Math.sin(w / 9 + side);
  const X = [0, 1.4, e, 4.4, foot - 1.1, foot, foot + .5, foot + .9, foot + 2, foot + 2.4, foot + 2.9, foot + 3.9, foot + 4.3, foot + 5.6, foot + 12, foot + 30, 100];
  const Y = [0, 0, 0, -.06, .05, .7, H * .24, H * .42, H * .46, H * .68, H * .72, H * .75, H * .97, H, H + 1, H * .7, H * .45];
  for (let j = 0; j < COLS; j++) { out[j][0] = X[j]; out[j][1] = Y[j]; }
}
const SEC_A = Array.from({ length: COLS }, () => [0, 0]), SEC_B = Array.from({ length: COLS }, () => [0, 0]);
/* the cross-section actually there: dunes, cliffs or on the way from one to the other; flat at the two ends of the desert */
function section(w, side, out) {
  const z = deadZone(), fade = z ? soft(Math.min(w - z.a, z.b - w) / 30) : 0, c = cliffAmount(w);
  const steep = side < 0 ? slipMix(w) : 1 - slipMix(w);
  duneSection(w, side, steep, out);
  if (c > 0) { cliffSection(w, side, SEC_B); for (let j = 0; j < COLS; j++) { out[j][0] = lerp(out[j][0], SEC_B[j][0], c); out[j][1] = lerp(out[j][1], SEC_B[j][1], c); } }
  for (let j = 0; j < COLS; j++) out[j][1] *= fade;
  return c;
}
/* height of the land at distance d ahead, x units to one side of the ridge: for standing things on it */
function duneY(d, x) {
  const ax = Math.abs(x), S = SEC_A; section((G.dist || 0) + d, Math.sign(x) || 1, S);
  for (let j = 1; j < COLS; j++) if (ax <= S[j][0]) { const a = S[j - 1], b = S[j]; return lerp(a[1], b[1], (ax - a[0]) / ((b[0] - a[0]) || 1)); }
  return S[COLS - 1][1];
}

/* ---------- the land itself: one sheet of flat-shaded facets, laid again every frame ---------- */
const DUNE_ROWS = 88;
let DUNES = null;
const rgb = h => hex(h);
const DSAND = { dark: rgb('#9c4f36'), mid: rgb('#d27a45'), lit: rgb('#f4ae66'), top: rgb('#eca461') };
const STRATA = ['#b4553a', '#c4673f', '#a44a34', '#cf7a4c', '#bb5e3c', '#d8905c', '#9c4430'];
const ROCKS = STRATA.map(rgb);
const SUNDIR = (() => { const v = [.78, .56, .3], l = Math.hypot(...v); return v.map(q => q / l); })();
function duneInit() {
  const n = (DUNE_ROWS + 2) * (COLS - 1) * 2 * 6, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Mesh(geo, material('glow')); m.frustumCulled = false; m.userData.noHill = true; m.visible = false; scene.add(m);
  DUNES = { mesh: m, rows: new Map() };
}
/* a row stays where it is in the world, so the facets travel towards the runner with everything else */
function duneRow(w) {
  let row = DUNES.rows.get(w);
  if (row) return row;
  row = [];
  const id = Math.round(w * 4);
  for (const side of [-1, 1]) {
    const S = Array.from({ length: COLS }, () => [0, 0]), c = section(w, side, S), pts = [];
    for (let j = 0; j < COLS; j++) {
      const loose = j < 3 ? 0 : 1, big = j > 9 ? 2.2 : 1, wall = c > .3 && j > 4;
      const x = S[j][0] + loose * (noise(id, j * side + .3) - .5) * (wall ? .8 : .55) * big;
      const y = S[j][1] + loose * (noise(id + 3.7, j * side) - .5) * (wall ? .7 : .22 * big) * (S[j][1] ? 1 : .2);
      pts.push([side * x, y]);
    }
    row.push(pts);
  }
  row.cliff = cliffAmount(w);
  if (DUNES.rows.size > 400) DUNES.rows.clear();
  DUNES.rows.set(w, row);
  return row;
}
function updateDunes() {
  const z = deadZone(), dist = G.dist || 0, from = -14, to = 232, on = !!z && z.a - dist < to && z.b - dist > from;
  if (!on) { if (DUNES) DUNES.mesh.visible = false; return; }
  if (!DUNES) duneInit();
  /* rows: close together near the runner, wider apart in the distance, and one exactly at each end of the desert */
  const W = [];
  let w = Math.floor((dist + from) / 2) * 2;
  while (w < dist + to + 8 && W.length < DUNE_ROWS) { W.push(w); const d = w - dist, step = d < 60 ? 2.5 : d < 125 ? 5 : 10; w = (Math.floor(w / step + 1e-6) + 1) * step; }
  for (const e of [z.a, z.b]) if (e > W[0] && e < W[W.length - 1] && !W.includes(e)) { W.push(e); W.sort((a, b) => a - b); }
  const P = DUNES.mesh.geometry.attributes.position.array, C = DUNES.mesh.geometry.attributes.color.array;
  let o = 0;
  const tri = (a, b, c, crest, rock, key) => {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1, lit = (nx * SUNDIR[0] + ny * SUNDIR[1] - nz * SUNDIR[2]) / l;
    const k = clamp((lit - .1) / .75, 0, 1), A = k < .5 ? DSAND.dark : DSAND.mid, B = k < .5 ? DSAND.mid : DSAND.lit, t = k < .5 ? k * 2 : k * 2 - 1, grain = crest ? .95 + noise(key, o % 97) * .09 : .97 + noise(key, o % 97) * .06;
    for (let i = 0; i < 3; i++) {
      let v = crest ? DSAND.top[i] : A[i] + (B[i] - A[i]) * t;
      if (rock) v += (ROCKS[rock.band][i] * (.62 + .55 * k) - v) * rock.amount;
      C[o + i] = C[o + 3 + i] = C[o + 6 + i] = v * grain;
    }
    P[o] = a[0]; P[o + 1] = a[1]; P[o + 2] = a[2]; P[o + 3] = b[0]; P[o + 4] = b[1]; P[o + 5] = b[2]; P[o + 6] = c[0]; P[o + 7] = c[1]; P[o + 8] = c[2]; o += 9;
  };
  for (let r = 0; r + 1 < W.length; r++) {
    const w0 = W[r], w1 = W[r + 1]; if ((w0 + w1) / 2 < z.a || (w0 + w1) / 2 >= z.b) continue;
    const d0 = w0 - dist, d1 = w1 - dist, x0 = curveX(d0), x1 = curveX(d1), h0 = hillY(d0), h1 = hillY(d1), A = duneRow(w0), B = duneRow(w1), c = (A.cliff + B.cliff) / 2;
    for (let s = 0; s < 2; s++) for (let j = 0; j + 1 < COLS; j++) {
      const p = [x0 + A[s][j][0], h0 + A[s][j][1], -d0], q = [x0 + A[s][j + 1][0], h0 + A[s][j + 1][1], -d0], u = [x1 + B[s][j + 1][0], h1 + B[s][j + 1][1], -d1], v = [x1 + B[s][j][0], h1 + B[s][j][1], -d1];
      const rock = c > .02 && j >= 5 ? { band: (j + (s ? 3 : 0)) % 7, amount: soft(c * 1.3) } : null;
      const crest = j < 2, key = Math.round(w0) + j * 13 + s * 5;
      if ((j + Math.round(w0 / 2.5)) % 2) { tri(p, q, u, crest, rock, key); tri(p, u, v, crest, rock, key + 1); } else { tri(p, q, v, crest, rock, key); tri(q, u, v, crest, rock, key + 1); }
    }
  }
  P.fill(0, o);
  DUNES.mesh.visible = true; DUNES.mesh.geometry.attributes.position.needsUpdate = DUNES.mesh.geometry.attributes.color.needsUpdate = true;
}
/* the road and the flat sand beside it end where the desert starts, and begin again where it stops */
function hideRoadInDesert() {
  const z = deadZone(); if (!z) return;
  const dist = G.dist || 0, a = z.a - dist, b = z.b - dist;
  for (const [m, tile] of [[roadMesh, 24], [ground[0], 12], [ground[1], 12]]) {
    const P = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array;
    for (let k = 0; k < P.length / 3; k++) {
      const d = -P[k * 3 + 2];
      if (d > a && d < b) { const e = d - a < b - d && a > -40 ? a : b < 400 ? b : a, shift = curveX(e) - curveX(d); P[k * 3] += shift; P[k * 3 + 2] = -e; U[k * 2 + 1] += (e - d) / tile; }
    }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
  }
}
/* far off: mesas and a last line of dunes against the evening sky */
let SKYLINE = null;
function updateSkyline(show) {
  if (!SKYLINE) {
    if (!show) return;
    SKYLINE = prop('skyline', b => {
      const mesaAt = (x, w, h, col) => {
        const steps = [[0, 1.25], [.3, 1], [.34, .82], [.9, .74], [1, .5]];
        for (let i = 0; i + 1 < steps.length; i++) { const [y0, k0] = steps[i], [y1, k1] = steps[i + 1]; b.quad([x - w * k0, y0 * h, 0], [x + w * k0, y0 * h, 0], [x + w * k1, y1 * h, 0], [x - w * k1, y1 * h, 0], col); b.quad([x + w * k0 * .35, y0 * h, .1], [x + w * k0, y0 * h, .1], [x + w * k1, y1 * h, .1], [x + w * k1 * .3, y1 * h, .1], shadeHex(col, .86)); }
      };
      mesaAt(-92, 17, 27, '#a8524e'); mesaAt(-70, 9, 22, '#b05a50'); mesaAt(-52, 2.6, 19, '#b9655a'); mesaAt(-38, 4.5, 24, '#b9655a'); mesaAt(-31, 2, 13, '#c07060'); mesaAt(14, 3, 8, '#c8765e');
      mesaAt(66, 8, 21, '#a8524e'); mesaAt(56, 2, 14, '#b9655a'); mesaAt(98, 16, 18, '#a8524e');
      const line = (z, base, amp, col, seed) => { let prev = [-170, base]; for (let x = -160; x <= 170; x += 12) { const y = base + noise(x, seed) * amp; b.quad([prev[0], -14, z], [x, -14, z], [x, y, z], [prev[0], prev[1], z], col); prev = [x, y]; } };
      line(.6, 3, 6, '#d46f55', 3); line(1.2, -1, 5, '#da7c52', 9);
    }, 'sky');
    SKYLINE.userData.noHill = true; scene.add(SKYLINE);
  }
  SKYLINE.visible = show; if (show) { SKYLINE.position.set(curveX(90) * .6, -1, -228); SKYLINE.scale.x = Math.min(1, camera.aspect * 1.6); }
}
/* the evening light that lies over the desert: sky colours, a big low sun, and longer sight */
function duskSky(top, hor, light) {
  const want = G.mode !== 'menu' && deadNear(20) ? 1 : 0;
  G.dusk = G.mode === 'menu' ? 0 : (G.dusk || 0) + (want - (G.dusk || 0)) * Math.min(1, (G.dt || .016) * 1.6);
  const k = G.dusk < .01 ? 0 : G.dusk;
  if (k > .5 && G.phaseName) G.phaseName = 'Sunset';
  const mix = (v, to) => v.forEach((q, i) => v[i] = lerp(q, rgb(to)[i], k));
  mix(top, '#8a5584'); mix(hor, '#f0885f'); mix(light, '#ffc08a');
  scene.fog.near = lerp(50, 85, k); scene.fog.far = lerp(140, 245, k);
  updateSkyline(want > 0);
  return k;
}
function duskSun(k) {
  skyBodies.sun.scale.set(1 + k * .25, 1 + k * .25, 1 + k * .25);
  if (k < .5) return;
  skyBodies.moon.visible = false; skyBodies.sun.visible = true; stars.visible = false;
  skyBodies.sun.position.set(44 * Math.min(1, camera.aspect * 1.6), 27, -231);
}

/* ---------- bones ---------- */
const BONE_DARK = '#c9bb9a', HOLE = '#2a1c14', HORN = '#5b5148', HORN_TIP = '#2f2a26';
/* build something, then turn it and put it down: fn builds around the origin, facing +z */
function posed(b, x, y, z, ry, s, fn, roll = 0) {
  const from = b.p.length; fn();
  const c = Math.cos(ry), n = Math.sin(ry), cr = Math.cos(roll), sr = Math.sin(roll), P = b.p;
  for (let i = from; i < P.length; i += 3) { const px = P[i] * cr - P[i + 1] * sr, py = P[i] * sr + P[i + 1] * cr, pz = P[i + 2]; P[i] = x + (px * c + pz * n) * s; P[i + 1] = y + py * s; P[i + 2] = z + (pz * c - px * n) * s; }
}
/* a tapering run through several points */
function boneRun(b, pts, r0, r1, col, n = 6) { for (let i = 0; i + 1 < pts.length; i++) { const k = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1); b.tube(pts[i], pts[i + 1], lerp(r0, r1, k), col, lerp(r0, r1, k1), n); } }
/* the long face of a skull: cranium at the back, brow over dark sockets, snout running forward and down, teeth */
function face(b, o = {}) {
  const L = o.long || 1, teeth = o.teeth !== false;
  b.use('plain');
  b.blob(0, .5, -.12, .3, .25, .3, BONE, .1);
  const top = [[0, .72, .02], [0, .55, .38 * L], [0, .34, .7 * L], [0, .2, .96 * L]];
  boneRun(b, top, .19, .085, BONE, 7);
  for (const k of [-1, 1]) {
    /* cheek arch, brow ridge and socket */
    boneRun(b, [[k * .2, .42, -.16], [k * .33, .38, .08], [k * .24, .34, .3 * L], [k * .11, .26, .62 * L], [k * .06, .16, .95 * L]], .075, .045, BONE_DARK, 5);
    b.blob(k * .2, .55, .13, .11, .1, .1, HOLE, .1, 0);
    boneRun(b, [[k * .1, .68, .04], [k * .27, .66, .14], [k * .32, .52, .2], [k * .28, .42, .16]], .065, .045, BONE, 5);
    b.blob(k * .06, .26, .93 * L, .035, .045, .08, HOLE, .1, 0);
    if (teeth) for (let i = 0; i < 6; i++) { const t = .36 + i * .11; const y = .3 - i * .03; b.tube([k * (.2 - i * .027), y, t * L], [k * (.2 - i * .027), y - (i === 5 ? .17 : .09), t * L + .01], .026, '#f4ecd6', .005, 4); }
  }
}
const groundShade = (b, rx, rz) => { b.use('plain'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = (i + 1) / 12 * TAU; b.tri([0, .012, 0], [Math.cos(c) * rx, .012, Math.sin(c) * rz], [Math.cos(a) * rx, .012, Math.sin(a) * rz], '#a4663f'); } };
/* sand drifted against something half buried */
function drift(b, x, z, rx, rz, h) {
  b.use('plain'); const n = 11;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, P = (t, k, y) => [x + Math.cos(t) * rx * k, y, z + Math.sin(t) * rz * k]; b.quad(P(a, 1, -.03), P(c, 1, -.03), P(c, .45, h * .8), P(a, .45, h * .8), i % 2 ? '#e69a5c' : '#d98a50'); b.tri(P(a, .45, h * .8), P(c, .45, h * .8), [x, h, z], '#f0a868'); }
}
/* a great beast's skull lying in the sand */
const beastSkullModel = b => { face(b, { long: 1.15 }); };
/* a steer's skull with its horns reaching up and out, a tuft of hide still on the brow */
function steerSkullModel(b) {
  face(b, { teeth: false });
  for (const k of [-1, 1]) boneRun(b, [[k * .2, .68, -.08], [k * .52, .72, -.08], [k * .74, .9, -.02], [k * .8, 1.16, .06], [k * .74, 1.36, .1]], .095, .012, '#8d7654', 7);
  b.use('fur'); for (let i = 0; i < 7; i++) b.blob(-.18 + i * .06, .74 + (i % 2) * .05, -.06, .09, .07, .12, i % 2 ? '#9a6428' : '#7a4a1e', .45, 0);
}
/* a buffalo's skull: a heavy boss across the brow, horns sweeping out, down and curling up again */
function buffaloSkullModel(b) {
  face(b, { teeth: false, long: .92 });
  b.use('plain');
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) b.blob(k * (.1 + i * .11), .73 - i * .02, -.04, .11, .09, .13, i % 2 ? '#8a7d6a' : '#a2937c', .25, 0);
    boneRun(b, [[k * .36, .68, -.04], [k * .62, .56, -.02], [k * .82, .36, .04], [k * .98, .34, .1], [k * 1.08, .52, .14], [k * 1.02, .74, .16], [k * .86, .84, .16]], .13, .012, HORN, 7);
    boneRun(b, [[k * 1.02, .74, .16], [k * .86, .84, .16]], .05, .01, HORN_TIP, 5);
  }
}
/* vertebrae with their tall spines, ribs bowed out to the ground, the horned head raised at one end */
function skeletonModel(b, n, wide, tall) {
  b.use('plain');
  const spine = i => [0, tall * (.72 + .28 * Math.sin((i + .8) / (n + .6) * PI)), -i * .34];
  for (let i = 0; i < n; i++) {
    const [, y, z] = spine(i);
    if (i + 1 < n) b.tube(spine(i), spine(i + 1), .085, BONE_DARK, .08, 6);
    b.blob(0, y, z, .12, .11, .1, BONE, .14, 0);
    b.tube([0, y, z], [0, y + .3 * tall * (1 - Math.abs(i - n * .4) / n), z - .1], .05, BONE, .022, 5);
    const w = wide * (1 - Math.abs(i - n * .45) / n * .8);
    for (const k of [-1, 1]) boneRun(b, [[k * .06, y - .03, z], [k * w * .68, y - .06, z - .02], [k * w, y * .68, z + .02], [k * w * .96, y * .32, z + .08], [k * w * .74, -.08, z + .14]], .062, .022, BONE, 5);
  }
  boneRun(b, [spine(0), [0, tall * .66, .32], [0, tall * .6, .55]], .1, .09, BONE_DARK, 6);
  posed(b, 0, tall * .36, .62, 0, .82 * tall / 1.4, () => { face(b, { long: 1.2 }); for (const k of [-1, 1]) boneRun(b, [[k * .22, .68, -.1], [k * .5, .8, -.16], [k * .62, 1.15, -.18], [k * .52, 1.5, -.08]], .1, .012, BONE_DARK, 6); });
  boneRun(b, [spine(n - 1), [0, tall * .32, -n * .34 - .1], [.12, .06, -n * .34 - .55], [.35, .03, -n * .34 - 1]], .07, .02, BONE_DARK, 5);
}
/* a row of bare ribs standing out of the sand */
function ribRow(b, n, h) { b.use('plain'); for (let i = 0; i < n; i++) { const z = i * .55 - n * .27, k = h * (1 - Math.abs(i - n / 2) / n * .7); boneRun(b, [[0, -.2, z], [.22 * k, k * .45, z], [.28 * k, k * .8, z - .03], [.1 * k, k * 1.05, z - .1], [-.2 * k, k * 1.12, z - .18]], .07 * Math.sqrt(h), .012, BONE, 5); } }

/* ---------- dead wood and dry growth ---------- */
const WOOD_DEAD = ['#6a3f27', '#7d4c2e', '#57331f'];
/* a bough that forks and forks again into thin twigs */
function branch(b, a, dir, len, r, depth, droop) {
  const end = a.map((v, i) => v + dir[i] * len), mid = a.map((v, i) => v + dir[i] * len * .5 + b.rnd(-.09, .09) * len);
  const col = WOOD_DEAD[depth % 3];
  b.use('bark').tube(a, mid, r, col, r * .8, depth > 1 ? 6 : 4); b.tube(mid, end, r * .8, col, r * .58, depth > 1 ? 6 : 4);
  if (depth <= 0) return;
  for (let i = 0; i < 3; i++) {
    const from = i === 2 ? mid : end, d = [dir[0] + b.rnd(-.75, .75), dir[1] + b.rnd(-.55, .75) - droop, dir[2] + b.rnd(-.6, .6)], l = Math.hypot(...d) || 1;
    branch(b, from, d.map(v => v / l), len * b.rnd(.55, .74), r * .52, depth - 1, droop);
  }
}
function deadTreeModel(b, h) {
  const top = [.15, h * .52, 0];
  b.use('bark').tube([0, -.4, 0], [-.05, h * .25, 0], .24, WOOD_DEAD[1], .2, 8); b.tube([-.05, h * .25, 0], top, .2, WOOD_DEAD[1], .16, 8);
  for (const d of [[-.72, .68, .1], [.6, .78, -.15], [.05, .99, .1], [-.25, .55, -.75]]) branch(b, top, d, h * .27, .12, 3, 0);
  drift(b, 0, 0, .8, .8, .14);
}
const dryGrass = (b, x, z, s) => { b.use('straw'); for (let j = 0; j < 22; j++) { const a = b.rnd(0, TAU), q = b.rnd(.15, 1) * s, h = b.rnd(.35, .9) * s; b.tri([x - .03, 0, z], [x + .03, 0, z], [x + Math.cos(a) * q, h * (1.15 - q / s * .5), z + Math.sin(a) * q], ['#8a6a38', '#a8864a', '#6f5430'][j % 3]); } };
function tumble(b, x, z, r) { b.use('bark'); const P = () => { const u = b.rnd(-1, 1), a = b.rnd(0, TAU), q = Math.sqrt(1 - u * u) * r * b.rnd(.75, 1); return [x + Math.cos(a) * q, r + u * r * .9, z + Math.sin(a) * q]; }; for (let i = 0; i < 70; i++) { const a = P(), c = P(); b.tube(a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + .03, (a[2] + c[2]) / 2], .012, i % 2 ? '#7a5534' : '#9a7448', .008, 3); } }
function sandRocks(b, n, spread, s) { b.use('rock'); for (let i = 0; i < n; i++) { const q = b.rnd(.35, 1) * s; b.blob(b.rnd(-spread, spread), q * .35, b.rnd(-spread, spread), q, q * b.rnd(.55, .85), q * b.rnd(.7, 1.1), ['#a8705a', '#8f5a48', '#b88468'][i % 3], .45, 0); } }

/* ---------- red sandstone ---------- */
/* a crag built layer on layer, with ledges where a harder band juts out */
function crag(b, x, z, rx, rz, h, n = 10) {
  b.use('rock');
  const layers = Math.max(3, Math.round(h / 1.1)), shape = Array.from({ length: n }, () => b.rnd(.68, 1.18));
  const ring = (y, k, ox, oz) => shape.map((s, i) => { const a = i / n * TAU + .2, q = k * s * b.rnd(.9, 1.1); return [x + ox + Math.cos(a) * rx * q, y + b.rnd(-.12, .12), z + oz + Math.sin(a) * rz * q]; });
  let y = -.5, k = 1.12, ox = 0, oz = 0, low = ring(y, k, 0, 0);
  for (let l = 0; l < layers; l++) {
    const top = -.5 + (h + .5) * (l + 1) / layers, col = STRATA[b.rnd(0, STRATA.length) | 0];
    const next = ring(top, k * b.rnd(.9, 1), ox, oz);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.quad(low[i], low[j], next[j], next[i], shadeHex(col, i % 2 ? .86 : 1.04)); }
    ox += b.rnd(-.18, .18) * rx * .4; oz += b.rnd(-.18, .18) * rz * .3; k = (1.04 - .42 * (l + 1) / layers) * b.rnd(.86, 1.14); y = top;
    const up = l === layers - 1 ? shape.map(() => [x + ox, y + .5, z + oz]) : ring(top, k, ox, oz);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.quad(next[i], next[j], up[j], up[i], shadeHex(col, 1.14)); }
    low = up;
  }
}
function talus(b, x, z, s) { b.use('rock'); for (let i = 0; i < 3; i++) b.blob(x + b.rnd(-.5, .5) * s, .06 + i * .1 * s, z + b.rnd(-1, 1) * s, s * b.rnd(.7, 1.2), s * b.rnd(.14, .3), s * b.rnd(.9, 1.8), STRATA[b.rnd(0, 6) | 0], .3, 0); }
const farCrag = v => tprop('farcrag' + v, b => { b.seed = 1601 + v * 77; crag(b, 0, 0, 3.2, 4, 7 + v * 2.5); crag(b, v ? 2 : -2, 3.5, 1.8, 2.2, 4 + v); });

/* ---------- what stands about in the sand ---------- */
const RELICS = {
  giant: () => tprop('d_giant', b => { b.seed = 3001; posed(b, 0, -.25, 2.6, 0, 2.1, () => skeletonModel(b, 11, 1, 1.35)); drift(b, 0, -1, 2.2, 4, .5); }),
  ribs: () => tprop('d_ribs', b => { b.seed = 3011; ribRow(b, 8, 2.1); posed(b, 1.6, 0, .2, PI, 1, () => ribRow(b, 7, 1.7)); posed(b, -1.2, 0, 2.6, .6, 1.3, () => beastSkullModel(b), .2); drift(b, .6, 0, 1.6, 2.6, .25); }),
  steer: () => tprop('d_steer', b => { b.seed = 3021; posed(b, 0, -.16, 0, 0, 1.25, () => steerSkullModel(b), .12); drift(b, .1, -.3, .8, .6, .16); sandRocks(b, 4, 1.4, .16); }),
  buffalo: () => tprop('d_buffalo', b => { b.seed = 3031; posed(b, 0, -.14, 0, .3, 1.35, () => buffaloSkullModel(b), -.1); bones(b, -1.4, .4, 5); posed(b, 1.9, -.1, -.6, -1, .8, () => buffaloSkullModel(b), .3); drift(b, -.2, -.4, .9, .7, .18); }),
  beast: () => tprop('d_beast', b => { b.seed = 3041; posed(b, 0, -.14, 0, .5, 1.5, () => beastSkullModel(b), .18); drift(b, -.2, -.2, .9, .8, .2); bones(b, 1.3, .8, 6); }),
  bones: () => tprop('d_bones', b => { b.seed = 3051; bones(b, 0, 0, 10); posed(b, -.6, -.06, -.7, 1.9, .7, () => ribRow(b, 5, .8)); posed(b, .8, -.1, .5, -.6, .6, () => steerSkullModel(b), .3); }),
  tree: () => tprop('d_tree', b => { b.seed = 3061; deadTreeModel(b, 4.6); }),
  snag: () => tprop('d_snag', b => { b.seed = 3071; deadTreeModel(b, 2.6); posed(b, 1.2, .08, .8, .7, 1, () => { branch(b, [0, 0, 0], [.9, .25, .1], .8, .11, 2, 0); }); }),
  fallen: () => tprop('d_fallen', b => { b.seed = 3081; for (const d of [[.9, .35, .1], [-.6, .6, .4], [-.3, .5, -.8]]) branch(b, [0, .1, 0], d, .75, .14, 2, .05); drift(b, 0, 0, .7, .7, .12); })
};
const GROWTH = [
  b => { b.seed = 3101; dryGrass(b, 0, 0, .85); dryGrass(b, .6, .7, .5); },
  b => { b.seed = 3111; sandRocks(b, 6, 1, .42); },
  b => { b.seed = 3121; tumble(b, 0, 0, .55); },
  b => { b.seed = 3131; dryGrass(b, -.2, .4, .55); sandRocks(b, 3, .8, .2); }
];
const growth = v => tprop('d_growth' + v, GROWTH[v]);
const cactusFar = () => { const m = packMesh('o_cactus', PROPS.o_cactus); const s = rand(1.6, 2.4); m.scale.set(s, s, s); return m; };

/* ---------- what stands where ---------- */
function deadItem(side, slot, d) {
  const w = (G.dist || 0) + d, c = cliffAmount(w), cliff = c > .5, empty = () => ({ m: new THREE.Group(), x: 8 }), turn = () => rand(0, TAU), r = Math.random();
  const pickRelic = (names, x, ry) => ({ m: RELICS[pick(names)](), x, turn: ry === undefined ? turn() : ry });
  if (slot === 'near') return r < .42 ? { m: growth(r < .25 ? 0 : 3), x: rand(3.05, 3.5), turn: turn() } : empty();
  if (slot === 'wood') {
    if (r < .3) return { m: growth(Math.random() * 4 | 0), x: rand(4, 10), turn: turn() };
    if (r < .42) return pickRelic(['bones', 'fallen', 'bones'], rand(4.2, cliff ? 6 : 9));
    return empty();
  }
  if (slot === 'mid') {
    if (r < .17) return pickRelic(['steer', 'buffalo', 'beast'], rand(4, 5.6), -side * rand(.2, .9));
    if (cliff) return r < .3 ? pickRelic(['snag', 'ribs'], rand(5.4, 6.4), rand(-.4, .4)) : empty();
    if (r < .25) return pickRelic(['tree', 'snag'], rand(6, 11));
    if (r < .34) return pickRelic(['giant', 'ribs'], rand(9.5, 13), -side * rand(.2, .7));
    return empty();
  }
  if (slot === 'far') {
    if (cliff) return r < .5 ? { m: farCrag(Math.random() * 2 | 0), x: rand(24, 34), turn: turn() } : empty();
    if (r < .4) return { m: cactusFar(), x: rand(14, 34) };
    if (r < .52) return pickRelic(['tree', 'snag'], rand(15, 30));
    if (r < .6) return pickRelic(['giant', 'ribs'], rand(16, 26));
    return empty();
  }
  return empty();
}
/* footprints and wind ripples along the crest: drawn in the sand's own colours, unlit, so that they stay faint */
const sandPiece = v => prop('litter_s' + v, b => {
  let seed = 1901 + v * 29; const rnd = (a, c) => { seed = (seed * 16807) % 2147483647; return a + (c - a) * seed / 2147483647; };
  const oval = (x, z, rx, rz, y, col) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = (i + 1) / 8 * TAU; b.tri([x, y, z], [x + Math.cos(c) * rx, y, z + Math.sin(c) * rz], [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz], col); } };
  const side = v === 1 ? -1.55 : v === 2 ? 1.55 : 0;
  for (let i = 0; i < 13; i++) { const z = -5 + i * .77 + rnd(-.05, .05), x = side + (i % 2 ? .17 : -.17) + Math.sin(z * .5) * .14; oval(x, z - .025, .08, .15, .003, '#f4b06a'); oval(x, z + .01, .07, .13, .005, '#d68a51'); oval(x, z + .05, .045, .06, .007, '#c57b47'); }
  for (let i = 0; i < 12; i++) { const x = rnd(-2.2, 2.2), z = rnd(-5, 5), l = rnd(.3, .8), t = rnd(.025, .05), k = rnd(-.25, .25); b.quad([x - l, .002, z - k], [x, .002, z - t], [x + l, .002, z + k], [x, .002, z + t], i % 2 ? '#e29a5b' : '#f1ac68'); }
  for (let i = 0; i < 7; i++) { const q = rnd(.02, .055); b.ball(rnd(-2.2, 2.2), q * .3, rnd(-5, 5), q, q * .6, q, '#a8705a', 5, 3); }
}, 'glow');

/* ---------- obstacles ---------- */
const obstacleModel = (key, seed, model, s, ry = 0, roll = 0) => () => tprop(key, b => { b.seed = seed; groundShade(b, .72, .6); posed(b, 0, -.05, -.25, ry, s, () => model(b), roll); drift(b, 0, -.4, .55, .4, .1); });
const bigSkull = obstacleModel('o_bigskull', 2011, beastSkullModel, 1.2, .55);
const hornSkull = obstacleModel('o_hornskull', 2013, steerSkullModel, .94);
const buffSkull = obstacleModel('o_buffskull', 2015, buffaloSkullModel, .69);
/* the whole frame of a great beast across the lane: too big to jump, go round it */
const skeleton = () => tprop('skeleton', b => { b.seed = 2017; groundShade(b, .8, 1.5); posed(b, 0, 0, .55, 0, 1, () => skeletonModel(b, 7, .7, 1.4)); drift(b, 0, -.9, .6, 1.1, .12); });
/* a dead tree rooted beside the ridge, leaning right over it: `n` lanes covered, counted in from `side`; slide under.
   The group stands on the outer lane it covers. */
function leanTree(side, n) {
  return tprop('lean' + (side > 0 ? 1 : 0) + n, b => {
    b.seed = 2201 + n * 17 + (side > 0 ? 5 : 0);
    const X = x => side * x, foot = 1.75, reach = -(n - 1) * LANE - .65, root = [X(foot), -.45, 0], knee = [X(foot - .18), 1.15, 0], elbow = [X(foot - .75), 1.72, 0], tip = [X(reach), 1.62 + (n - 1) * .04, .05];
    b.use('bark'); b.tube(root, knee, .3, WOOD_DEAD[1], .23, 9); b.tube(knee, elbow, .23, WOOD_DEAD[1], .2, 8);
    const mid = [(elbow[0] + tip[0]) / 2, 1.86, -.06]; b.tube(elbow, mid, .2, WOOD_DEAD[0], .14, 8); b.tube(mid, tip, .14, WOOD_DEAD[0], .07, 7);
    for (const k of [-1, 1]) b.tube([X(foot), .25, 0], [X(foot + .35), -.2, k * .55], .14, WOOD_DEAD[2], .05, 6);
    /* crooked limbs reaching up and out, and long twigs hanging down over the lanes */
    branch(b, knee, [X(.25), .95, -.15], .95, .12, 2, 0); branch(b, elbow, [X(-.15), .97, -.25], .85, .1, 2, 0); branch(b, mid, [X(-.5), .8, .2], .8, .085, 2, 0); branch(b, tip, [X(-.9), .25, .1], .45, .06, 2, .1);
    for (let x = foot - 1.1; x > reach; x -= .34) { const y = 1.7, z = b.rnd(-.18, .18), e = [X(x + b.rnd(-.15, .15)), b.rnd(1.17, 1.4), z + b.rnd(-.15, .15)]; b.use('bark').tube([X(x), y, z * .3], e, .032, WOOD_DEAD[2], .008, 4); b.tube(e, [e[0] + b.rnd(-.18, .18), e[1] - b.rnd(.05, .16), e[2]], .01, WOOD_DEAD[2], .003, 3); }
    drift(b, X(foot), 0, .6, .7, .16);
  });
}
/* the whole tree, with the lanes it shuts */
function dropTree(d, side = pick([-1, 1]), n = Math.random() < .5 ? 1 : 2) {
  const lanes = [side, 0, -side].slice(0, n);
  add('obstacle', 'deadtree', side, d, leanTree(side, n), { h: 0, duck: true, lanes, side });
  return lanes;
}
/* a motorcycle that did not make it, rusted through and half swallowed by the sand */
let RUSTGEO = null;
function rustGeo() {
  if (!RUSTGEO) {
    const base = packGeo('m_body', PROPS.m_body), c = Float32Array.from(base.attributes.color.array);
    for (let i = 0; i < c.length; i += 3) { const l = (c[i] + c[i + 1] + c[i + 2]) / 3, patch = (i / 9 | 0) % 7 < 3 ? 1 : .7; c[i] = (.2 + l * .75) * patch; c[i + 1] = (.1 + l * .48) * patch; c[i + 2] = (.06 + l * .34) * patch; }
    RUSTGEO = new THREE.BufferGeometry();
    RUSTGEO.setAttribute('position', base.attributes.position); RUSTGEO.setAttribute('color', new THREE.BufferAttribute(c, 3)); RUSTGEO.computeVertexNormals();
  }
  return RUSTGEO;
}
function wreckBike() {
  const bike = new THREE.Group(), turn = pick([-1, 1]);
  bike.add(new THREE.Mesh(rustGeo(), material('lit')));
  bike.add(at(packMesh('m_wheelf', PROPS.m_wheelf), 0, .32, .815));
  bike.rotation.order = 'YXZ'; bike.rotation.y = turn * 1.05; bike.rotation.z = turn * .42; bike.rotation.x = .12; bike.position.y = -.2; bike.scale.set(.82, .82, .82);
  /* the back wheel has come off and lies beside it */
  const loose = group(packMesh('m_wheelr', PROPS.m_wheelr)); loose.position.set(-turn * .48, .09, .42); loose.rotation.z = PI / 2 - .2;
  return group(bike, loose, tprop('bikesand', b => { b.seed = 2027; drift(b, 0, 0, .78, .6, .2); drift(b, .35, -.2, .45, .4, .26); }));
}
/* a rattler coiled in the lane with its head up */
const coil = () => tprop('coil', b => {
  b.use('plain'); const c = ['#a8803c', '#6f4f26'];
  const P = t => { const a = t * TAU * 2.4, r = .46 - t * .26; return [Math.cos(a) * r, .09 + t * .24, Math.sin(a) * r]; };
  for (let i = 0; i < 30; i++) b.tube(P(i / 30), P((i + 1) / 30), .09 - (i < 4 ? (4 - i) * .016 : 0), c[(i >> 1) % 2], .09, 7);
  const e = P(1); b.tube(e, [.02, .62, .06], .08, c[0], .065, 7); b.tube([.02, .62, .06], [0, .7, .24], .065, c[1], .09, 7); b.tube([0, .7, .24], [0, .68, .42], .095, c[0], .035, 7);
  for (const k of [-1, 1]) { b.blob(k * .06, .74, .3, .026, .026, .026, '#f4d03a', 0, 0); b.tube([k * .02, .66, .41], [k * .035, .6, .46], .012, '#f2ead8', .002, 3); }
  b.tube([0, .65, .42], [0, .62, .56], .008, '#c8362c', .006, 3); b.tube([.46, .09, 0], [.6, .3, -.1], .035, '#d9b46a', .02, 5);
  for (let i = 0; i < 3; i++) b.blob(.5 + i * .045, .15 + i * .065, -.03 - i * .03, .045, .032, .045, '#e8cf8a', 0, 0);
});
Object.assign(EXTRA_OBST, { bigskull: bigSkull, hornskull: hornSkull, buffskull: buffSkull, skeleton, wreckbike: wreckBike, coil, deadtree: lane => leanTree(lane < 0 ? -1 : 1, 1) });
Object.assign(OBST, { bigskull: { h: .6 }, hornskull: { h: .6 }, buffskull: { h: .6 }, skeleton: { h: 99, long: 1.1 }, wreckbike: { h: .55 }, coil: { h: .6 }, deadtree: { h: 0, duck: true } });

/* ---------- the cliffs coming down ---------- */
/* mesh.userData.fall drives it: a boulder leaping off the wall into one lane, or a rock column toppling across two */
function rockfallMesh(kind, side, lane) {
  const g = new THREE.Group(), piece = new THREE.Group();
  if (kind === 'column') {
    piece.add(tprop('column', b => { b.seed = 2101; crag(b, 0, 0, .46, .5, 4, 8); b.use('rock'); b.blob(0, .1, 0, .55, .3, .6, STRATA[2], .35, 0); }));
  } else piece.add(tprop('boulderred', b => { b.seed = 2111; b.use('rock'); b.blob(0, .6, 0, .7, .75, .65, STRATA[0], .4); b.blob(.3, .3, .3, .4, .35, .4, STRATA[3], .4, 0); b.blob(-.35, .25, -.2, .35, .3, .35, STRATA[6], .4, 0); }));
  g.add(piece, tprop('fallrubble', b => { b.seed = 2121; for (let i = 0; i < 9; i++) sharpRock(b, b.rnd(-.7, .7), b.rnd(-.6, .6), b.rnd(.07, .17)); }));
  g.userData.fall = { kind, side, piece, t: 0, from: side * 7.5 - lane * LANE };
  g.children[1].visible = false;
  poseRock(g);
  return g;
}
function poseRock(g) {
  const u = g.userData.fall, p = u.piece, t = u.t, q = t * t;
  if (u.kind === 'column') {
    /* stands at the foot of the wall, leans, and goes over towards the middle of the road */
    p.position.set(u.side * (2.95 - LANE), .42 * q, 0); p.rotation.z = u.side * PI / 2 * q;
  } else {
    p.position.set(u.from * (1 - t), 6.5 * (1 - q) + Math.abs(Math.sin(t * PI)) * .5, 0); p.rotation.z = u.side * (1 - t) * 7;
  }
}
function updateRockfall(o, dt) {
  const u = o.mesh.userData.fall; if (u.t >= 1 || o.d > clamp(G.speed * 1.9, 30, 50)) return;
  if (!u.t) Sound.play('smash');
  u.t = Math.min(1, u.t + dt / (u.kind === 'column' ? .8 : .7)); poseRock(o.mesh);
  if (Math.random() < .5) effect(puff('#d9a06a'), curveX(o.d) + u.side * rand(2.8, 4.5), rand(.2, 3), -o.d, rand(-.5, .5), rand(-.5, .5), 0, .6, 2);
  if (u.t === 1) {
    Sound.play('thud'); o.mesh.children[1].visible = true;
    const x = curveX(o.d) + o.lane * LANE;
    for (let i = 0; i < 12; i++) effect(puff('#dba56e'), x + rand(-1.2, 1.2), rand(.1, .6), -o.d + rand(-.6, .6), rand(-2, 2), rand(.4, 1.8), rand(-.5, .5), .9, 2.5);
  }
}
function rockfall(d) {
  const side = pick([-1, 1]), column = Math.random() < .5, lane = column ? side : pick([-1, 0, 1]);
  add('obstacle', 'rockfall', lane, d, rockfallMesh(column ? 'column' : 'boulder', side, lane), column ? { h: .75, lanes: [side, 0] } : { h: 99 });
  if (Math.random() < .6) coinRow(column ? -side : pick([-1, 0, 1].filter(l => l !== lane)), d - 3.6, 5);
}

/* ---------- what comes along the ridge ---------- */
const DEAD_SKULLS = ['bigskull', 'hornskull', 'buffskull'], DEAD_TYPES = [...DEAD_SKULLS, ...DEAD_SKULLS, 'skeleton', 'skeleton', 'wreckbike', 'coil'], DEAD_JUMPS = [...DEAD_SKULLS, 'wreckbike', 'coil'];
function deadRow(d) {
  const lanes = [-1, 0, 1].sort(() => Math.random() - .5);
  if (cliffNear(d) && Math.random() < .28) return void rockfall(d);
  const r = Math.random();
  if (r < .11) { swoop(d, lanes.slice(0, 1)); if (Math.random() < .5) coinRow(lanes[2], d - 3.6, 5); return; }
  if (r < .21) {   /* a rattler crossing */
    const dir = pick([-1, 1]), m = group(ANIMAL.snake()); m.children[0].rotation.y = dir * PI / 2; m.children[0].scale.set(1.45, 1.45, 1.45);
    add('obstacle', 'snake', -dir * 3, d, m, { h: CRITTERS.snake.h, crossing: { dir, target: pick([-1, 0, 1]), small: true } }); return;
  }
  if (r < .45) {   /* a dead tree leaning over one or two lanes, with perhaps a skull in a lane it leaves */
    const shut = dropTree(d), free = lanes.filter(l => !shut.includes(l));
    if (Math.random() < .35) { const t = pick(DEAD_SKULLS), l = free.pop(); add('obstacle', t, l, d, obstacleMesh(t, l), { h: OBST[t].h }); }
    if (Math.random() < .55) coinRow(free.length ? free[0] : shut[0], d - 3.6, 5);
    return;
  }
  if (G.score > 1200 && r < .55) {   /* every lane shut: all to jump, or one great tree over the lot */
    if (Math.random() < .5) dropTree(d, pick([-1, 1]), 3);
    else for (const l of [-1, 0, 1]) { const t = pick(DEAD_JUMPS); add('obstacle', t, l, d, obstacleMesh(t, l), { h: OBST[t].h }); }
    return;
  }
  const n = Math.random() < .45 ? 2 : 1;
  for (let i = 0; i < n; i++) { const t = pick(DEAD_TYPES); add('obstacle', t, lanes[i], d, obstacleMesh(t, lanes[i]), { h: OBST[t].h, long: OBST[t].long }); }
  if (Math.random() < .55) coinRow(lanes[n], d - 3.6, 5);
}
