'use strict';
/* All scenery, obstacles, pickups, animals and set pieces. Everything is low-poly and built in code.
   Convention: a prop faces +Z (towards the runner), origin on the ground. */
const LANE = 1.55, ROAD = 2.7, RAILX = 5.3;   /* lane width, road half-width and fences as in Frontier Dash */

/* ---------- signs: canvas textures, cached by text ---------- */
const SIGNS = {};
/* one flat panel for each size, shared by every sign */
const SIGNGEO = {};
function signGeo(w, h) {
  const key = w + 'x' + h;
  if (!SIGNGEO[key]) {
    const geo = new THREE.BufferGeometry(), x = w / 2, y = h / 2;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-x,-y,0, x,-y,0, x,y,0, -x,-y,0, x,y,0, -x,y,0]), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0,0, 1,0, 1,1, 0,0, 1,1, 0,1]), 2));
    geo.computeVertexNormals();
    SIGNGEO[key] = geo;
  }
  return SIGNGEO[key];
}
function sign(text, w, h, bg = '#e9d3a2', fg = '#4a2410', draw) {
  const key = text + bg + w;
  if (!SIGNS[key]) {
    const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(32, Math.round(256 * h / w));
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(4, 4, c.width - 8, c.height - 8);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (draw) draw(g, c.width, c.height);
    else { let s = Math.min(c.height * .62, 64); do { g.font = s + 'px "Lilita One", Impact, sans-serif'; s -= 2; } while (g.measureText(text).width > c.width - 24 && s > 10); g.fillText(text, c.width / 2, c.height / 2 + 2); }
    SIGNS[key] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
  }
  return new THREE.Mesh(signGeo(w, h), SIGNS[key]);
}
const group = (...kids) => { const g = new THREE.Group(); for (const k of kids) g.add(k); return g; };
const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; return m; };

/* ---------- obstacles ---------- */
/* the covered cart from Frontier Dash */
function cart(b) {
  b.box(0,.85,0,1.3,.55,2.1,'#8f5a34');
  for (let i = 0; i < 8; i++) { const a = i/8*PI, c = (i+1)/8*PI, P = (t,z) => [Math.cos(t)*.65, 1.12+Math.sin(t)*.95, z];
    b.quad(P(a,-.95),P(c,-.95),P(c,.95),P(a,.95), i%2 ? '#ece2cb' : '#f5ecd8'); for (const z of [-.95,.95]) b.tri(P(a,z),P(c,z),[0,1.12,z],'#d8ccae'); }
  for (const x of [-.72,.72]) for (const z of [-.7,.7]) { b.tube([x-.05,.45,z],[x+.05,.45,z],.45,'#4a2d1a',.45,14); b.tube([x-.08,.45,z],[x+.08,.45,z],.1,'#c08e60'); }
}
const wheel = (b, x, y, z, r, col = '#4a2d1a') => { b.tube([x-.06,y,z], [x+.06,y,z], r, col, r, 10); b.tube([x-.09,y,z], [x+.09,y,z], r*.22, '#c08e60', r*.22, 6); };
const OBST = {
  cactus: { h: .8 }, barrel: { h: .45 }, fence: { h: .45 }, beam: { h: 0, duck: true }, rock: { h: 99 }, tree: { h: .45 }, pole: { h: .45 },
  netbarrel: { h: .45 }, wetrock: { h: .4 }, rods: { h: .45 }, fishcart: { h: .5 }, rowboat: { h: .5 }, driftwood: { h: .4 },
  wagon: { h: 99, long: 1.1 }, hoodcart: { h: 99, long: 1.1 }, signlow: { h: .5 }, signhigh: { h: 0, duck: true }, keg: { h: .45 }, firewood: { h: .45 }, tnt: { h: .45 }, gap: { h: .15 }, board: { h: 0 }
};
/* width trims so that every obstacle sits inside one lane */
const TRIM = { wagon: .84, gap: .74, fence: .95 };

/* ---------- detailed models made offline (props.json) ---------- */
let PROPS = null;
const PGEO = {};
function packGeo(key, src) {
  if (PGEO[key]) return PGEO[key];
  const p = new Int16Array(bytes(src.p).buffer), ix = new (src.w ? Uint32Array : Uint16Array)(bytes(src.i).buffer), c = bytes(src.c), n = ix.length;
  const pos = new Float32Array(n*3), col = new Float32Array(n*3);
  for (let i = 0; i < n; i++) { const q = ix[i]*3, t = (i/3|0)*3; for (let k = 0; k < 3; k++) { pos[i*3+k] = p[q+k] / (src.s || 4000); col[i*3+k] = c[t+k] / 255; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  return PGEO[key] = g;
}
const packMesh = (key, src) => new THREE.Mesh(packGeo(key, src), material('lit'));
/* barricades and hanging boards: a gantry over the whole road, with the board hanging in one lane.
   The group sits on that lane; the game shifts the gantry back to the middle of the road. */
const GANTRY = { bar: 4.4, board: { beam: 1.45, board: 2.32 } };
function gantryMesh(type) {
  const g = new THREE.Group(), own = k => packMesh('o_' + k, PROPS['o_' + k]);
  const frame = own('gantry'), ropes = own('rope'), hang = new THREE.Group();
  hang.add(own('panel'));
  hang.add(at(adSign(1.42, .68), 0, 0, .075));
  ropes.scale.x = .92; ropes.position.y = GANTRY.bar; g.add(frame, ropes, hang);
  g.userData.frame = frame;
  g.userData.lift = l => { const y = GANTRY.board[type] + l; hang.position.y = y; ropes.scale.y = GANTRY.bar - y - .34; };
  g.userData.lift(0);
  return g;
}
const obstacleMesh = (type, lane) => { if (EXTRA_OBST[type]) return EXTRA_OBST[type](lane); if (CREEK_OBST[type]) return creekMesh(type); if (type === 'beam' || type === 'board') return gantryMesh(type); const m = packMesh('o_' + type, PROPS['o_' + type]); m.scale.x = TRIM[type] || 1; return m; };

/* ---------- pickups ---------- */
const PICK = {
  coin:    b => { b.tube([0,0,-.045],[0,0,.045],.3,'#ffc629',.3,12); b.tube([0,0,-.06],[0,0,.06],.16,'#ffe680',.16,8); },
  /* brilliant cut: flat table, sloping crown, wide girdle and a pointed base */
  diamond: b => {
    const n = 8, P = (i, r, y) => { const a = i / n * TAU; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, T = .23, G0 = .42, top = .22, low = .03, tip = [0, -.4, 0];
    for (let i = 0; i < n; i++) {
      const t0 = P(i, T, top), t1 = P(i + 1, T, top), tm = P(i + .5, T, top), g0 = P(i, G0, low), g1 = P(i + 1, G0, low), gm = P(i + .5, G0, low);
      b.tri([0, top, 0], t1, t0, i % 2 ? '#e8fdff' : '#c4f6ff');                                  /* table */
      b.tri(t0, g0, gm, '#35cfee'); b.tri(t0, gm, t1, i % 2 ? '#a9f1ff' : '#d9fbff'); b.tri(t1, gm, g1, '#1fb4e0');   /* crown */
      b.tri(g0, tip, gm, i % 2 ? '#1596cf' : '#5fe0f7'); b.tri(gm, tip, g1, i % 2 ? '#8aeafc' : '#0f7fbd');           /* pavilion */
      for (const [a, c] of [[t0, t1], [g0, gm], [gm, g1], [t0, g0], [g0, tip]]) b.tube(a, c, .007, '#f4feff', .007, 3);
    }
  },
  egg:     b => { for (const [x,y] of [[-.17,0],[.17,0],[0,.19]]) b.ball(x,y,0,.14,.19,.14,'#fff1d6',7,5); b.box(0,-.2,0,.62,.08,.3,'#a9784f'); },
  rocket:  b => { b.tube([0,-.35,0],[0,.25,0],.2,'#e8402c',.2,9); b.tube([0,.25,0],[0,.6,0],.2,'#f7f0e0',.01,9); b.tube([0,-.45,0],[0,-.35,0],.12,'#4a4f57',.16,9); for (let i = 0; i < 3; i++) { const a = i/3*TAU, x = Math.cos(a), z = Math.sin(a); b.tri([x*.18,-.05,z*.18],[x*.42,-.45,z*.42],[x*.18,-.35,z*.18],'#f7f0e0'); } b.ball(0,.05,.2,.08,.08,.03,'#46ddf5',6,4); }
};
const pickupMesh = type => {
  const m = PICK[type] ? prop('p_' + type, PICK[type], type === 'diamond' ? 'glow' : 'lit') : packMesh('p_' + type, PROPS['p_' + type]);
  /* see-through parts: the glass of the milk bottle, the steam over the coffee */
  const extra = { milk: ['milkglass', 'glass'], coffee: ['steam', 'smoke'] }[type];
  if (extra) m.add(new THREE.Mesh(packGeo('p_' + extra[0], PROPS['p_' + extra[0]]), material(extra[1])));
  return m;
};
/* the motorcycle, modelled offline (props/moto.py): body plus two wheels that spin */
function bikeMesh(hue = nextPaint()) {
  const g = new THREE.Group(), own = k => packMesh('m_' + k, PROPS['m_' + k]);
  g.add(new THREE.Mesh(bikeBody(hue), material('lit'))); g.userData.hue = hue;
  g.userData.wheels = [['wheelr', -.815], ['wheelf', .815]].map(([k, z]) => { const w = own(k); w.position.set(0, .32, z); g.add(w); return w; });
  return g;
}
const halo = () => prop('halo', b => { for (let i = 0; i < 14; i++) { const a = i/14*TAU, c = (i+1)/14*TAU; b.tube([Math.cos(a)*.55,0,Math.sin(a)*.55],[Math.cos(c)*.55,0,Math.sin(c)*.55],.05,'#ffe680',.05,4); } }, 'glow');
const rocketPack = () => prop('pack', b => { for (const x of [-.13,.13]) { b.tube([x,-.3,0],[x,.24,0],.11,'#e8402c',.11,8); b.tube([x,.24,0],[x,.42,0],.11,'#f7f0e0',.01,8); b.tube([x,-.38,0],[x,-.3,0],.07,'#4a4f57',.09,8); } b.box(0,0,.08,.3,.2,.08,'#4a4f57'); });
const flame = () => prop('flame', b => { b.tube([0,0,0],[0,-.55,0],.1,'#ff8a1e',.01,6); b.tube([0,0,0],[0,-.3,0],.06,'#ffe680',.01,6); }, 'glow');
const shadowMesh = () => prop('shadow', b => { for (let i = 0; i < 16; i++) { const a = i/16*TAU, c = (i+1)/16*TAU; b.tri([0,0,0],[Math.cos(c),0,Math.sin(c)],[Math.cos(a),0,Math.sin(a)],'#000000'); } }, 'shadow');
const puff = (col = '#e8d2a8') => prop('puff' + col, b => b.ball(0,0,0,.16,.16,.16,col,5,4), 'smoke');
const spark = col => prop('spark' + col, b => b.ball(0,0,0,.12,.12,.12,col,5,3), 'glow');

/* ---------- animals: body, head, tail and four jointed legs ---------- */
function part(kind, name, parent) {
  const src = PROPS[kind][name], m = coatMesh(kind + name, src, kind === 'a_sheep' && name === 'body' ? 'wool' : 'fur');
  m.position.set(src.o[0], src.o[1], src.o[2]); parent.add(m); return m;
}
function quad(kind) {
  const g = new THREE.Group();
  g.userData.body = part(kind, 'body', g); g.userData.head = part(kind, 'head', g); g.userData.tail = part(kind, 'tail', g);
  g.userData.legs = [0, 1, 2, 3].map(i => { const u = part(kind, 'u' + i, g); u.userData = { low: part(kind, 'l' + i, u), ph: [0, .5, PI, PI + .5][i], front: i < 2 }; return u; });
  return g;
}
function snake() {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = -PI / 2; g.add(inner);
  const segs = []; for (let i = 0; i < 9; i++) segs.push(part('a_snake', 's' + i, inner));
  segs.push(part('a_snake', 'head', inner)); segs.unshift(part('a_snake', 'rattle', inner));
  g.userData.segs = segs.map(m => ({ m, x: m.position.x, z: m.position.z }));
  animalStep(g, 0);
  return g;
}
function animalStep(g, ph, amp = .7) {
  const u = g.userData;
  if (u.segs) u.segs.forEach((s, i) => s.m.position.z = s.z + Math.sin(ph * .7 + i * .85) * (i > 9 ? .02 : .075));
  if (u.body && u.body.userData.hop) u.body.rotation.x = Math.sin(ph * .65) * .25 * (amp ? 1 : 0);
  for (const l of u.legs || []) {
    const t = ph + l.userData.ph;
    l.rotation.x = Math.sin(t) * amp;
    l.userData.low.rotation.x = Math.max(0, -Math.cos(t)) * amp * (l.userData.front ? 1.5 : -1);
  }
  if (u.head) u.head.rotation.x = Math.sin(ph * 2) * amp * .07;
  if (u.tail) u.tail.rotation.y = Math.sin(ph) * .3;
}
const ANIMAL = {};
for (const k of ['lion', 'bear', 'wolf', 'buffalo', 'dog', 'longhorn', 'cow', 'pig', 'sheep', 'mule', 'donkey', 'doberman']) ANIMAL[k] = () => quad('a_' + k);
for (const k of ['rabbit', 'prairie']) ANIMAL[k] = () => { const g = new THREE.Group(); g.userData.body = part('a_' + k, 'body', g); g.userData.body.userData.hop = true; return g; };
ANIMAL.snake = snake;
/* birds: each wing is two joints, the tip trails the shoulder */
function bird(kind) {
  const g = new THREE.Group(), k = 'b_' + kind; part(k, 'body', g);
  g.userData.wings = ['L', 'R'].map(s => { const w = part(k, 'w' + s, g); w.userData.tip = part(k, 't' + s, w); return w; });
  return g;
}
const flap = (g, t) => g.userData.wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.z = s * Math.sin(t*9) * .5; w.userData.tip.rotation.z = s * Math.sin(t*9 - 1.1) * .45; });

/* pictures for the road surface, loaded before the scene is built (tex/dirt.py) */
const DIRT = {};
/* ---------- arches, bridges, trains, crossings, horizon ---------- */
/* A real river crossing. The game cuts the road and sand open over RIVER either side of the bridge; this fills the
   opening with earth banks (same sand picture, darkening downwards), water, and a deck that carries the road surface
   across: bare road at both ends, turning into dusty planks over the water. +z is the near end. */
const RIVER = 13, DECK = 4;
const TEXMAT = {};
function bridge(steel, roadTex, sandTex, stream = 0) {
  /* stream: side the creek pours in from at the near end; it leaves on the other side at the far end */
  const inChannel = (x, end) => stream && x * stream * end > 4.5 && x * stream * end < 10.7;
  const g = new THREE.Group(), R = RIVER, W = DECK, textured = [], sheared = [];
  let seed = 7 + steel; const r = (a, c) => { seed = (seed * 16807) % 2147483647; return a + (c - a) * seed / 2147483647; };
  const mix = (a, c, k) => a.map((v, i) => v + (c[i] - v) * k);
  const add = m => { m.frustumCulled = false; g.add(m); sheared.push({ pos: m.geometry.attributes.position, base: Float32Array.from(m.geometry.attributes.position.array) }); return m; };
  /* textured sheets: P positions, C tint per vertex */
  const sheet = (key, tex, P, C, uw, ul) => {
    if (!TEXMAT[key]) TEXMAT[key] = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide });
    const geo = new THREE.BufferGeometry(), U = new Float32Array(P.length / 3 * 2);
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.computeVertexNormals(); geo.own = true;
    textured.push({ attr: geo.attributes.uv, P: Float32Array.from(P), uw, ul });
    add(new THREE.Mesh(geo, TEXMAT[key]));
  };
  const quad = (P, C, pts, cols) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...pts[i]); C.push(...cols[i]); } };

  /* banks: exactly level with the ground at the rim, ragged along the water except under the deck */
  const XS = [-150, -90, -55, -34, -22, -15, -11.6, -10.6, -8, -6, -4.6, -4.3, -2, 0, 2, 4.3, 4.6, 6, 8, 10.6, 11.6, 15, 22, 34, 55, 90, 150];
  const PROFILE = [[0, .015, [1, 1, 1]], [1, -.3, [.86, .74, .62]], [2.3, -1.25, [.66, .5, .38]], [3.8, -2.3, [.38, .29, .23]]];
  for (const end of [1, -1]) {
    const P = [], C = [];
    const rows = XS.map(x => { const under = Math.abs(x) < 5, j = under ? 0 : r(-.9, 1.3); return PROFILE.map(([in_, y, col], k) => { const h = y + (k === 1 || k === 2) * (under ? 0 : r(-.18, .12)); return [x, inChannel(x, end) ? Math.min(h, -1.75) : h, end * (R - in_ * (under ? .35 : 1) - (k ? j * k / 3 : 0)), inChannel(x, end) && !k ? [.3, .34, .34] : col]; }); });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < PROFILE.length; k++) {
      const q = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]], shade = r(.93, 1.05);
      quad(P, C, q.map(v => v.slice(0, 3)), q.map((v, n) => k === 0 && n < 2 ? v[3] : v[3].map(c => c * shade)));
    }
    sheet('bank', sandTex, P, C, 12, 12);
  }

  /* deck: one plank at a time, road-coloured at the ends and weathered over the water */
  const P = [], C = [], Z0 = -R - 1.6, Z1 = R + 1.6, n = 48, pitch = (Z1 - Z0) / n;
  for (let i = 0; i < n; i++) {
    const za = Z0 + i * pitch, zb = za + pitch, wood = clamp((R + .6 - Math.abs((za + zb) / 2)) / 4.5, 0, 1);
    const tone = r(.82, 1.08), col = mix([1, 1, 1], [.74 * tone, .6 * tone, .47 * tone], wood), gap = .07 * wood;
    const xl = -W - wood * r(-.05, .14), xr = W + wood * r(-.05, .14), end = Math.abs(za + pitch / 2) > R + .8;
    const L = end ? -5.9 : xl, Rr = end ? 5.9 : xr;   /* the last planks spread into the road, so there is no step or corner */
    quad(P, C, [[L, .024, zb - gap], [Rr, .024, zb - gap], [Rr, .024, za], [L, .024, za]], [col, col, col, col]);
  }
  sheet('deck', roadTex, P, C, 12, 24);

  const wood = steel ? ['#6e4332', '#7d4d38', '#5d3a2c'] : ['#8a6748', '#74543a', '#9a7856'], w = () => wood[r(0, 3) | 0];
  const stone = ['#a58a72', '#8f7662', '#b89d80', '#7d6a5b'], st = () => stone[r(0, 4) | 0];
  const b = new Build();
  const rock = (x, y, z, s) => b.ball(x, y, z, s * r(.8, 1.3), s * r(.55, .85), s * r(.8, 1.2), st(), 5, 3);
  const STEP = (2 * R) / 10;
  for (let z = -R; z < R - .1; z += STEP) {
    b.box(0, -.07, z + STEP / 2, 2 * W - .1, .08, STEP, '#3f2a1c');   /* shade seen between the planks */
    for (const x of [-W, W]) b.box(x, -.24, z + STEP / 2, .26, .34, STEP + .02, w());
  }
  for (const x of [-W - .12, W + .12]) {
    if (!steel) for (let z = -R; z <= R + .1; z += STEP) {
      const end = Math.abs(z) > R - .1;
      b.tube([x, -.3, z], [x + r(-.04, .04), end ? 1.35 : 1.05, z], end ? .17 : .1, w(), end ? .14 : .085, 6);
      if (z < R - .1) for (const y of [.52, .94]) b.tube([x, y + r(-.04, .04), z], [x, y + r(-.04, .04), z + STEP], .065, w(), .065, 5);
    }
    else for (let k = 0; k < 8; k++) {
      const z = -R + k * R / 4, z2 = z + R / 4, h = 1.7, lo = k === 0 ? .15 : h, hi = k === 7 ? .15 : h;
      b.tube([x, lo, z], [x, hi, z2], .12, w(), .12, 5);                               /* top chord, sloped at the ends */
      if (k > 0) b.tube([x, -.3, z], [x, h, z], .09, w(), .09, 5);
      if (k > 0 && k < 7) b.tube([x, .05, k < 4 ? z : z2], [x, h, k < 4 ? z2 : z], .07, w(), .07, 5);
    }
  }
  /* trestles standing in the river */
  for (const z of [-6, 0, 6]) {
    for (const x of [-3.5, 0, 3.5]) { b.tube([x * 1.12, -2.5, z], [x, -.35, z], .2, '#5a3f2b', .17, 6); b.ball(x * 1.07, -1.49, z, .42, .02, .42, '#cfe4df', 8, 3); }
    b.box(0, -.42, z, 2 * W + .2, .24, .34, '#5a3f2b');
    for (const s of [-1, 1]) b.tube([0, -1.45, z], [s * 3.5, -.45, z], .08, '#64472f', .08, 5);
  }
  /* stone abutments and wing walls where the road meets the deck, then boulders along both shores */
  for (const end of [-1, 1]) {
    for (let x = -4.6; x <= 4.6; x += .75) for (let y = -1.55; y < -.2; y += .5) rock(x + r(-.15, .15), y, end * (R - .8 + r(-.1, .1)), .42);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) rock(s * (W + .45 + k * .38), .08 - k * .09, end * (R + .15 - k * .33), .34 - k * .025);
      rock(s * (W + .5), .22, end * (R + .75), .3);
      for (let i = 0; i < 16; i++) { const x = s * r(5, 26), in_ = r(.8, 3.4); rock(x, -.35 * in_ - .15, end * (R - in_), r(.16, .55)); }
      for (let i = 0; i < 14; i++) { const x = s * r(5.6, 22), z = end * (R + r(-.2, .7)), h = r(.18, .42), col = ['#a8923f', '#8f8a3a', '#bfa055'][i % 3]; if (stream && x * stream * end > 3.6 && x * stream * end < 13.2) continue;
        for (let j = 0; j < 8; j++) { const a = r(0, TAU), px = x + Math.cos(a) * .1, pz = z + Math.sin(a) * .1; b.tri([px - .025, 0, pz], [px + .025, 0, pz], [px + Math.cos(a) * .16, h * r(.6, 1.2), pz + Math.sin(a) * .16], col); } }
    }
  }
  add(new THREE.Mesh(b.geo(), material('lit')));

  /* faceted river, deeper colour mid stream, a few streaks of foam */
  const v = new Build(), WX = [-150, -90, -55, -34, -22, -15, -10, -6.5, -3.5, 0, 3.5, 6.5, 10, 15, 22, 34, 55, 90, 150], NZ = 8;
  const grid = WX.map(x => Array.from({ length: NZ + 1 }, (_, k) => [x + (k % NZ ? r(-1, 1) : 0), -1.5 + (k % NZ ? r(-.07, .07) : 0), -(R - 2) + k * 2 * (R - 2) / NZ]));
  for (let i = 0; i + 1 < WX.length; i++) for (let k = 0; k < NZ; k++) {
    const deep = k > 1 && k < NZ - 2 + 1, c = () => (stream ? (deep ? ['#2b7fae', '#3290bc', '#2774a2'] : ['#479fc4', '#55accd', '#3f94ba']) : deep ? ['#386a6c', '#3d7271', '#346166'] : ['#4d7f78', '#568880', '#477670'])[r(0, 3) | 0];
    v.tri(grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], c()); v.tri(grid[i][k], grid[i + 1][k + 1], grid[i][k + 1], c());
  }
  for (let i = 0; i < 46; i++) { const x = r(-30, 30), z = r(-R + 3, R - 3), l = r(.5, 1.7); v.tri([x - l, -1.4, z], [x + l, -1.4, z], [x + r(-.3, .3), -1.4, z + .14], '#bfdcd6'); }
  add(new THREE.Mesh(v.geo(), material('lit')));

  /* follow the road's curve; the pictures stay lined up with the road and sand around them */
  let placed = false;
  g.userData.bend = (d, dist) => {
    for (const s of sheared) { const a = s.pos.array; for (let k = 0; k < a.length; k += 3) a[k] = s.base[k] + curveX(d - s.base[k + 2]); s.pos.needsUpdate = true; }
    if (!placed) { placed = true; const at = dist + d; for (const t of textured) { const u = t.attr.array, phase = ((at % t.ul) + t.ul) % t.ul; for (let k = 0, j = 0; k < t.P.length; k += 3) { u[j++] = (t.P[k] + t.uw / 2) / t.uw; u[j++] = (phase - t.P[k + 2]) / t.ul; } t.attr.needsUpdate = true; } }
  };
  return g;
}
/* trains lie along x with the locomotive at +x; the models are in props.json */
const WAGONS = ['coach', 'cargo', 'lumber', 'tanker', 'coal'];
const trainMesh = () => { const g = new THREE.Group(), l = locoMesh(); l.position.x = 9.4; g.add(l); WAGONS.forEach((w, i) => { const m = carMesh(i); m.position.x = 5.1 - i * 4.05; g.add(m); }); return g; };
const track = () => prop('track', b => { for (let x = -60; x < 60; x += 1.1) b.box(x,.04,0,.35,.08,2.2,'#6b4226'); for (const z of [-.7,.7]) b.box(0,.14,z,120,.1,.12,'#8d9299'); });
/* railway beside the road: short pieces that are laid along the road's curve every frame */
const railPiece = () => prop('railpiece', b => { for (let z = -1.5; z < 2; z += 1) b.box(0,.05,z,2.2,.08,.4,'#6b4226'); for (const x of [-.7,.7]) b.box(x,.14,0,.12,.1,4.04,'#8d9299'); });
const locoMesh = () => packMesh('o_loco', PROPS.o_loco);
const carMesh = i => { const k = 'o_' + WAGONS[i % WAGONS.length]; return packMesh(k, PROPS[k]); };
/* ---------- valleys: one faceted gorge for each street, built to suit its name ---------- */
const GAP = 11;
const shadeHex = (hex, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k / 6) * 6).toString(16).padStart(2, '0')).join('');
/* Each theme: depth of the floor, rock colour from each depth downwards, how far the wall steps out into the gap at each
   depth (the rim never sticks out, so the road ends exactly where the far side begins), floor colour. */
const GORGES = {
  valley: { deep: 14, floor: '#8a4a2e', steps: [[0, 0], [.6, .15], [1.6, -.5], [2, .5], [4.4, .7], [4.9, -.2], [7.5, .2], [8, 1.3], [11, 1.5], [14, 2.3]], bands: ['#d99a62', '#b85f38', '#8c3f28', '#c4774a', '#a04c2f', '#7e3826', '#b4663f', '#94462c', '#773424'] },
  river: { deep: 9, floor: '#5a4a38', steps: [[0, 0], [.5, .2], [1.4, -.3], [1.7, .8], [3.4, .9], [3.7, 1.7], [5.6, 1.8], [6, 1.2], [9, 2.4]], bands: ['#e0b27a', '#c98a54', '#e6c592', '#a9663f', '#d9a56c', '#8f5638', '#b97a4c', '#6e4a36'] },
  pond: { deep: 6, floor: '#8c7a54', steps: [[0, 0], [.45, .25], [1.5, .2], [1.8, 1.1], [3.2, 1.3], [3.5, 2.1], [4.8, 2.2], [6, 3.1]], bands: ['#8f9a42', '#8a7258', '#6f8a3a', '#977f62', '#5f7c34', '#7d6650', '#5c5244'] },
  plain: { deep: 11, floor: '#5d4634', steps: [[0, 0], [.7, .1], [1.5, -.6], [3, .1], [3.4, .7], [6, .5], [6.6, 1.4], [8.5, 1.2], [11, 2.2]], bands: ['#b98a5c', '#8a6446', '#6e4e38', '#7d5a40', '#5c4232', '#735340', '#54402f', '#47362a'] },
  apache: { deep: 13, floor: '#2e1c24', steps: [[0, 0], [.6, .2], [1.8, -.7], [3, .8], [4.5, -.1], [6.5, 1.1], [8, .3], [10, 1.6], [13, 2.4]], bands: ['#b4603e', '#6a2f34', '#4a2230', '#7c3a38', '#3c1c2a', '#5a2a33', '#331825', '#44202c'] },
};
function gorgeBuild(kind, b) {
  const T = GORGES[kind], deep = T.deep;
  let seed = 17 + deep * 31; const r = (a = 0, c = 1) => { seed = (seed * 16807) % 2147483647; return a + (c - a) * seed / 2147483647; };
  const any = list => list[r(0, list.length) | 0];
  const XS = [-150, -105, -76, -55, -42, -33]; for (let x = -27; x <= 27.1; x += 2.25) XS.push(x); XS.push(33, 42, 55, 76, 105, 150);
  const rock = (x, y, z, s, col, tall = .7) => b.ball(x, y, z, s * r(.8, 1.3), s * tall * r(.8, 1.2), s * r(.8, 1.2), col, 5, 3);
  /* the two walls: side +1 is the near one (z = 0), side -1 the far one (z = -GAP); `out` runs into the gap */
  const walls = {};
  for (const side of [1, -1]) {
    const edge = side > 0 ? 0 : -GAP, z = out => edge - side * out;
    const grid = T.steps.map(([d, step], k) => XS.map((x, i) => {
      if (k === 0) return [x, 0, edge];
      const buttress = (i % 4 === 1 ? r(.3, .9) : i % 4 === 3 ? r(-.6, -.1) : r(-.25, .3)) * Math.min(1, d / 2);
      return [x + (Math.abs(x) < 30 ? r(-.7, .7) : 0), -d + (k < T.steps.length - 1 ? r(-.16, .16) : 0), z(step + buttress)];
    }));
    for (let k = 0; k + 1 < grid.length; k++) for (let i = 0; i + 1 < XS.length; i++) {
      const col = T.bands[k % T.bands.length], A = grid[k][i], B = grid[k][i + 1], C = grid[k + 1][i + 1], D = grid[k + 1][i];
      const tint = () => shadeHex(col, r(.9, 1.1));
      if ((i + k) % 2) { b.tri(A, B, C, tint()); b.tri(A, C, D, tint()); } else { b.tri(A, B, D, tint()); b.tri(B, C, D, tint()); }
    }
    walls[side] = { grid, z, edge };
    for (let i = 0; i < 46; i++) { const x = r(-34, 34); rock(x, -deep + .3, z(T.steps.at(-1)[1] + r(-.3, 1)), r(.3, 1.15), any(T.bands.slice(1))); }
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * r(6.2, 24); rock(x, .06, edge + side * r(.15, .9), r(.1, .3), any(T.bands.slice(0, 3))); }
  }
  const F = -deep;
  /* floor, faceted */
  for (let i = 0; i + 1 < XS.length; i++) for (let k = 0; k < 4; k++) {
    const p = (ix, kz) => [XS[ix], F + (kz % 4 && ix % 2 ? r(0, .25) : 0), 1.5 - kz * (GAP + 3) / 4];
    const A = p(i, k), B = p(i + 1, k), C = p(i + 1, k + 1), D = p(i, k + 1);
    b.tri(A, B, C, shadeHex(T.floor, r(.9, 1.1))); b.tri(A, C, D, shadeHex(T.floor, r(.9, 1.1)));
  }
  const MID = -GAP / 2;
  const water = (y, z0, z1, cols, wind = 0) => {
    const nx = 60, at = (i, k) => { const x = -90 + i * 3; return [x + (k === 1 ? r(-1, 1) : 0), y + (k === 1 ? r(-.08, .08) : 0), (k === 0 ? z0 : k === 2 ? z1 : (z0 + z1) / 2) + Math.sin(x * .17) * wind]; };
    const g = Array.from({ length: nx + 1 }, (_, i) => [at(i, 0), at(i, 1), at(i, 2)]);
    for (let i = 0; i < nx; i++) for (let k = 0; k < 2; k++) { b.tri(g[i][k], g[i + 1][k], g[i + 1][k + 1], any(cols)); b.tri(g[i][k], g[i + 1][k + 1], g[i][k + 1], any(cols)); }
    for (let i = 0; i < 60; i++) { const x = r(-34, 34), zz = r(Math.min(z0, z1) + .5, Math.max(z0, z1) - .5) + Math.sin(x * .17) * wind, l = r(.4, 1.3); b.tri([x - l, y + .1, zz], [x + l, y + .1, zz], [x + r(-.2, .2), y + .1, zz + .13], '#e4f4ee'); }
  };
  /* water pouring down the far wall */
  const fall = (x, width, to) => {
    const g = walls[-1].grid, i = XS.reduce((best, v, n) => Math.abs(v - x) < Math.abs(XS[best] - x) ? n : best, 0);
    let prev = [x, -.05, -GAP + .06];
    for (let k = 1; k < g.length && prev[1] > to; k++) {
      const p = [x + r(-.25, .25), Math.max(to, -T.steps[k][0]), g[k][i][2] + .75], w = width * (.7 + k * .08);
      for (const [dx, col, f] of [[0, '#7cc6d2', 1], [-.28, '#d8f1ee', .24], [.3, '#b4e2e4', .18]]) b.quad([prev[0] + dx * width - w * f / 2, prev[1], prev[2] + (dx ? .04 : 0)], [prev[0] + dx * width + w * f / 2, prev[1], prev[2] + (dx ? .04 : 0)], [p[0] + dx * width + w * f / 2, p[1], p[2] + (dx ? .04 : 0)], [p[0] + dx * width - w * f / 2, p[1], p[2] + (dx ? .04 : 0)], col);
      prev = p;
    }
    for (let n = 0; n < 16; n++) rock(x + r(-1.6, 1.6), to + .1, prev[2] + r(-.2, 1.2), r(.14, .45), '#e8f6f3', .6);
  };
  const tuft = (x, y, z, h, col) => { for (let j = 0; j < 7; j++) { const a = r(0, TAU), px = x + Math.cos(a) * .12, pz = z + Math.sin(a) * .12; b.tri([px - .04, y, pz], [px + .04, y, pz], [px + Math.cos(a) * .22, y + h * r(.6, 1.2), pz + Math.sin(a) * .2], col); } };
  const pine = (x, y, z, h) => { b.tube([x, y, z], [x, y + h * .35, z], .14, '#5f432c', .12, 5); for (let k = 0; k < 3; k++) b.tube([x, y + h * (.25 + k * .22), z], [x, y + h * (.62 + k * .2), z], h * (.24 - k * .055), ['#3f6b33', '#4b7c3a', '#598a40'][k], .02, 6); };
  const deadTree = (x, y, z, h) => { const lean = r(-.5, .5), top = [x + lean, y + h, z]; b.tube([x, y, z], top, .22, '#4b3326', .07, 5); for (let k = 0; k < 4; k++) { const t = r(.35, .85), s = k % 2 ? 1 : -1, p = [x + lean * t, y + h * t, z]; b.tube(p, [p[0] + s * r(.5, 1.2), p[1] + r(.3, .9), z + r(-.4, .4)], .09, '#4b3326', .02, 4); } };
  const cross = (x, y, z, h, col = '#8a6a4a') => { const l = r(-.14, .14); b.tube([x, y, z], [x + l, y + h, z], .09, col, .08, 4); b.tube([x + l * .7 - h * .3, y + h * .68, z], [x + l * .7 + h * .3, y + h * .72, z], .08, col, .08, 4); };
  const stone = (x, y, z, h) => { const w = h * .34, col = any(['#b9b2a6', '#a39b90', '#c8c0b0']); b.box(x, y + h * .38, z, w * 2, h * .76, .22, col); b.tube([x, y + h * .76, z - .11], [x, y + h * .76, z + .11], w, col, w, 10); b.box(x, y + h * .66, z + .14, w * .8, .07, .02, '#5d564d'); b.box(x, y + h * .5, z + .14, w * 1.1, .05, .02, '#6d665c'); b.box(x, y + .07, z + .55, w * 2.2, .16, .9, '#6a4c36'); };
  const skull = (x, y, z, s) => { const c = '#eae2cc', dk = '#1d1218'; b.ball(x, y + s * .25, z - s * .1, s * .85, s * .8, s * .75, c, 7, 5); b.box(x, y - s * .38, z + s * .28, s * .8, s * .5, s * .5, c); for (const e of [-.33, .33]) b.ball(x + e * s, y + s * .15, z + s * .6, s * .22, s * .24, s * .14, dk, 6, 4); b.tri([x - s * .12, y - s * .2, z + s * .66], [x + s * .12, y - s * .2, z + s * .66], [x, y + s * .02, z + s * .68], dk); for (let t = -2; t <= 2; t++) b.box(x + t * s * .14, y - s * .52, z + s * .55, s * .04, s * .2, s * .02, dk); };
  const bone = (x, y, z, l) => { const a = r(0, TAU), q = [x + Math.cos(a) * l, y + r(0, .15), z + Math.sin(a) * l * .5]; b.tube([x, y, z], q, .1, '#e3dac4', .08, 4); for (const p of [[x, y, z], q]) b.ball(p[0], p[1], p[2], .16, .13, .16, '#efe8d4', 5, 3); };
  const ribs = (x, y, z, s) => { b.tube([x, y + .3 * s, z - 2 * s], [x, y + .5 * s, z + 2 * s], .2 * s, '#e3dac4', .14 * s, 5); for (let k = 0; k < 5; k++) for (const d of [-1, 1]) { const zz = z - 1.6 * s + k * .8 * s, h = (1 - Math.abs(k - 2) * .16) * s; let p = [x, y + .45 * s, zz]; for (const q of [[x + d * 1.25 * h, y + 1.3 * h, zz], [x + d * 1.35 * h, y + 2.5 * h, zz], [x + d * .6 * h, y + 3.3 * h, zz]]) { b.tube(p, q, .15 * s, '#e9e1cb', .09 * s, 4); p = q; } } };

  if (kind === 'valley') {   /* Railroad Avenue: what is left of the line's trestle, and a wreck below */
    const wood = '#7a4e30', iron = '#8a8f96';
    for (const sx of [-1, 1]) {
      const x = sx * 9.5;
      for (const [edge, s] of [[0, -1], [-GAP, 1]]) {
        const reach = r(2.3, 3.4);
        for (const dx of [-.8, .8]) {
          b.tube([x + dx, -.35, edge - s * .3], [x + dx, -.4, edge + s * reach], .15, wood, .14, 4);
          b.tube([x + dx * .9, .05, edge - s * .4], [x + dx * .9, -.12, edge + s * (reach * .8)], .06, iron, .06, 4);
          b.tube([x + dx * .9, -.12, edge + s * (reach * .8)], [x + dx * 1.2, -1.5 - r(0, .8), edge + s * (reach + .7)], .06, iron, .05, 4);
          b.tube([x + dx, -4.6, edge + s * .5], [x + dx, -.4, edge + s * (reach - .4)], .13, wood, .11, 4);
        }
        for (let k = 0; k < 5; k++) b.box(x + r(-.1, .1), -.24, edge + s * (k * reach / 5 + .2), 2.3, .12, .34, any([wood, '#6a4228', '#8c5e3a']));
        for (const dx of [-1.3, 1.3]) b.tube([x + dx * 1.35, F, edge + s * 2.9], [x + dx * .7, -7.5 - r(0, 2.5), edge + s * 2.3], .24, wood, .18, 5);
        b.tube([x - 1.6, F + 3.2, edge + s * 2.75], [x + 1.6, F + 3.2, edge + s * 2.75], .14, wood, .14, 4);
        b.tube([x - 1.6, F + .4, edge + s * 2.85], [x + 1.4, F + 4.6, edge + s * 2.6], .11, wood, .11, 4);
      }
    }
    for (let x = -60; x < 60; x += 1.3) b.box(x + r(-.1, .1), F + .14, MID, .45, .12, 2.4, '#5a3822');
    for (const dz of [-.75, .75]) b.tube([-60, F + .3, MID + dz], [60, F + .3, MID + dz], .1, iron, .1, 4);
    for (const [x, a] of [[-4, .35], [3.5, -.6], [15, .15]]) { const c = Math.cos(a), sn = Math.sin(a), P = (u, v, w) => [x + u * c - v * sn, F + .5 + u * sn + v * c + 1, MID + w];
      for (const w of [-1.1, 1.1]) { b.quad(P(-1.5, -.6, w), P(1.5, -.6, w), P(1.9, .8, w * 1.15), P(-1.9, .8, w * 1.15), '#4a4f57'); for (const u of [-1, 1]) b.tube(P(u, -.8, w * .9), P(u, -.8, w * 1.15), .45, '#2f3138', .45, 8); }
      for (const u of [-1, 1]) b.quad(P(u * 1.5, -.6, -1.1), P(u * 1.5, -.6, 1.1), P(u * 1.9, .8, 1.26), P(u * 1.9, .8, -1.26), '#5c626c');
      for (let k = 0; k < 9; k++) rock(x + r(-1.2, 1.2), F + 1.9, MID + r(-.7, .7), r(.3, .5), '#26232a'); }
    for (let i = 0; i < 30; i++) rock(r(-30, 30), F + .1, MID + r(-4, 4), r(.2, .8), any(['#a5603c', '#7e4530']));
  }
  if (kind === 'river') {   /* Canyon Road: a layered canyon with a fast river */
    water(F + .9, -.6, -GAP + .6, ['#2f8f9a', '#38a0a6', '#2a808f', '#45adae']);
    for (let i = 0; i < 24; i++) { const x = r(-30, 30), z = MID + r(-2.6, 2.6); rock(x, F + 1.05, z, r(.35, 1.05), any(['#a9704a', '#8a5a40', '#c08a5c']), .85); b.ball(x, F + .95, z, 1.1, .04, .9, '#d8f1ee', 8, 3); }
    fall(-9, 1.7, F + .95); fall(13.5, 1.1, F + .95);
    for (const s of [1, -1]) for (let i = 0; i < 16; i++) { const x = r(-28, 28), k = i % 2 ? 3 : 5, p = walls[s].grid[k][XS.reduce((best, v, n) => Math.abs(v - x) < Math.abs(XS[best] - x) ? n : best, 0)];
      if (i % 3) tuft(p[0], p[1], p[2], .6, '#8f9446'); else { const c = '#4f8a4a'; b.tube(p, [p[0], p[1] + 1.2, p[2]], .2, c, .16, 6); b.tube([p[0], p[1] + .55, p[2]], [p[0] + .45, p[1] + .75, p[2]], .1, c, .1, 5); b.tube([p[0] + .45, p[1] + .75, p[2]], [p[0] + .45, p[1] + 1.15, p[2]], .1, c, .08, 5); } }
  }
  if (kind === 'pond') {   /* Creek Street: a green hollow with a winding creek */
    water(F + .3, -3.6, -7.4, ['#4aa7b0', '#5ab6bc', '#3f98a6', '#69c0c2'], 1.1);
    for (let x = -36; x < 36; x += 1.1) for (const [z, s] of [[-3.5, 1], [-7.5, -1]]) rock(x + r(-.4, .4), F + .3, z + Math.sin(x * .17) * 1.1 + s * r(0, .5), r(.18, .42), any(['#a8a096', '#8d867c', '#bcb3a2']), .55);
    for (let i = 0; i < 9; i++) rock((i % 2 ? .5 : -.5) - 5, F + .42, -3.9 - i * .42, .42, '#b9b0a0', .35);
    for (let i = 0; i < 30; i++) { const x = (i % 2 ? 1 : -1) * r(2, 30), near = i % 4 < 2; pine(x, F, near ? r(-3, -2.4) : r(-GAP + 2.6, -GAP + 3.4), r(2.2, 4.6)); }
    for (let i = 0; i < 90; i++) { const x = r(-32, 32), s = i % 2 ? 1 : -1; tuft(x, F + .1, MID + Math.sin(x * .17) * 1.1 + s * r(2.2, 2.8), r(.5, 1.1), any(['#7ea53c', '#94b544', '#647f30'])); }
    for (const s of [1, -1]) { for (let i = 0; i < 70; i++) { const x = r(-28, 28), k = any([1, 3, 5]), p = walls[s].grid[k][XS.reduce((best, v, n) => Math.abs(v - x) < Math.abs(XS[best] - x) ? n : best, 0)]; tuft(p[0] + r(-.9, .9), p[1] + .04, p[2] - s * .15, r(.3, .6), any(['#7ea53c', '#94b544'])); if (i % 9 === 0) b.ball(p[0], p[1] + .3, p[2] - s * .2, .55, .45, .5, '#4f7d34', 6, 4); }
      for (let i = 0; i < 30; i++) tuft((i % 2 ? 1 : -1) * r(6.4, 22), 0, walls[s].edge + s * r(.2, 1.6), r(.25, .55), any(['#94a544', '#bfa055'])); }
    fall(8, 1.8, F + .35);
  }
  if (kind === 'plain') {   /* Boot Hill Road: the old graveyard has split open */
    for (const s of [1, -1]) {
      const { edge } = walls[s];
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 5.6 + r(-1.2, 1.2), y = -r(2.2, 7.5), out = edge - s * r(.6, 1.1), tip = r(-.35, .35);
        const end = [x + tip, y - r(.2, .9), out - s * r(1, 1.7)]; b.tube([x, y, edge + s * .4], end, .52, '#7a5232', .42, 6); b.tube([end[0], end[1], end[2]], [end[0], end[1] - .02, end[2] - s * .08], .46, '#4a2f1c', .46, 6); cross(end[0], end[1] - .25, end[2] - s * .1, .55, '#d8c48a'); }
      for (let i = 0; i < 22; i++) { const x = r(-28, 28); let p = [x, -r(.3, 1), edge - s * .3]; for (let k = 0; k < 3; k++) { const q = [p[0] + r(-.6, .6), p[1] - r(.5, 1.1), p[2] - s * r(0, .35)]; b.tube(p, q, .09 - k * .02, '#4a3020', .07 - k * .02, 4); p = q; } }
      for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * (6.6 + (i >> 1) * 4.2 + r(0, 1)); cross(x, 0, edge + s * r(.9, 2.4), r(1, 1.5)); b.box(x, .08, edge + s * r(.9, 1.2), .8, .16, 1, '#8a6446'); }
      for (const x of [-17, 12]) deadTree(x, 0, edge + s * 2.6, r(2.4, 3.2));
    }
    for (let i = 0; i < 34; i++) { const x = (i - 17) * 1.9 + r(-.6, .6), z = i % 2 ? r(-4.2, -3.2) : r(-8, -6.6); if (i % 3) stone(x, F, z, r(1.2, 2.2)); else cross(x, F, z, r(1.4, 2.4)); }
    for (const x of [-14, -3, 9, 21]) deadTree(x, F, MID + r(-.8, .8), r(4, 6));
    for (const x of [-8, 4]) { b.box(x, F + .3, MID, 1.1, .6, 2.4, '#6e4a2c'); b.box(x + .5, F + .75, MID, 1, .12, 2.4, '#8a5f3a'); skull(x - .1, F + .85, MID, .4); }
    for (let i = 0; i < 18; i++) bone(r(-24, 24), F + .12, MID + r(-3, 3), r(.5, 1.1));
  }
  if (kind === 'apache') {   /* Dead Man's valley: bones, and skulls set in the rock */
    for (const x of [-10, 9.5, -23, 24]) skull(x, -3.6, -GAP + 1.6, 1.9);
    for (const x of [-16, 16]) skull(x, -3.2, -1.5, 1.4);
    ribs(-5, F, MID, 1.25); ribs(8, F, MID - 1, .95); ribs(-19, F, MID + 1, 1.1);
    for (let i = 0; i < 55; i++) bone(r(-30, 30), F + .14, MID + r(-4, 4), r(.5, 1.4));
    for (let i = 0; i < 22; i++) { const x = r(-28, 28), z = MID + r(-3.8, 3.8); skull(x, F + .4, z, r(.35, .7)); }
    for (const s of [1, -1]) {
      for (let i = 0; i < 26; i++) { const x = r(-30, 30), h = r(1.6, 4.8), z = walls[s].edge - s * r(2.2, 3.2); b.tube([x, F, z], [x + r(-.5, .5), F + h, z], r(.3, .75), any(['#4a2230', '#5a2a33', '#3c1c2a']), .02, 5); }
      for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * (7 + (i >> 1) * 7), z = walls[s].edge + s * 1.1; b.tube([x, 0, z], [x + r(-.1, .1), 1.5, z], .09, '#5a3826', .07, 5); skull(x, 1.75, z, .32); for (const d of [-1, 1]) b.tube([x + d * .2, 1.95, z], [x + d * .7, 2.25, z], .08, '#d8ccae', .02, 4); }
    }
    for (let i = 0; i < 9; i++) b.ball((i - 4) * 6.5 + r(-2, 2), F + .08, MID + r(-2.5, 2.5), r(1.2, 2.6), .06, r(.8, 1.6), '#6fbf5a', 8, 3);
  }
}
const gorge = kind => prop('gorge_' + kind, b => gorgeBuild(kind, b));
/* one lane of the road rises into a bank of packed earth before a crossing: be on it to clear the gap */
const RISE = 12, RISE_H = 1.3, RISE_W = 1.08;   /* half the width of the raised lane */
/* height at a distance `back` before the edge */
const riseHeight = back => { if (back < 0 || back >= RISE) return 0; const t = 1 - back / RISE; return RISE_H * t * t * (3 - 2 * t); };
function riseMesh(world, mat, lane) {
  const g = new THREE.Group(), cx = lane * LANE, W = RISE_W, TOP = [-W, -W / 2, 0, W / 2, W], N = 16;
  const P = [], U = [], phase = ((world % 24) + 24) % 24;
  /* the top is the road itself, carried up: same picture, lined up with the road around it */
  const vert = (x, z) => { P.push(cx + x, .018 + riseHeight(z), z); U.push((cx + x + 6) / 12, (phase - z) / 24); };
  for (let i = 0; i < N; i++) {
    const z0 = RISE * (1 - i / N), z1 = RISE * (1 - (i + 1) / N);
    for (let j = 0; j + 1 < TOP.length; j++) for (const [x, z] of [[TOP[j], z0], [TOP[j + 1], z0], [TOP[j + 1], z1], [TOP[j], z0], [TOP[j + 1], z1], [TOP[j], z1]]) vert(x, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, mat));
  /* steep earth banks down both sides and across the broken end, with loose stones: these mark out the lane */
  const bank = prop('bank', b => {
    let s = 41; const r = (a, c) => { s = (s * 16807) % 2147483647; return a + (c - a) * s / 2147483647; };
    const tones = ['#8a4f30', '#9c5c38', '#a9683f', '#94552f'], stones = ['#a9764f', '#8e6647', '#bd8f66'], tone = () => tones[r(0, 4) | 0];
    for (const side of [-1, 1]) for (let i = 0; i < N; i++) {
      const z0 = RISE * (1 - i / N), z1 = RISE * (1 - (i + 1) / N), h0 = riseHeight(Math.min(z0, RISE - .001)), h1 = riseHeight(z1);
      const A = [side * W, .018 + h0, z0], B = [side * W, .018 + h1, z1], C = [side * (W + .06 + h1 * .24 + r(-.04, .06)), 0, z1], D = [side * (W + .06 + h0 * .24 + r(-.04, .06)), 0, z0];
      const M = [side * (W + .1 + (h0 + h1) * .06 + r(-.04, .08)), (h0 + h1) * r(.2, .32), (z0 + z1) / 2];
      for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) b.tri(p, q, M, tone());
    }
    const E = W + .06 + RISE_H * .24;
    for (let j = 0; j < 4; j++) {
      const a = -W + j * W / 2, c = a + W / 2, A = [a * E / W, 0, 0], B = [c * E / W, 0, 0], C = [c, .018 + RISE_H, 0], D = [a, .018 + RISE_H, 0], M = [(a + c) / 2 + r(-.1, .1), RISE_H * r(.4, .6), -r(.05, .25)];
      for (const [p, q] of [[B, A], [C, B], [D, C], [A, D]]) b.tri(p, q, M, tone());
    }
    for (let i = 0; i < 60; i++) { const side = i % 2 ? 1 : -1, z = r(.1, RISE * .9), h = riseHeight(z), onTop = i < 24, w = r(.05, onTop ? .09 : .16);
      b.ball(side * (onTop ? r(W - .06, W + .04) : W + .06 + h * .24 + r(-.02, .14)), onTop ? h + .02 : w * .3, z, w, w * .7, w * r(.7, 1.3), stones[i % 3], 5, 4); }
  });
  bank.position.x = cx; g.add(bank);
  return g;
}
function dangerLip() {
  const g = group(prop('lip', b => { for (const x of [-5.3, 5.3]) b.tube([x,0,.8],[x,2.3,.8],.09,'#6b4226'); }));
  for (const x of [-5.3, 5.3]) g.add(at(sign('DANGER', 1.5, .6, '#ffd23f', '#c8180c'), x, 2.3, .92));
  return g;
}
const mesa = i => prop('mesa' + i, b => {
  if (i === 0) { b.tube([0,0,0],[0,9,0],11,'#b9603c',8,7); b.tube([0,9,0],[0,12,0],8,'#cf7a4c',7,7); }
  else if (i === 1) { b.tube([0,0,0],[1,13,0],4,'#a9512f',1.6,6); b.tube([5,0,1],[5,8,1],3,'#b9603c',1.4,6); }
  else { for (let k = 0; k < 4; k++) b.tube([k*11-16,0,(k%2)*4],[k*11-16,7+(k*5)%6,(k%2)*4],10,'#9a6a7a',.2,5); }
});
