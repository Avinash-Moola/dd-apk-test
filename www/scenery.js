'use strict';
/* Roadside scenery: buildings, farms, trees, fences. Ultra low poly, textured from one sheet (atlas.jpg, built by tex/atlas.py).
   Convention as elsewhere: a prop faces +Z, origin on the ground. */

/* ---------- textured builder: every face is cut on a grid so that one material picture can repeat across it ---------- */
const TILE = { plain: [0, 1], plankv: [1, 1.6], plankh: [2, 1.6], shingle: [3, 1.4], brick: [4, 1.3], adobe: [5, 2.4], stone: [6, 1.5], metal: [7, 1.4],
  straw: [8, .9], leaves: [9, 1], cactus: [10, .7], rock: [11, 2], bark: [12, .9], fur: [13, .55], wool: [14, .45], soil: [15, 1.6] };
const tileUV = (t, fu, fv) => { const e = .012; return [(t % 4 + e + fu * (1 - 2 * e)) / 4, 1 - ((t / 4 | 0) + 1 - e - fv * (1 - 2 * e)) / 4]; };
/* the two coordinates a face's picture is laid along, chosen by the way it faces */
function faceAxes(a, b, c) {
  const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
  const nx = Math.abs(uy*vz-uz*vy), ny = Math.abs(uz*vx-ux*vz), nz = Math.abs(ux*vy-uy*vx);
  return ny > nx && ny > nz ? [0, 2] : nx > nz ? [2, 1] : [0, 1];
}
function splitPoly(poly, k, line) {
  const lo = [], hi = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (a[k] <= line) lo.push(a); if (a[k] >= line) hi.push(a);
    if ((a[k] - line) * (b[k] - line) < 0) { const t = (line - a[k]) / (b[k] - a[k]), m = a.map((v, j) => v + (b[j] - v) * t); lo.push(m); hi.push(m); }
  }
  return [lo, hi];
}
function sliced(polys, k) {
  const out = [];
  for (let p of polys) {
    const v = p.map(q => q[k]), to = Math.ceil(Math.max(...v) - 1e-4);
    for (let line = Math.floor(Math.min(...v) + 1e-4) + 1; line < to; line++) { const [lo, hi] = splitPoly(p, k, line); if (lo.length > 2) out.push(lo); p = hi; }
    if (p.length > 2) out.push(p);
  }
  return out;
}
class TB extends Build {
  constructor() { super(); this.u = []; this.m = 'plain'; this.seed = 7; }
  use(m) { this.m = m; return this; }
  rnd(a = 0, b = 1) { this.seed = (this.seed * 16807) % 2147483647; return a + (b - a) * this.seed / 2147483647; }
  tri(a, b, c, col) {
    const k = typeof col === 'string' ? hex(col) : col, [t, size] = TILE[this.m];
    const put = (p, uv) => { const f = 1.08 * (.78 + .22 * clamp(p[1] / 1.1, 0, 1)); this.p.push(p[0], p[1], p[2]); this.c.push(Math.min(1, k[0]*f), Math.min(1, k[1]*f), Math.min(1, k[2]*f)); this.u.push(uv[0], uv[1]); };
    if (!t) { const uv = tileUV(0, .5, .5); put(a, uv); put(b, uv); put(c, uv); return this; }
    const [i, j] = faceAxes(a, b, c);
    for (const poly of sliced(sliced([[a, b, c].map(p => [p[0], p[1], p[2], p[i] / size, p[j] / size])], 3), 4)) {
      const cu = Math.floor(poly.reduce((s, q) => s + q[3], 0) / poly.length), cv = Math.floor(poly.reduce((s, q) => s + q[4], 0) / poly.length);
      const uv = q => tileUV(t, clamp(q[3] - cu, 0, 1), clamp(q[4] - cv, 0, 1));
      for (let n = 1; n + 1 < poly.length; n++) for (const q of [poly[0], poly[n], poly[n + 1]]) put(q, uv(q));
    }
    return this;
  }
  geo() { const g = super.geo(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2)); return g; }
  /* rough faceted lump: foliage, rocks, sacks */
  blob(x, y, z, rx, ry, rz, col, jit = .18, fine = 1) {
    const f = (1 + Math.sqrt(5)) / 2, unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); };
    const V = [[-1,f,0],[1,f,0],[-1,-f,0],[1,-f,0],[0,-1,f],[0,1,f],[0,-1,-f],[0,1,-f],[f,0,-1],[f,0,1],[-f,0,-1],[-f,0,1]].map(unit);
    let F = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]].map(t => t.map(i => V[i]));
    for (let l = 0; l < fine; l++) F = F.flatMap(([a, b, c]) => { const ab = unit(a.map((v, i) => v + b[i])), bc = unit(b.map((v, i) => v + c[i])), ca = unit(c.map((v, i) => v + a[i])); return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]]; });
    const seen = {}, k = hex(col), at = d => seen[d.map(v => v.toFixed(3))] || (seen[d.map(v => v.toFixed(3))] = (s => [x + d[0]*rx*s, y + d[1]*ry*s, z + d[2]*rz*s])(1 + this.rnd(-jit, jit)));
    for (const t of F) { const sh = this.rnd(.9, 1.06); this.tri(at(t[0]), at(t[1]), at(t[2]), k.map(v => v * sh)); }
    return this;
  }
}
const TGEO = {};
function tmat() {
  if (!MAT.tex) { const t = new THREE.CanvasTexture(DIRT.atlas); t.anisotropy = 4; MAT.tex = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); }
  return MAT.tex;
}
function tprop(key, make) {
  if (!TGEO[key]) { const b = new TB(); make(b); TGEO[key] = b.geo(); }
  return new THREE.Mesh(TGEO[key], tmat());
}

/* the same sheet gives the animals their coats: each small face takes a patch of fur or wool */
const CGEO = {};
function coatMesh(key, src, tile) {
  if (!CGEO[key]) {
    const g = packGeo(key, src), P = g.attributes.position.array, C = g.attributes.color.array, U = new Float32Array(P.length / 3 * 2), [t, size] = TILE[tile];
    for (let i = 0; i < P.length; i += 9) {
      const v = [0, 3, 6].map(k => [P[i+k], P[i+k+1], P[i+k+2]]), [a, b] = faceAxes(...v);
      const cu = Math.floor((v[0][a] + v[1][a] + v[2][a]) / 3 / size), cv = Math.floor((v[0][b] + v[1][b] + v[2][b]) / 3 / size);
      v.forEach((p, n) => { const uv = tileUV(t, clamp(p[a] / size - cu, 0, 1), clamp(p[b] / size - cv, 0, 1)), j = (i / 3 + n) * 2; U[j] = uv[0]; U[j+1] = uv[1]; });
    }
    for (let i = 0; i < C.length; i++) C[i] = Math.min(1, C[i] * 1.1);
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); CGEO[key] = g;
  }
  return new THREE.Mesh(CGEO[key], tmat());
}

/* ---------- parts shared by the buildings ---------- */
const WOOD = '#8a5a36', DARK = '#5a3a24', PALE = '#c9a577', TRIMC = '#ead9b6', IRON = '#4a4a50', GLASS = '#3f6a80';
/* a pane with its frame, bars, sill and, if asked, shutters */
function pane(b, x, y, z, w, h, frame = TRIMC, shutter) {
  b.use('plain').box(x, y, z, w, h, .04, GLASS); b.quad([x-w*.42, y+h*.05, z+.03], [x-w*.1, y+h*.42, z+.03], [x+w*.08, y+h*.42, z+.03], [x-w*.34, y-h*.08, z+.03], '#86b4c4');
  b.use('plankv'); for (const s of [-1, 1]) { b.box(x + s*w/2, y, z+.04, .09, h+.09, .08, frame); b.box(x, y + s*h/2, z+.04, w+.09, .09, .08, frame); }
  b.box(x, y, z+.04, .04, h, .03, frame); b.box(x, y+h*.08, z+.04, w, .04, .03, frame); b.box(x, y-h/2-.08, z+.08, w+.3, .08, .18, frame); b.box(x, y+h/2+.11, z+.06, w+.22, .1, .12, DARK);
  if (shutter) for (const s of [-1, 1]) { b.box(x + s*(w/2+.2), y, z+.03, .28, h, .06, shutter); for (const t of [-.32, .32]) b.box(x + s*(w/2+.2), y+h*t, z+.07, .28, .07, .03, DARK); }
}
function door(b, x, z, w, h, col = DARK) {
  b.use('plankv').box(x, h/2, z, w, h, .08, col); b.use('plain'); for (const s of [-1, 1]) b.box(x + s*w/2, h/2, z+.03, .1, h+.1, .1, TRIMC); b.box(x, h+.06, z+.03, w+.3, .12, .14, TRIMC); b.box(x+w*.3, h*.48, z+.07, .07, .07, .05, '#d9b25a');
  for (const y of [h*.28, h*.72]) b.box(x, y, z+.05, w*.7, h*.3, .03, col);
}
const barrel = (b, x, z, y = 0, s = 1) => { b.use('plankv'); b.tube([x,y,z], [x,y+.42*s,z], .26*s, '#9a6a3c', .33*s, 9); b.tube([x,y+.42*s,z], [x,y+.84*s,z], .33*s, '#9a6a3c', .26*s, 9); b.use('plain'); for (const [h, r] of [[.14,.29],[.68,.29]]) b.tube([x,y+h*s,z], [x,y+(h+.06)*s,z], r*s+.012, IRON, r*s+.012, 9); };
function crate(b, x, z, s = .6, y = 0, ry = .2) {
  b.use('plankh').box(x, y+s/2, z, s, s, s, '#c09358', ry); b.use('plain');
  const c = Math.cos(ry), n = Math.sin(ry), h = s/2 + .015, P = (i, j) => [x + i*s*.46*c + h*n, y + s/2 + j*s*.46, z - i*s*.46*n + h*c];
  b.tube(P(-1,-1), P(1,1), .025, DARK, .025, 4); for (const j of [-1, 1]) { b.tube(P(-1,j), P(1,j), .025, DARK, .025, 4); b.tube(P(j,-1), P(j,1), .025, DARK, .025, 4); }
}
const sack = (b, x, z, y = 0) => { b.use('soil').blob(x, y+.25, z, .24, .28, .2, '#cdb083', .1); b.use('plain').tube([x,y+.5,z], [x+.03,y+.62,z], .07, '#b39767', .1, 5); };
function trough(b, x, z) { b.use('plankh'); b.box(x, .42, z+.2, 1.3, .3, .07, WOOD); b.box(x, .42, z-.2, 1.3, .3, .07, WOOD); for (const s of [-1, 1]) { b.box(x+s*.63, .42, z, .07, .3, .4, DARK); b.box(x+s*.5, .14, z, .09, .3, .46, DARK); } b.use('plain').box(x, .5, z, 1.2, .02, .34, '#5fa8c4'); }
function hitch(b, x, z, len = 1.8) { b.use('bark'); for (const s of [-1, 1]) b.tube([x+s*len/2,0,z], [x+s*len/2,.9,z], .08, '#7a5230', .07, 6); b.tube([x-len/2-.12,.82,z], [x+len/2+.12,.85,z], .06, '#8f6238', .055, 6); }
function lantern(b, x, y, z) { b.use('plain'); b.tube([x,y+.3,z], [x,y+.14,z], .012, IRON, .012, 4); b.tube([x,y+.14,z], [x,y+.2,z], .11, IRON, .03, 6); b.tube([x,y-.08,z], [x,y+.14,z], .07, '#ffd36a', .08, 6); b.tube([x,y-.13,z], [x,y-.08,z], .08, IRON, .08, 6); }
/* a pitched roof: eaves at height y, ridge along x (or along z), with gable walls in `wall` */
function gable(b, x, y, z, w, d, rise, col, o = {}) {
  const e = o.eave === undefined ? .25 : o.eave, alongZ = o.alongZ;
  const P = (u, h, v) => alongZ ? [x + v, y + h, z + u] : [x + u, y + h, z + v];
  const hw = (alongZ ? d : w) / 2 + e, run = (alongZ ? w : d) / 2, over = run + e, low = -rise * e / run;
  b.use(o.mat || 'shingle');
  for (const s of [-1, 1]) { b.quad(P(-hw, low, s*over), P(hw, low, s*over), P(hw, rise, 0), P(-hw, rise, 0), s > 0 ? col : shadeHex(col, .84)); }
  b.use('plain').tube(P(-hw, rise+.02, 0), P(hw, rise+.02, 0), .07, shadeHex(col, .6), .07, 5);
  for (const s of [-1, 1]) { const u = s * (hw - e); b.use(o.wallMat || 'plankv').tri(P(u, 0, -run), P(u, 0, run), P(u, rise, 0), o.wall || PALE); b.use('plankh'); for (const t of [-1, 1]) b.tube(P(s*hw, low, t*over), P(s*hw, rise, 0), .06, TRIMC, .06, 4); }
}
/* boards along the front of a porch, its posts, braces and lean-to roof */
function porch(b, w, roofCol, o = {}) {
  b.use('plankv').box(0, .13, 2.15, w+.3, .26, 1.45, '#a9784a'); b.use('plankh').box(0, .06, 2.95, w*.5, .12, .25, DARK);
  const y = o.y || 2.45;
  b.use('plankh'); for (const x of o.posts || [-w/2, -.95, .95, w/2]) { b.box(x, y/2+.12, 2.75, .14, y-.24, .14, o.post || WOOD); b.box(x, .34, 2.75, .2, .18, .2, DARK); for (const s of [-1, 1]) if (x + s*.4 > -w/2-.1 && x + s*.4 < w/2+.1) b.tube([x, y-.45, 2.75], [x+s*.38, y-.06, 2.75], .045, o.post || WOOD, .045, 4); }
  b.box(0, y, 2.78, w+.3, .16, .14, DARK);
  if (!o.noRoof) { b.use(o.roofMat || 'shingle').quad([-w/2-.25, y+.02, 3], [w/2+.25, y+.02, 3], [w/2+.25, y+.42, 1.4], [-w/2-.25, y+.42, 1.4], roofCol); b.use('plankh').box(0, y+.04, 3, w+.5, .09, .06, TRIMC); }
}
const cornice = (b, y, w, z = 1.33) => { b.use('plankh').box(0, y, z, w+.3, .14, .34, TRIMC); b.box(0, y+.11, z, w+.46, .09, .44, DARK); b.use('plain'); for (let x = -w/2+.2; x < w/2; x += .55) b.box(x, y-.14, z+.1, .1, .16, .16, DARK); };
function shell(b, mat, col, w, h, z = -.3, d = 3.4) { b.use(mat).box(0, h/2, z, w, h, d, col); b.use('stone').box(0, .17, z, w+.12, .34, d+.12, '#b9a58c'); b.use('plankv'); for (const x of [-w/2, w/2]) for (const s of [-1, 1]) b.box(x, h/2, z+s*d/2, .15, h, .15, TRIMC); }

/* ---------- the shops of the street ---------- */
const SHOPS = [['SALOON','#b05a34'],['SHOP','#4f8f84'],['MARKET','#dcb073'],['SALON','#a9587f'],['WINE MART','#8a3f52'],['BANK','#b0644a'],['BLACKSMITH','#8a6a50'],['GENERAL STORE','#b08a50'],['DOCTOR','#6f93ad'],['CLINIC','#e3c79c'],['NEWSPAPER','#9a9078'],['HOTEL','#b8503c'],['BATH HOUSE','#5f95a5'],['SHERIFF','#a8743c'],['JAIL','#a39a8c'],['POST OFFICE','#9a5a48'],['TRAIN STATION','#b0673c']];
/* each style returns where its name board goes: [height, depth, width] */
const STYLES = {
  /* two floors with a balcony */
  tall(b, col, name) {
    shell(b, 'plankh', col, 5, 4.5);
    porch(b, 5, '#8a4a30', { y: 2.4, noRoof: true }); b.use('plankv').box(0, 2.55, 2.1, 5.4, .14, 1.55, '#9a6a42');
    b.use('plankh'); for (let x = -2.6; x <= 2.61; x += 1.3) b.box(x, 3.05, 2.83, .1, .9, .1, TRIMC); b.box(0, 3.5, 2.83, 5.4, .09, .13, TRIMC); for (let x = -2.45; x < 2.5; x += .22) b.box(x, 3.02, 2.83, .05, .86, .05, TRIMC);
    for (const x of [-1.6, 0, 1.6]) pane(b, x, 3.45, 1.43, .75, 1.05, TRIMC, x ? '#3f5a3a' : null);
    for (const x of [-1.7, 1.7]) pane(b, x, 1.35, 1.43, 1.05, 1.15);
    if (name === 'SALOON') { b.use('plain').box(0, 1.1, 1.41, 1.3, 2.2, .04, '#1e120a'); b.use('plankv'); for (const s of [-1, 1]) { b.box(s*.33, 1.1, 1.52, .58, .95, .06, '#b0763f', s*.22); b.box(s*.66, 1.15, 1.46, .1, 2.3, .14, TRIMC); } b.box(0, 2.3, 1.46, 1.5, .14, .14, TRIMC); } else door(b, 0, 1.44, 1, 2.05);
    cornice(b, 4.6, 5); b.use('plankh').box(0, 5.15, 1.27, 4.3, .95, .18, shadeHex(col, .92)); cornice(b, 5.68, 3.6, 1.27);
    b.use('plankv').box(0, 4.55, -.45, 5, .14, 3.2, DARK);
    for (const x of [-2.2, 2.2]) lantern(b, x, 1.95, 2.75); barrel(b, -2.2, 2.3, .26); crate(b, 2.15, 2.25, .55, .26); hitch(b, -1.8, 3.35, 1.5);
    return [5.16, 1.39, 3.9];
  },
  /* one floor, stepped false front, striped awning */
  front(b, col, name, i) {
    shell(b, i % 2 ? 'plankv' : 'plankh', col, 5, 3.1);
    b.use(i % 2 ? 'plankv' : 'plankh').box(0, 3.65, 1.3, 5, 1.1, .22, col); b.box(0, 4.4, 1.3, 3, .42, .22, col); cornice(b, 3.12, 5); b.box(-2.05, 4.28, 1.3, 1, .12, .34, TRIMC); b.box(2.05, 4.28, 1.3, 1, .12, .34, TRIMC); cornice(b, 4.66, 2.8, 1.3);
    gable(b, 0, 3.1, -.5, 5, 3.2, .75, '#8a5540', { alongZ: true, wall: col, eave: .15 });
    porch(b, 5, i % 3 ? '#8a4a30' : '#6f6a5a', { y: 2.35 });
    if (i % 3 === 0) for (let k = 0; k < 10; k++) { const x = -2.6 + k*.52; b.use('plain').quad([x, 2.41, 3.02], [x+.52, 2.41, 3.02], [x+.52, 2.83, 1.42], [x, 2.83, 1.42], k % 2 ? '#e8ddc4' : '#b5433a'); b.tri([x, 2.41, 3.03], [x+.52, 2.41, 3.03], [x+.26, 2.2, 3.03], k % 2 ? '#e8ddc4' : '#b5433a'); }
    door(b, i % 2 ? .1 : -.1, 1.44, .95, 2.02, i % 2 ? '#4f6a4a' : DARK);
    for (const x of [-1.6, 1.65]) pane(b, x, 1.38, 1.43, 1.2, 1.15, TRIMC, i % 2 ? null : '#4a2f20');
    if (name === 'SHERIFF') { b.use('plain'); const P = (k, r) => [Math.sin(k/10*TAU)*r, 4.05 + Math.cos(k/10*TAU)*r, 1.46]; for (let k = 0; k < 10; k++) b.tri([0, 4.05, 1.46], P(k, k % 2 ? .12 : .3), P(k+1, k % 2 ? .3 : .12), '#ffd34a'); }
    if (name === 'DOCTOR') { b.use('plain').box(1.9, 2.0, 2.72, .45, .45, .06, '#f4efe0'); b.box(1.9, 2.0, 2.77, .3, .09, .02, '#c8362c'); b.box(1.9, 2.0, 2.77, .09, .3, .02, '#c8362c'); }
    if (name === 'WINE MART') { barrel(b, -2.15, 2.35, .26); barrel(b, -1.55, 2.4, .26); barrel(b, -1.85, 2.38, 1.1, .85); }
    else if (name === 'GENERAL STORE' || name === 'SHOP') { sack(b, -2.1, 2.3, .26); sack(b, -1.7, 2.45, .26); crate(b, 2.1, 2.25, .6, .26); crate(b, 2.1, 2.25, .42, .86, -.3); }
    else { barrel(b, -2.2, 2.3, .26); crate(b, 2.15, 2.3, .5, .26); }
    for (const x of [-.75, .8]) lantern(b, x, 1.95, 1.62);
    return [3.66, 1.44, 3.9];
  },
  /* brick, with a stone plinth and lintels */
  brick(b, col, name) {
    shell(b, 'brick', col, 5, 3.9, -.1, 3); cornice(b, 3.95, 5); b.use('brick').box(0, 4.45, 1.27, 3.4, .8, .22, col); cornice(b, 4.95, 3.2, 1.27); b.use('stone').box(0, 4.0, -.3, 4.9, .14, 2.8, '#8d8374');
    b.use('stone').box(0, .1, 1.75, 2.2, .2, .7, '#c3b49c');
    door(b, 0, 1.44, 1.05, 2.15, '#3f2a1c');
    for (const x of [-1.6, 1.6]) { pane(b, x, 1.5, 1.43, .95, 1.35, '#d9ccae'); b.use('stone').box(x, 2.33, 1.46, 1.3, .26, .12, '#c9bca2'); if (name === 'JAIL') { b.use('plain'); for (let k = -2; k <= 2; k++) b.tube([x+k*.19, .82, 1.55], [x+k*.19, 2.18, 1.55], .022, IRON, .022, 4); } }
    b.use('stone'); for (const x of [-2.45, -.82, .82, 2.45]) { b.tube([x, .34, 1.55], [x, 3.0, 1.55], .14, '#d9ccae', .12, 7); b.box(x, 3.06, 1.55, .38, .16, .38, '#e6dbc0'); b.box(x, .28, 1.55, .38, .14, .38, '#e6dbc0'); }
    b.box(0, 3.24, 1.5, 5.3, .22, .42, '#d9ccae');
    if (name === 'POST OFFICE') { b.use('plain').box(2.0, .75, 2.0, .42, .7, .36, '#3f5f8a'); b.tube([2.0, 1.1, 1.82], [2.0, 1.1, 2.18], .21, '#3f5f8a', .21, 8); b.box(2.0, .95, 2.2, .24, .05, .02, '#1e1e22'); hitch(b, -1.6, 2.6, 1.3); }
    else { barrel(b, -2.3, 2.1); hitch(b, 1.7, 2.6, 1.3); }
    return [4.45, 1.4, 3.1];
  },
  /* adobe with roof beams poking through */
  adobe(b, col) {
    b.use('adobe').box(0, 1.65, -.3, 5, 3.3, 3.4, col); b.box(0, 3.45, 1.24, 5.1, .4, .42, col); b.box(0, 3.8, 1.24, 2.4, .34, .42, col); for (const x of [-2.4, 2.4]) { b.box(x, 3.75, 1.24, .5, .35, .5, col); b.blob(x, 3.93, 1.24, .28, .2, .28, col, .08, 0); b.box(x, 1.2, 1.45, .45, 2.4, .25, shadeHex(col, .93)); }
    b.use('bark'); for (let x = -2; x < 2.1; x += .66) b.tube([x, 2.95, 1.2], [x, 2.93, 1.78], .09, '#8a5a36', .085, 6);
    porch(b, 4.6, '#c9713f', { y: 2.3, roofMat: 'straw', post: '#7a5230' });
    door(b, 0, 1.44, .9, 1.9, '#3f7f82'); for (const x of [-1.5, 1.5]) pane(b, x, 1.35, 1.43, .7, .85, '#3f7f82');
    for (const [x, s] of [[-2.15, 1], [2.1, .8]]) { b.use('adobe').tube([x, .26, 2.3], [x, .6*s+.26, 2.3], .18*s, '#c06a42', .26*s, 8); b.tube([x, .6*s+.26, 2.3], [x, .78*s+.26, 2.3], .26*s, '#c06a42', .13*s, 8); }
    b.use('plain'); for (let k = 0; k < 8; k++) b.blob(-.95, 2.02 - k*.11, 2.72, .06, .08, .06, '#c8362c', .1, 0);
    return [3.5, 1.47, 3.4];
  },
  /* the smithy: open front, forge and anvil */
  smithy(b, col) {
    b.use('plankv').box(0, 1.7, -1.5, 5, 3.4, 1, col); for (const x of [-2.4, 2.4]) b.box(x, 1.5, .2, .2, 3, 2.4, col);
    b.use('plankh'); for (const x of [-2.4, -.9, 2.4]) b.box(x, 1.55, 1.7, .2, 3.1, .2, DARK); b.box(0, 3.1, 1.7, 5.2, .24, .24, DARK);
    gable(b, 0, 3.2, .1, 5.2, 3.6, 1.15, '#9a7a68', { mat: 'metal', wall: col });
    b.use('soil').box(0, .02, .4, 4.8, .04, 2.8, '#8a6a4a');
    b.use('stone').box(-1.65, .55, -.3, 1.4, 1.1, 1, '#9a8a7a'); b.box(-1.65, 3, -.85, .65, 3.9, .55, '#8d7d6e'); b.box(-1.65, 5, -.85, .8, .18, .7, '#6f6258');
    b.use('plain').box(-1.65, 1.12, -.25, .9, .08, .6, '#2a1a12'); for (let k = 0; k < 14; k++) b.blob(-1.65+b.rnd(-.35,.35), 1.18, -.25+b.rnd(-.2,.2), .08, .06, .08, k % 3 ? '#ff6a1e' : '#ffd23f', .3, 0);
    b.use('bark').tube([.35, 0, .9], [.35, .5, .9], .3, '#7a5230', .26, 8); b.use('plain').box(.35, .6, .9, .28, .2, .26, IRON); b.box(.35, .76, .9, .75, .16, .34, '#5f6068'); b.tube([.72, .76, .9], [1.05, .78, .9], .09, '#5f6068', .01, 6);
    b.use('plain'); for (let k = 0; k < 6; k++) { const x = .9 + k*.24; b.tube([x, 2.5, -.98], [x, 1.7 + (k%2)*.3, -.98], .025, IRON, .025, 4); b.box(x, 1.7 + (k%2)*.3, -.97, .14, .12, .05, IRON); }
    for (const [x, y] of [[1.9, 1.0], [2.05, 1.95]]) for (let k = 0; k < 12; k++) { const a = k/12*TAU, c = (k+1)/12*TAU; b.tube([x+Math.cos(a)*.42, y+Math.sin(a)*.42, -.96], [x+Math.cos(c)*.42, y+Math.sin(c)*.42, -.96], .045, DARK, .045, 4); if (k % 2) b.tube([x, y, -.96], [x+Math.cos(a)*.42, y+Math.sin(a)*.42, -.96], .022, WOOD, .022, 4); }
    barrel(b, 1.55, 1.3);
    return [3.72, 1.95, 3.2];
  },
  /* the station: raised platform, deep canopy, clock */
  station(b, col) {
    shell(b, 'plankv', col, 5, 3, -.6, 2.6); gable(b, 0, 3, -.6, 5, 2.6, 1.2, '#7a4a3c', { wall: col, eave: .45 });
    porch(b, 5.2, '#5f6a70', { y: 2.5, posts: [-2.6, 0, 2.6], post: '#3f5a4a', roofMat: 'metal' });
    door(b, -1.4, .75, .9, 2, '#3f5a4a'); for (const x of [.1, 1.5]) pane(b, x, 1.45, .73, .85, 1.05, TRIMC);
    b.use('plankh').box(1.1, .66, 1.3, 1.7, .08, .42, WOOD); b.box(1.1, .98, 1.08, 1.7, .36, .07, WOOD); for (const x of [.35, 1.85]) b.box(x, .45, 1.3, .08, .4, .4, DARK);
    crate(b, -2.2, 2.2, .55, .26); crate(b, -2.15, 2.15, .4, .81, -.4); b.use('plankh').box(-1.55, .46, 2.3, .55, .4, .34, '#7a3f30', .3); sack(b, 2.3, 1.9, .26);
    b.use('plain').tube([0, 3.45, .72], [0, 3.45, .84], .36, TRIMC, .36, 12); b.tube([0, 3.45, .84], [0, 3.45, .86], .3, '#fbf6e8', .3, 12); b.box(0, 3.55, .88, .04, .22, .02, '#2a1a12'); b.box(.07, 3.45, .88, .15, .04, .02, '#2a1a12');
    lantern(b, -1.3, 2.05, 2.6); lantern(b, 1.3, 2.05, 2.6);
    return [2.82, 3.05, 3.4];
  }
};
const STYLE_OF = { SALOON: 'tall', HOTEL: 'tall', 'BATH HOUSE': 'tall', NEWSPAPER: 'tall', BANK: 'brick', JAIL: 'brick', 'POST OFFICE': 'brick', CLINIC: 'adobe', MARKET: 'adobe', BLACKSMITH: 'smithy', 'TRAIN STATION': 'station' };
const BOARD = {};
function shop(i) {
  const [name, col] = SHOPS[i], g = new THREE.Group(), style = STYLE_OF[name] || 'front';
  g.add(tprop('shop' + i, b => { BOARD[i] = STYLES[style](b, col, name, i); }));
  const [y, z, w] = BOARD[i];
  g.add(at(sign(name, w, .66), 0, y, z + .02));
  return g;
}

/* ---------- landmarks ---------- */
function mine(b, ore) {
  b.use('rock'); for (const [x, y, z, rx, ry, rz, c] of [[-1.7,.8,-.7,1.6,1.7,1.4,'#b9764c'],[1.7,1,-.8,1.7,2,1.4,'#c4824f'],[0,2.5,-1.1,2.1,1.3,1.4,'#a86844'],[-2.6,.3,.5,.8,.7,.8,'#a86844'],[2.7,.4,.3,.9,.8,.8,'#b9764c']]) b.blob(x, y, z, rx, ry, rz, c, .2);
  b.use('plain').box(0, 1, .65, 1.9, 2, .1, '#120a06'); b.use('plankv'); for (const x of [-1, 1]) b.box(x, 1.1, .85, .22, 2.2, .22, WOOD); b.use('plankh').box(0, 2.3, .85, 2.6, .26, .28, DARK); for (const s of [-1, 1]) b.tube([s*.95, 1.75, .95], [s*.55, 2.2, .95], .06, WOOD, .06, 4);
  lantern(b, -.7, 1.85, 1.05);
  b.use('plankh'); for (let z = .9; z < 3; z += .35) b.box(0, .03, z, .95, .05, .14, DARK); b.use('plain'); for (const x of [-.3, .3]) b.box(x, .08, 1.9, .07, .06, 2.3, '#8a8f98');
  b.use('metal'); for (const s of [-1, 1]) { b.quad([-.35, .28, 1.9+s*.3], [.35, .28, 1.9+s*.3], [.52, .72, 1.9+s*.42], [-.52, .72, 1.9+s*.42], '#8a7a70'); b.quad([s*.35, .28, 1.6], [s*.35, .28, 2.2], [s*.52, .72, 2.32], [s*.52, .72, 1.48], '#766860'); }
  b.use('plain'); for (const x of [-.34, .34]) for (const z of [1.65, 2.15]) b.tube([x-.05, .2, z], [x+.05, .2, z], .14, IRON, .14, 8);
  for (let k = 0; k < 16; k++) b.blob(b.rnd(-.38, .38), b.rnd(.68, .88), 1.9+b.rnd(-.3, .3), .13, .11, .13, ore, .3, 0);
  for (let k = 0; k < 9; k++) b.blob(1.5+b.rnd(-.4, .4), b.rnd(.05, .3), 1.6+b.rnd(-.4, .4), .16, .13, .16, k % 3 ? '#8d6a52' : ore, .3, 0);
  b.use('plankv').tube([-1.6, 0, 1.6], [-1.25, 1.2, 1.2], .035, WOOD, .035, 5); b.use('plain').tube([-1.55, 1.1, 1.25], [-.95, 1.25, 1.15], .05, IRON, .02, 5);
}
function chicken(b, x, z, turn = 1) {
  b.use('fur').blob(x, .26, z, .15, .16, .22, '#f4ead2', .08); b.blob(x, .34, z-.2*turn, .06, .15, .08, '#e2d2ae', .2, 0); b.blob(x, .48, z+.17*turn, .09, .1, .09, '#fbf4e2', .05, 0);
  b.use('plain').box(x, .6, z+.17*turn, .03, .08, .11, '#d93a2a'); b.tube([x, .47, z+.25*turn], [x, .45, z+.36*turn], .032, '#f0a020', .004, 4); for (const s of [-1, 1]) { b.tube([x+s*.06, 0, z], [x+s*.06, .13, z], .018, '#e8992a', .018, 4); b.box(x+s*.07, .49, z+.22*turn, .02, .025, .025, '#1a100a'); }
}
const PLACES = [
  () => tprop('watertower', b => {
    b.use('bark'); for (const x of [-1.15, 1.15]) for (const z of [-1.15, 1.15]) b.tube([x, 0, z], [x*.72, 3.6, z*.72], .12, '#8a5a36', .1, 6);
    b.use('plankh'); for (const [y, s] of [[1.2, 1.04], [2.5, .91]]) for (const t of [-1, 1]) { b.box(0, y, t*s, s*2.1, .1, .08, DARK); b.box(t*s, y, 0, .08, .1, s*2.1, DARK); b.tube([-s, y, t*s], [s*.9, y+1.1, t*s*.9], .04, WOOD, .04, 4); }
    b.use('plankv').box(0, 3.66, 0, 2.6, .14, 2.6, DARK); b.tube([0, 3.72, 0], [0, 5.7, 0], 1.3, '#b97a44', 1.24, 14);
    b.use('metal'); for (const y of [3.95, 4.7, 5.45]) b.tube([0, y, 0], [0, y+.08, 0], 1.33, '#6f6a68', 1.33, 14);
    b.use('shingle').tube([0, 5.7, 0], [0, 6.55, 0], 1.55, '#8a4a30', .06, 14); b.use('plain').blob(0, 6.62, 0, .1, .13, .1, IRON, 0, 0);
    for (const x of [-.22, .22]) b.tube([x, 0, 1.4], [x, 3.7, 1.05], .03, DARK, .03, 4); for (let y = .35; y < 3.7; y += .36) b.tube([-.22, y, 1.4-y*.095], [.22, y, 1.4-y*.095], .025, WOOD, .025, 4);
    b.use('metal').tube([1.2, 4, .4], [2, 3.4, .7], .1, '#8a8f98', .08, 6); barrel(b, -1.8, 1); }),
  () => group(tprop('church', b => {
    shell(b, 'plankh', '#e9e2d2', 3.6, 3.2, 0, 3.4); gable(b, 0, 3.2, 0, 3.6, 3.4, 1.45, '#8f4a38', { alongZ: true, wall: '#e9e2d2', wallMat: 'plankh', eave: .2 });
    b.use('plankh').box(0, 4.45, 1.2, 1.25, 1.5, 1.15, '#ded5c2'); for (const x of [-.55, .55]) for (const z of [.7, 1.7]) b.box(x, 5.55, z, .14, .8, .14, TRIMC); b.box(0, 5.98, 1.2, 1.35, .12, 1.25, TRIMC);
    b.use('plain').tube([0, 5.75, 1.2], [0, 5.4, 1.2], .1, '#c99a3a', .3, 9); b.use('shingle').tube([0, 6.04, 1.2], [0, 7.3, 1.2], .9, '#8f4a38', .02, 4); b.use('plain').box(0, 7.55, 1.2, .08, .65, .08, '#d9b25a'); b.box(0, 7.65, 1.2, .38, .08, .08, '#d9b25a');
    door(b, 0, 1.73, 1.05, 1.85, '#6a3a24');
    for (const x of [-1.25, 1.25]) { pane(b, x, 1.6, 1.73, .5, 1.25, '#8a6a4a'); b.use('plain').tri([x-.3, 2.26, 1.78], [x+.3, 2.26, 1.78], [x, 2.72, 1.78], GLASS); }
    for (let k = 0; k < 12; k++) { const a = k/12*TAU, c = (k+1)/12*TAU; b.use('plain').tri([0, 3.6, 1.82], [Math.cos(a)*.34, 3.6+Math.sin(a)*.34, 1.82], [Math.cos(c)*.34, 3.6+Math.sin(c)*.34, 1.82], k % 3 === 0 ? '#e8b23a' : k % 3 === 1 ? '#3f6a9a' : '#b5433a'); }
    b.use('stone').box(0, .09, 2.1, 1.7, .18, .7, '#c3b49c'); }), at(sign('CHURCH', 1.7, .42), 0, 2.45, 1.83)),
  () => group(tprop('chapel', b => {
    b.use('adobe').box(0, 1.35, 0, 3.2, 2.7, 2.8, '#ead2a4'); for (const [w, y] of [[2.5, 2.95], [1.8, 3.45], [1.1, 3.95]]) b.box(0, y, 1.2, w, .52, .45, '#ead2a4'); b.blob(0, 4.25, 1.2, .55, .28, .24, '#ead2a4', .04);
    for (const x of [-1.6, 1.6]) { b.box(x, 1.5, 1.35, .42, 3, .4, '#d9bc8a'); b.blob(x, 3.08, 1.35, .25, .2, .25, '#d9bc8a', .05, 0); }
    b.use('plain').box(0, 3.45, 1.44, .55, .62, .04, '#2a1a12'); b.tube([0, 3.66, 1.5], [0, 3.34, 1.5], .08, '#c99a3a', .2, 8); b.box(0, 4.75, 1.2, .07, .6, .07, DARK); b.box(0, 4.85, 1.2, .34, .07, .07, DARK);
    door(b, 0, 1.43, .85, 1.55, '#7a4a2a'); for (let k = 0; k < 8; k++) { const a = k/8*PI, c = (k+1)/8*PI; b.use('stone').tube([Math.cos(a)*.56, 1.62+Math.sin(a)*.5, 1.45], [Math.cos(c)*.56, 1.62+Math.sin(c)*.5, 1.45], .09, '#c3a57c', .09, 5); }
    for (const x of [-1, 1]) pane(b, x, 1.4, 1.43, .34, .6, '#8a6a4a'); b.use('bark'); for (let x = -1.3; x < 1.4; x += .52) b.tube([x, 2.55, 1.3], [x, 2.55, 1.62], .06, '#8a5a36', .06, 5); }), at(sign('CHAPEL', 1.5, .4), 0, 2.88, 1.45)),
  () => group(tprop('sawmill', b => {
    b.use('plankv'); for (const x of [-2.2, 2.2]) for (const z of [-1.3, 1.3]) b.box(x, 1.35, z, .24, 2.7, .24, WOOD); b.use('plankh'); for (const z of [-1.3, 1.3]) b.box(0, 2.75, z, 4.9, .22, .22, DARK);
    gable(b, 0, 2.85, 0, 4.8, 3, 1, '#a88a78', { mat: 'metal', wall: '#a9784a' }); b.use('plankh').box(0, .75, .45, 2.8, .16, .8, '#a9784a'); for (const x of [-1.25, 1.25]) b.box(x, .34, .45, .14, .68, .7, DARK);
    b.use('plain'); for (let k = 0; k < 20; k++) { const a = k/20*TAU, c = (k+1)/20*TAU, P = (t, r) => [Math.cos(t)*r, 1.05+Math.sin(t)*r, .5]; b.tri([0, 1.05, .5], P(a, .66), P(c, .66), k % 2 ? '#aeb4bc' : '#c3c9d0'); b.tri(P(a, .66), P(c, .66), P(a+.08, .8), '#8f96a0'); } b.tube([0, 1.05, .46], [0, 1.05, .56], .12, IRON, .12, 8);
    b.use('bark'); for (const [x, y, z] of [[0,.24,-.9],[0,.24,-.42],[0,.62,-.66]]) { b.tube([x-1.8, y, z], [x+1.8, y, z], .24, '#9a6a43', .24, 9); b.use('plain'); for (const s of [-1, 1]) b.tube([s*1.8, y, z], [s*1.82, y, z], .2, '#e0b57a', .2, 9); b.use('bark'); }
    b.use('plankh'); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) b.box(2.2 + (k%2)*.05, .08+k*.16, .5+j*.28, 1.1, .11, .22, '#dcae72'); b.use('soil').blob(-1.4, .06, 1.1, .7, .28, .55, '#e0b980', .25); }), at(sign('SAWMILL', 2.1, .46), 0, 2.72, 1.46)),
  () => group(tprop('mine_g', b => mine(b, '#ffc629')), at(sign('GOLD MINE', 2.2, .52), 0, 2.85, 1.15)),
  () => group(tprop('mine_s', b => mine(b, '#e4e9f0')), at(sign('SILVER MINE', 2.2, .52), 0, 2.85, 1.15)),
  () => tprop('barn', b => {
    const R = '#c04434'; shell(b, 'plankv', R, 4.6, 3.3, 0, 3.6);
    const P = [[-2.55, 3.15], [-1.55, 4.55], [0, 5.15], [1.55, 4.55], [2.55, 3.15]];
    for (let k = 0; k < 4; k++) { b.use('shingle').quad([P[k][0], P[k][1], 2.05], [P[k+1][0], P[k+1][1], 2.05], [P[k+1][0], P[k+1][1], -2.05], [P[k][0], P[k][1], -2.05], k % 2 ? '#8a5f50' : '#74503f'); b.use('plankh').tube([P[k][0], P[k][1], 2.05], [P[k+1][0], P[k+1][1], 2.05], .08, TRIMC, .08, 4); }
    b.use('plankv'); for (const z of [1.8, -1.8]) { b.tri([-2.3, 3.3, z], [2.3, 3.3, z], [1.45, 4.5, z], R); b.tri([-2.3, 3.3, z], [1.45, 4.5, z], [-1.45, 4.5, z], R); b.tri([-1.45, 4.5, z], [1.45, 4.5, z], [0, 5.08, z], R); }
    for (const s of [-1, 1]) { b.use('plankv').box(s*.56, 1.25, 1.84, 1.08, 2.4, .06, '#9a3226'); b.use('plain'); const x = s*.56; for (const t of [-.5, .5]) { b.tube([x-.5, 1.25+t*2.35, 1.9], [x+.5, 1.25+t*2.35, 1.9], .045, TRIMC, .045, 4); b.tube([x+t*1.02, .08, 1.9], [x+t*1.02, 2.42, 1.9], .045, TRIMC, .045, 4); } b.tube([x-.5, .1, 1.9], [x+.5, 2.4, 1.9], .045, TRIMC, .045, 4); b.tube([x+.5, .1, 1.9], [x-.5, 2.4, 1.9], .045, TRIMC, .045, 4); }
    b.use('plain').box(0, 3.55, 1.84, .95, .85, .04, '#2a160c'); b.use('plankh'); for (const y of [3.1, 4.0]) b.box(0, y, 1.88, 1.1, .1, .08, TRIMC); b.use('straw'); b.blob(0, 3.28, 1.86, .42, .22, .16, '#eec855', .3);
    b.use('plankh').tube([0, 4.95, 1.8], [0, 4.95, 2.45], .06, DARK, .06, 4); b.use('plain').tube([0, 4.95, 2.35], [0, 4.3, 2.35], .02, '#d9c28a', .02, 4);
    b.use('straw'); b.box(2.0, .28, 2.3, .9, .55, .55, '#e6bc48', .3); b.box(2.1, .8, 2.25, .8, .48, .5, '#eec855', -.15); crate(b, -2.1, 2.25, .55); }),
  () => tprop('cabin', b => {
    b.use('bark'); for (let k = 0; k < 8; k++) { const y = .18+k*.3; for (const z of [-1.3, 1.3]) b.tube([-2.15, y, z], [2.15, y, z], .17, k % 2 ? '#9a6a40' : '#ab7a4c', .17, 7); for (const x of [-1.85, 1.85]) b.tube([x, y+.14, -1.55], [x, y+.14, 1.55], .16, k % 2 ? '#a57446' : '#90623a', .16, 7);
      b.use('plain'); for (const x of [-2.15, 2.15]) for (const z of [-1.3, 1.3]) b.tube([x, y, z], [x*1.008, y, z], .14, '#dcae72', .14, 7); b.use('bark'); }
    gable(b, 0, 2.5, 0, 4, 2.9, 1.25, '#8a6a4a', { wall: '#a9784a', eave: .35 });
    door(b, -.7, 1.5, .8, 1.65); pane(b, .85, 1.35, 1.5, .75, .7, TRIMC, '#4a6a4a');
    b.use('stone').box(2.15, 2, -.3, .7, 4, .8, '#a99c8c'); b.box(2.15, 4.05, -.3, .85, .16, .95, '#857a6c'); b.box(2.15, .5, -.3, .9, 1, 1.05, '#b4a696');
    b.use('plankv').box(0, .08, 1.95, 3.6, .16, .8, '#a9784a'); barrel(b, 1.75, 1.95, .16); b.use('bark'); for (const [x, y] of [[-2.35,.12],[-2.35,.36],[-2.35,.6]]) b.tube([x, y, .2], [x, y, 1.1], .12, '#8a5a32', .12, 6); }),
  () => group(tprop('bunk', b => {
    shell(b, 'plankv', '#b98a5a', 5.4, 2.3, 0, 2.8); gable(b, 0, 2.3, 0, 5.4, 2.8, 1.1, '#8a6a52', { wall: '#b98a5a', eave: .3 });
    for (const x of [-1.95, -.95, .95, 1.95]) pane(b, x, 1.3, 1.43, .58, .65, TRIMC); door(b, 0, 1.44, .75, 1.7);
    b.use('metal').tube([1.6, 2.8, -.5], [1.6, 4, -.5], .14, '#6f6a68', .14, 7); b.tube([1.6, 4, -.5], [1.6, 4.15, -.5], .24, '#6f6a68', .06, 7);
    b.use('plankh').box(-1.8, .35, 1.85, 1.3, .08, .4, WOOD); for (const x of [-2.35, -1.25]) b.box(x, .17, 1.85, .08, .34, .34, DARK); barrel(b, 2.4, 1.8); }), at(sign('BUNKHOUSE', 1.9, .42), 0, 2.12, 1.52)),
  () => { const g = new THREE.Group();
    g.add(tprop('windmill', b => { b.use('plankv'); for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube([x, 0, z], [x*.16, 5, z*.16], .08, '#9a6a42', .06, 5);
      for (const [y, t] of [[.3, 0], [1.8, 1], [3.3, 2]]) { const s = 1 - y/6, s2 = 1 - (y+1.5)/6; for (const k of [-1, 1]) { b.tube([-s, y, k*s], [s2, y+1.5, k*s2], .028, DARK, .028, 4); b.tube([s, y, k*s], [-s2, y+1.5, k*s2], .028, DARK, .028, 4); b.tube([k*s, y, -s], [k*s2, y+1.5, s2], .028, DARK, .028, 4); b.tube([-s, y, k*s], [s, y, k*s], .045, WOOD, .045, 4); b.tube([k*s, y, -s], [k*s, y, s], .045, WOOD, .045, 4); } }
      b.use('plankh').box(0, 4.75, 0, .9, .1, .9, DARK); b.use('metal').box(0, 5.1, 0, .36, .32, .55, '#7a7f88'); b.tube([0, 5.1, -.2], [0, 5.15, -1.2], .025, IRON, .025, 4); b.quad([0, 4.85, -.9], [0, 5.4, -1.05], [0, 5.45, -1.6], [0, 4.85, -1.5], '#b5433a');
      b.tube([1.55, 0, .6], [1.55, .7, .6], .7, '#9aa0a8', .7, 12); b.use('plain').tube([1.55, .66, .6], [1.55, .68, .6], .62, '#5fa8c4', .62, 12); trough(b, -1.6, 1.1); }));
    const r = tprop('blades', b => { b.use('metal'); for (let i = 0; i < 12; i++) { const a = i/12*TAU, P = (t, q) => [Math.cos(t)*q, Math.sin(t)*q, q*.05]; b.quad(P(a-.06,.35), P(a-.19,1.5), P(a+.19,1.5), P(a+.06,.35), i % 2 ? '#c9ced6' : '#e4e9f0'); b.tube([0,0,0], P(a,1.5), .018, IRON, .018, 3); b.tube(P(a,1.05), P(a+TAU/12,1.05), .016, IRON, .016, 3); } b.use('plain').tube([0,0,-.05], [0,0,.16], .14, '#b5433a', .08, 8); });
    r.position.set(0, 5.1, .35); g.add(r); g.userData.spin = r; return g; },
  () => tprop('silo', b => { b.use('stone').tube([0,0,0], [0,.5,0], 1.35, '#b4a696', 1.35, 14); b.use('metal').tube([0,.5,0], [0,4.6,0], 1.22, '#d0c4ae', 1.22, 16); b.use('plain'); for (const y of [1.4, 2.5, 3.6, 4.55]) b.tube([0,y,0], [0,y+.09,0], 1.26, '#7a6a58', 1.26, 16);
    b.use('shingle').tube([0,4.62,0], [0,5.25,0], 1.34, '#9a4a36', .85, 16); b.tube([0,5.25,0], [0,5.6,0], .85, '#9a4a36', .1, 16); b.use('plain').blob(0, 5.68, 0, .12, .16, .12, IRON, 0, 0); door(b, 0, 1.3, .75, 1.35); for (const x of [-.18, .18]) b.use('plain').tube([x+.75, .5, 1.02], [x+.75, 4.6, 1.02], .025, IRON, .025, 4); for (let y = .7; y < 4.6; y += .34) b.tube([.57, y, 1.02], [.93, y, 1.02], .02, IRON, .02, 4);
    sack(b, -1.2, 1.1); sack(b, -.85, 1.45); barrel(b, -1.75, .6); }),
  () => tprop('coop', b => { b.use('bark'); for (const x of [-.9, .9]) for (const z of [-.55, .55]) b.tube([x,0,z], [x,.55,z], .07, '#7a5230', .07, 5); b.use('plankv').box(0, 1.05, 0, 2.1, 1, 1.35, '#d9a85a'); gable(b, 0, 1.55, 0, 2.1, 1.35, .65, '#a0503a', { wall: '#d9a85a', eave: .22 });
    b.use('plain').box(-.45, .9, .69, .42, .52, .03, '#2a160c'); for (const x of [.35, .7]) pane(b, x, 1.15, .69, .24, .28); b.use('plankh').quad([-.65,.55,.7], [-.25,.55,.7], [-.25,0,1.6], [-.65,0,1.6], '#a9784a'); for (let k = 1; k < 5; k++) b.tube([-.65, .55-k*.11, .7+k*.18], [-.25, .55-k*.11, .7+k*.18], .022, DARK, .022, 4);
    b.use('straw').blob(1.15, .06, .6, .5, .12, .4, '#e6bc48', .3); chicken(b, 1.3, 1.25); chicken(b, .5, 1.75, -1); chicken(b, -1.4, 1.05); }),
  () => tprop('outhouse', b => { shell(b, 'plankv', '#ab7a4e', 1.3, 2.3, 0, 1.3); b.use('shingle').quad([-.85,2.6,.85], [.85,2.3,.85], [.85,2.3,-.85], [-.85,2.6,-.85], '#7a5a46'); b.use('plankh').tri([-.65,2.3,.66], [.65,2.3,.66], [-.65,2.53,.66], '#ab7a4e');
    door(b, 0, .67, .76, 1.85, '#8a5c36'); b.use('plain'); for (let k = 0; k < 10; k++) { const a = k/10*TAU, c = (k+1)/10*TAU; if (k !== 2) b.tri([0,1.55,.78], [Math.cos(a)*.11,1.55+Math.sin(a)*.13,.78], [Math.cos(c)*.11,1.55+Math.sin(c)*.13,.78], '#24140a'); } barrel(b, 1.05, .1, 0, .8); })
];

/* ---------- farms ---------- */
const bed = (b, col) => { b.use('soil').box(0, .04, 0, 5, .08, 4, col); b.use('bark'); for (const x of [-2.55, 2.55]) for (const z of [-2.05, 2.05]) b.tube([x,0,z], [x,.45,z], .05, '#8a5a36', .045, 5); };
/* a long leaf bent over in two pieces */
const blade = (b, x, y, z, a, len, rise, col) => { const c = Math.cos(a), s = Math.sin(a), m = [x+c*len*.55, y+rise, z+s*len*.55], e = [x+c*len, y+rise*.35, z+s*len], w = .06; b.tri([x, y, z], [m[0]-s*w, m[1], m[2]+c*w], [m[0]+s*w, m[1], m[2]-c*w], col); b.tri([m[0]-s*w, m[1], m[2]+c*w], e, [m[0]+s*w, m[1], m[2]-c*w], col); };
const FARMS = [
  () => tprop('corn', b => { bed(b, '#9a6a44'); for (let x = -2.1; x < 2.3; x += .68) for (let z = -1.6; z < 1.8; z += .7) { const h = b.rnd(1.3, 1.7), px = x + b.rnd(-.08, .08); b.use('plain').tube([px,0,z], [px,h,z], .035, '#6fa63e', .02, 5); b.use('leaves'); for (let k = 0; k < 5; k++) blade(b, px, .25+k*h*.15, z, k*2.4+x*3, b.rnd(.35, .5), .25, k % 2 ? '#7fbf4a' : '#66a83c');
      b.use('plain').tube([px+.04, h*.55, z], [px+.13, h*.55+.26, z], .065, '#ffd23f', .025, 6); for (const s of [-1,1]) b.tri([px,h,z], [px+s*.12,h+.22,z+.04], [px+s*.03,h+.02,z], '#e0c060'); } }),
  () => tprop('wheat', b => { bed(b, '#c29a55'); b.use('straw'); for (let i = 0; i < 170; i++) { const x = b.rnd(-2.35, 2.35), z = b.rnd(-1.85, 1.85), h = b.rnd(.6, .95), lx = b.rnd(-.1, .1); for (const [dx,dz] of [[.045,0],[0,.045]]) b.tri([x-dx,0,z-dz], [x+dx,0,z+dz], [x+lx,h,z], '#e8bc48'); b.blob(x+lx, h+.05, z, .035, .11, .035, '#f4d468', .1, 0); }
    b.use('plankv').tube([0,0,0], [0,1.5,0], .05, WOOD, .05, 5); b.tube([-.55,1.15,0], [.55,1.15,0], .04, WOOD, .04, 5); b.use('soil').blob(0, 1.08, 0, .24, .34, .16, '#5f7fae', .12); b.blob(0, 1.56, 0, .17, .18, .16, '#e2c48a', .08); b.use('straw').tube([0,1.68,0], [0,1.72,0], .34, '#d9ab3a', .34, 10); b.tube([0,1.72,0], [0,1.96,0], .18, '#d9ab3a', .05, 8); for (const s of [-1,1]) for (let k = 0; k < 5; k++) b.tri([s*.55,1.17,0], [s*.55,1.12,0], [s*(.72+k*.02),.98+k*.07,(k-2)*.04], '#e8c04f'); }),
  () => tprop('veg', b => { bed(b, '#8a5a3a'); for (let z = -1.35; z < 1.5; z += .9) { b.use('soil').tube([-2.2,.08,z], [2.2,.08,z], .2, '#7a4a2c', .2, 6); for (let x = -1.9; x < 2.1; x += .62) { const k = Math.round(x*5 + z*3 + 40) % 3;
      if (k === 0) { b.use('leaves').blob(x,.34,z,.24,.2,.24,'#8fc456',.2); b.blob(x,.44,z,.14,.14,.14,'#b4dc78',.1,0); }
      else if (k === 1) { b.use('leaves'); for (let j = 0; j < 6; j++) blade(b, x, .24, z, j*1.05+x, .28, .22, '#4f9a3f'); b.use('plain').tube([x,.3,z], [x,.2,z], .08, '#ff8a1e', .05, 6); }
      else { b.use('leaves').blob(x,.4,z,.22,.24,.22,'#4f9440',.25); b.use('plain'); for (let j = 0; j < 4; j++) b.blob(x+Math.cos(j*1.7)*.2, .36+j*.05, z+Math.sin(j*1.7)*.2, .065, .065, .065, '#e23b2a', 0, 0); } } }
    b.use('plankv').tube([2.2,0,1.75], [2.05,1.2,1.7], .03, WOOD, .03, 4); b.use('plain').box(2.04,1.24,1.7,.34,.07,.09,IRON); }),
  () => tprop('hay', b => { b.use('straw'); for (const [x,z,s] of [[-1.3,0,1],[1.0,.7,.82]]) { b.tube([x,0,z], [x,.8*s,z], 1.0*s, '#e6bc48', 1.06*s, 11); b.tube([x,.8*s,z], [x,1.4*s,z], 1.06*s, '#f0cb5a', .6*s, 11); b.tube([x,1.4*s,z], [x,1.95*s,z], .6*s, '#eec855', .04, 11); b.use('plain').tube([x,1.9*s,z], [x,2.2*s,z], .03, DARK, .02, 4); b.use('straw'); }
    for (const [x,y,z,r] of [[.5,.24,-1.3,.2],[1.6,.24,-1.1,-.15],[1.05,.7,-1.2,.05]]) { b.box(x,y,z,.95,.47,.55,'#e2b846',r); b.use('plain'); for (const t of [-.24,.24]) b.box(x+Math.cos(r)*t, y, z-Math.sin(r)*t, .04, .49, .57, '#8a6a30', r); b.use('straw'); }
    for (let i = 0; i < 40; i++) { const x = b.rnd(-2.6, 2.4), z = b.rnd(-1.8, 1.8), a = b.rnd(0, TAU); b.tri([x,.01,z], [x+Math.cos(a)*.3,.02,z+Math.sin(a)*.3], [x+.03,.05,z], '#f0cb5a'); }
    b.use('plankv').tube([2.2,0,-.2], [1.7,1.8,-.2], .035, WOOD, .035, 5); b.use('plain'); for (const d of [-.1,0,.1]) b.tube([1.7,1.8,-.2], [1.6+d*.4,2.12,-.2+d], .018, IRON, .006, 4); }),
  () => tprop('orchard', b => { b.use('soil').box(0,.02,0,5,.04,4,'#a9885a'); for (const x of [-1.5,1.5]) for (const z of [-1.2,1.2]) { b.use('bark').tube([x,0,z], [x+.08,1.1,z], .16, '#8a5a36', .11, 7); for (const [dx,dz] of [[.5,.1],[-.45,.2],[0,-.5]]) b.tube([x+.07,.95,z], [x+dx,1.7,z+dz], .08, '#8a5a36', .04, 5);
      b.use('leaves'); b.blob(x,2.1,z,.9,.72,.9,'#5fa846',.2); b.blob(x+.4,1.75,z+.3,.55,.45,.55,'#4f9a3c',.2); b.blob(x-.45,1.8,z-.2,.55,.46,.55,'#70b852',.2);
      b.use('plain'); for (let i = 0; i < 11; i++) { const a = i*2.4, q = .86; b.blob(x+Math.cos(a)*q, 1.75+(i%4)*.18, z+Math.sin(a)*q, .085, .085, .085, x > 0 ? '#ff9a1e' : '#e23b2a', 0, 0); } }
    crate(b, 0, 1.4, .55); b.use('plain'); for (let i = 0; i < 6; i++) b.blob(b.rnd(-.18,.18), .62, 1.4+b.rnd(-.18,.18), .085, .085, .085, '#e23b2a', 0, 0); b.use('plankv').tube([-.5,0,-.2], [-.95,2,-1], .03, WOOD, .03, 4); b.tube([-.1,0,-.2], [-.75,2,-1], .03, WOOD, .03, 4); for (let k = 1; k < 6; k++) b.tube([-.5-k*.075,k*.33,-.2-k*.133], [-.1-k*.11,k*.33,-.2-k*.133], .022, WOOD, .022, 4); }),
  () => tprop('pumpkin', b => { bed(b, '#8a6040'); for (let i = 0; i < 11; i++) { const x = -2 + (i%4)*1.3 + b.rnd(-.3,.3), z = -1.4 + (i/4|0)*1.3 + b.rnd(-.3,.3), s = b.rnd(.2,.42); b.use('plain'); for (let k = 0; k < 6; k++) { const a = k/6*TAU; b.blob(x+Math.cos(a)*s*.42, s*.72, z+Math.sin(a)*s*.42, s*.66, s*.72, s*.66, k % 2 ? '#f07a18' : '#fa8c22', .02); } b.tube([x,s*1.35,z], [x+.06,s*1.35+.17,z], .045, '#5f7a2a', .03, 5);
      b.use('leaves'); for (let k = 0; k < 4; k++) blade(b, x, .1, z, k*1.7+i, b.rnd(.45,.65), .2, '#5f9a3a'); } })
];

/* ---------- pens, fences, carts, posters ---------- */
const PEN_ANIMALS = ['cow','cow','pig','mule','donkey','sheep','dog','longhorn'];
/* a split-rail panel between two posts */
function rails(b, a, c, n = 1) {
  const P = (t, y) => [a[0]+(c[0]-a[0])*t, y, a[1]+(c[1]-a[1])*t];
  b.use('bark'); for (let i = 0; i <= n; i++) { const p = P(i/n, 0), h = b.rnd(.9, 1.02); b.tube(p, [p[0]+b.rnd(-.03,.03), h, p[2]], .085, '#9a6a42', .07, 6); b.use('plain').tube([p[0], h, p[2]], [p[0], h+.02, p[2]], .065, '#d9aa72', .05, 6); b.use('bark'); }
  b.use('plankh'); for (let i = 0; i < n; i++) for (const y of [.4, .72]) b.tube(P(i/n, y+b.rnd(-.05,.05)), P((i+1)/n, y+b.rnd(-.05,.05)), .048, '#b5804c', .042, 5);
}
function pen() {
  const g = new THREE.Group(), kind = pick(PEN_ANIMALS.concat('horse', 'chicken'));
  g.add(tprop('penfence', b => { rails(b, [-2.6,2], [2.6,2], 3); rails(b, [-2.6,-2], [2.6,-2], 3); rails(b, [-2.6,-2], [-2.6,2], 2); rails(b, [2.6,-2], [2.6,2], 2); trough(b, 1.4, 1.35); b.use('straw').blob(-1.7,.12,-1.3,.6,.3,.45,'#e6bc48',.3); barrel(b, -2.15, 1.55, 0, .75); b.use('soil').box(0,.012,0,5.1,.02,3.9,'#a98058'); }));
  if (kind === 'chicken') g.add(PLACES[11]());
  else for (let i = 0; i < (kind === 'horse' ? 1 : 3); i++) {
    let a; if (kind === 'horse') { const h = new Actor('horselite'); poseHorse(h, 'idle', 2); a = h.mesh; } else a = ANIMAL[kind]();
    g.add(at(a, kind === 'horse' ? 0 : -1.5 + i*1.5, 0, rand(-.8,.8), rand(-2.4,2.4)));
  }
  return g;
}
/* where there is no fence: dry grass and a few stones along the edge, one 10-unit piece */
const verge = () => { const k = Math.random() * 4 | 0; return tprop('verge' + k, b => {
  b.seed = 17 + k * 101; const r = (a, c) => b.rnd(a, c);
  b.use('straw'); for (let i = 0; i < 6; i++) { const x = r(-.4, 1.3), z = r(-4.8, 4.8), h = r(.16, .38), col = ['#d0aa62', '#bd9750', '#dcbc74', '#a89248'][i % 4];
    for (let j = 0; j < 12; j++) { const a = r(0, TAU), q = r(.02, .14), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; b.tri([px - .02, 0, pz], [px + .02, 0, pz], [px + Math.cos(a) * q * 1.3, h * r(.6, 1.2), pz + Math.sin(a) * q * 1.3], col); } }
  b.use('rock'); for (let i = 0; i < 7; i++) { const w = r(.06, .17); b.blob(r(-.6, 1.2), w * .3, r(-4.8, 4.8), w, w * .65, w * r(.7, 1.3), ['#bd8a60', '#a07656', '#cfa078'][i % 3], .25, 0); }
}); };
/* the roadside split-rail fence, one 10-unit piece */
const boundary = () => tprop('roadfence', b => rails(b, [0,-5], [0,5], 5));
const roadCart = () => tprop('roadcart', b => {
  b.use('plankh').box(0,.72,0,1.3,.12,2.2,'#a9743f'); for (const x of [-.62,.62]) { b.box(x,.98,0,.08,.42,2.2,'#b5804c'); b.use('plain').box(x*1.07,.98,0,.02,.06,2.22,IRON); b.use('plankh'); } for (const z of [-1.08,1.08]) b.box(0,.98,z,1.3,.42,.08,'#9a6a3c');
  b.use('plankv').box(0,.62,1.55,.08,.08,1.1,DARK); b.box(0,.5,0,.9,.14,1.9,DARK);
  for (let i = 0; i < 8; i++) { const a = i/8*PI, c = (i+1)/8*PI; for (const [z0,z1] of [[-.98,-.33],[-.33,.33],[.33,.98]]) { const P = (t,z,q) => [Math.cos(t)*q*.66, 1.16+Math.sin(t)*q*.95, z]; b.use('soil').quad(P(a,z0,1), P(c,z0,1), P(c,(z0+z1)/2,.94), P(a,(z0+z1)/2,.94), '#f4ecd6'); b.quad(P(a,(z0+z1)/2,.94), P(c,(z0+z1)/2,.94), P(c,z1,1), P(a,z1,1), '#ece2c8'); } }
  for (const x of [-.76,.76]) for (const [z,r] of [[-.72,.52],[.74,.42]]) { b.use('plankv'); for (let k = 0; k < 14; k++) { const a = k/14*TAU, c = (k+1)/14*TAU; b.tube([x,r+Math.sin(a)*r,z+Math.cos(a)*r], [x,r+Math.sin(c)*r,z+Math.cos(c)*r], .055, '#6a4228', .055, 4); if (k % 2 === 0) b.tube([x,r,z], [x,r+Math.sin(a)*r,z+Math.cos(a)*r], .025, '#c09258', .025, 4); } b.use('plain').tube([x-.09,r,z], [x+.09,r,z], .1, IRON, .1, 7); }
  barrel(b, -.25, -.55, .78, .7); sack(b, .25, .4, .78); crate(b, .2, -.5, .38, .78); });
function poster(who) {
  const g = group(tprop('posterpost', b => { b.use('bark'); for (const x of [-.78,.78]) b.tube([x,0,0], [x,2.6,0], .09, '#8a5a36', .08, 6); b.use('plankh').box(0,1.65,0,1.7,1.9,.1,'#a9743f'); b.use('shingle').quad([-1,2.55,.3], [1,2.55,.3], [1,2.8,0], [-1,2.8,0], '#8a5a40'); b.quad([-1,2.8,0], [1,2.8,0], [1,2.55,-.3], [-1,2.55,-.3], '#74483a'); }));
  g.add(at(sign('WANTED' + who, 1.45, 1.7, '#f1dfae', '#4a2410', wantedArt(who)), 0, 1.65, .07));
  return g;
}

/* ---------- trees, cactus and rocks ---------- */
/* a ribbed cactus limb with a rounded end */
const limb = (b, p, q, r, col) => { b.use('cactus').tube(p, q, r, col, r*.95, 9); const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), e = q.map((v, i) => v + d[i]/l*r*.7); b.tube(q, e, r*.95, col, r*.3, 9); };
const flower = (b, x, y, z, col) => { b.use('plain'); for (let k = 0; k < 5; k++) { const a = k/5*TAU; b.tri([x,y,z], [x+Math.cos(a-.4)*.13,y+.07,z+Math.sin(a-.4)*.13], [x+Math.cos(a+.4)*.13,y+.07,z+Math.sin(a+.4)*.13], col); } };
const scatter = (b, n, r) => { for (let i = 0; i < n; i++) { const a = b.rnd(0, TAU), q = b.rnd(.4, r), x = Math.cos(a)*q, z = Math.sin(a)*q; b.use('rock').blob(x, .08, z, b.rnd(.08,.2), b.rnd(.06,.14), b.rnd(.08,.2), '#c08a60', .25, 0); b.use('straw'); for (let j = 0; j < 7; j++) b.tri([x+.2,0,z], [x+.24,0,z], [x+.22+b.rnd(-.18,.18), b.rnd(.15,.34), z+b.rnd(-.18,.18)], '#c7a35a'); } };
const NATURE = [
  b => { limb(b, [0,0,0], [0,2.9,0], .25, '#5fa050'); limb(b, [0,1.1,0], [.62,1.25,0], .15, '#5fa050'); limb(b, [.62,1.2,0], [.64,2.05,0], .15, '#6aae58'); limb(b, [0,1.55,0], [-.58,1.7,.05], .14, '#5fa050'); limb(b, [-.58,1.65,.05], [-.6,2.35,.05], .14, '#6aae58'); flower(b, 0, 3.1, 0, '#fff3c8'); flower(b, .64, 2.26, 0, '#fff3c8'); scatter(b, 4, 1.3); },
  b => { for (const [x,z,r,h] of [[0,0,.42,.55],[.65,.3,.26,.3],[-.55,.45,.2,.24]]) { b.use('cactus').tube([x,0,z], [x,h*.6,z], r*.8, '#5a9a4a', r, 11); b.tube([x,h*.6,z], [x,h,z], r, '#64a852', r*.62, 11); b.tube([x,h,z], [x,h*1.14,z], r*.62, '#70b45a', .03, 11); flower(b, x, h*1.14, z, '#ff6aa0'); } scatter(b, 4, 1.3); },
  b => { b.use('cactus'); for (const [x,y,z,r,t] of [[0,.35,0,.34,0],[.35,.82,.05,.28,.5],[-.32,.86,-.05,.27,-.5],[.5,1.25,.05,.2,.2],[-.45,1.3,0,.19,-.3],[-.7,.3,.3,.25,-.8],[.72,.32,-.2,.26,.7]]) { b.blob(x,y,z,r*.8,r*1.15,.11,'#72ac4c',.06); b.use('plain'); if (y > 1) flower(b, x, y+r*1.15, z, '#ffd23f'); else b.blob(x+t*.1, y+r*1.1, z, .07, .1, .07, '#d94a6a', 0, 0); b.use('cactus'); } scatter(b, 3, 1.4); },
  /* red rock stack */
  b => { b.use('rock'); b.blob(0,.55,0,1.5,.8,1.25,'#c4784c',.2); b.blob(.2,1.45,-.1,1.05,.55,.9,'#d18a58',.18); b.blob(.1,2.1,0,.75,.42,.7,'#b96a44',.18); b.blob(.2,2.6,0,.45,.3,.42,'#d99a66',.15); b.blob(1.5,.35,.6,.65,.5,.55,'#b96a44',.25); b.blob(-1.6,.25,.3,.5,.36,.5,'#c4784c',.25); scatter(b, 5, 2.2); },
  b => { b.use('rock'); b.blob(0,.45,0,.95,.65,.85,'#b0987e',.28); b.blob(.95,.25,.45,.55,.38,.5,'#9c846c',.28); b.blob(-.8,.2,.55,.4,.3,.4,'#c0a88c',.28); scatter(b, 5, 1.6); },
  b => { for (const [x,z,s] of [[0,0,1],[.75,.35,.7],[-.6,.45,.6]]) { b.use('bark'); for (let k = 0; k < 4; k++) b.tube([x,0,z], [x+Math.cos(k*1.7)*.3*s, .5*s, z+Math.sin(k*1.7)*.3*s], .035, '#7a5a3a', .015, 4); b.use('leaves').blob(x,.45*s,z,.55*s,.42*s,.5*s,'#9aa452',.3); b.blob(x+.2*s,.6*s,z,.32*s,.3*s,.3*s,'#b4bc66',.3,0); } scatter(b, 3, 1.4); },
  /* cottonwood */
  b => { b.use('bark').tube([0,0,0], [.08,1.3,0], .32, '#9a7050', .22, 9); for (let k = 0; k < 4; k++) { const a = k*1.57+.4; b.tube([Math.cos(a)*.12,.45,Math.sin(a)*.12], [Math.cos(a)*.55,0,Math.sin(a)*.55], .1, '#8a6244', .04, 5); } for (const [x,y,z,r] of [[.95,2.55,.2,.11],[-.9,2.4,.1,.11],[.15,3.1,-.4,.1],[0,2.7,.5,.08]]) b.tube([.07,1.2,0], [x,y,z], .16, '#9a7050', r*.6, 7);
    b.use('leaves'); for (const [x,y,z,r,c] of [[1.05,2.9,.2,.9,'#7aa83e'],[-1.0,2.75,.1,.85,'#6c9c38'],[.1,3.6,-.3,1.05,'#88b846'],[.05,3.0,.6,.75,'#94c04e'],[-.45,3.45,.3,.65,'#7aa83e'],[.8,3.45,-.3,.6,'#6c9c38']]) b.blob(x,y,z,r,r*.78,r,c,.24); scatter(b, 4, 1.8); },
  /* pine */
  b => { b.use('bark').tube([0,0,0], [0,1.2,0], .22, '#7a5236', .14, 8); b.use('leaves'); for (let k = 0; k < 6; k++) { const y = .8+k*.55, r = 1.35-k*.19, n = 10, top = [0,y+1.05,0], col = k % 2 ? '#3f7a44' : '#4a8a4c';
      for (let i = 0; i < n; i++) { const a = (i+k*.4)/n*TAU, c = (i+1+k*.4)/n*TAU, m = (a+c)/2, P = (t,q,h) => [Math.cos(t)*q, y+h, Math.sin(t)*q]; b.tri(P(a,r*.68,.12), P(m,r,-.08), top, col); b.tri(P(m,r,-.08), P(c,r*.68,.12), top, col); b.tri(P(a,r*.68,.12), P(c,r*.68,.12), P(m,r,-.08), '#2f5a34'); b.tri([0,y+.2,0], P(c,r*.68,.12), P(a,r*.68,.12), '#2f5a34'); } } scatter(b, 4, 1.7); },
  /* Joshua tree */
  b => { const tuft = (x,y,z) => { b.use('straw'); for (let i = 0; i < 34; i++) { const a = b.rnd(0, TAU), e = b.rnd(-.4, 1.4), l = b.rnd(.3,.46), c = Math.cos(e)*l; b.tri([x-.04,y,z], [x+.04,y,z+.02], [x+Math.cos(a)*c, y+Math.sin(e)*l, z+Math.sin(a)*c], i % 3 ? '#8a9c46' : '#a8b458'); } };
    b.use('bark').tube([0,0,0], [.05,1.5,0], .24, '#8f7454', .18, 8); for (const [m,e] of [[[.7,2,0],[.8,2.75,.1]],[[-.6,2.1,.1],[-.85,2.7,.1]],[[.05,2.3,-.2],[0,3.25,-.3]]]) { b.use('bark').tube([.05,1.45,0], m, .16, '#8f7454', .12, 7); b.tube(m, e, .12, '#9a8060', .1, 7); tuft(...e); } scatter(b, 4, 1.4); },
  /* dead tree with a vulture's perch */
  b => { b.use('bark').tube([0,0,0], [.12,1.7,0], .24, '#8a6c54', .13, 8); for (const [p,q,r] of [[[.09,1.2,0],[.85,2.05,0],.09],[[.85,2.05,0],[1.05,2.75,.15],.05],[[.06,.9,0],[-.7,1.65,.2],.08],[[-.7,1.65,.2],[-1.15,1.75,.3],.045],[[.12,1.7,0],[-.12,2.5,0],.11],[[-.12,2.5,0],[.25,3.15,-.1],.06],[[-.12,2.5,0],[-.55,3.0,0],.05]]) b.tube(p, q, r, '#9a7c62', r*.45, 6); scatter(b, 4, 1.4); }
];
const nature = () => { const k = Math.random() * NATURE.length | 0, m = tprop('nature' + k, NATURE[k]), s = rand(.85, 1.25); m.scale.set(s, s, s); return m; };
/* a small stand of trees for the middle distance */
const grove = () => { const g = new THREE.Group(); for (const [x, z] of [[-1.9, .3], [.3, -1], [2.1, .9]]) { const k = pick([6, 6, 7, 7, 8, 0, 9]), m = tprop('nature' + k, NATURE[k]), s = rand(.8, 1.15); m.scale.set(s, s, s); g.add(at(m, x, 0, z, rand(0, TAU))); } return g; };

/* ---------- welcome arches ---------- */
function arch(name, style) {
  const g = new THREE.Group();
  if (style === 0) {
    g.add(tprop('arch0', b => { for (const x of [-4.6,4.6]) { b.use('plankv').box(x,3.4,0,.55,6.8,.55,'#a9743f'); b.use('stone').box(x,.34,0,.95,.68,.95,'#b4a696'); b.use('plain'); for (const y of [1.6,5.6]) b.box(x,y,0,.6,.14,.6,IRON); b.use('plankv').tube([x,5.4,0], [x*.78,6.2,0], .12, WOOD, .12, 5); lantern(b, x*.93, 4.35, .42); }
      b.use('plankh').box(0,6.3,0,10.4,.45,.45,'#b5763f'); b.box(0,5.35,0,9.3,.2,.3,WOOD); b.box(0,7.35,0,3,1.6,.2,'#8a5a32'); b.box(0,8.2,0,3.3,.16,.34,DARK);
      b.use('fur').blob(0,7.68,.18,.34,.38,.15,'#f4efe0',.04); b.blob(0,7.24,.2,.17,.2,.1,'#f4efe0',.04); b.use('plain'); for (const x of [-.13,.13]) b.blob(x,7.68,.32,.085,.1,.05,'#2b1a10',0,0); for (const s of [-1,1]) { b.tube([s*.25,7.9,.16], [s*.85,8.05,.16], .1, '#e8dcc0', .07, 6); b.tube([s*.85,8.05,.16], [s*1.2,8.55,.16], .07, '#e8dcc0', .01, 6); } }));
    g.add(at(sign('WILD WEST', 2.2, .42, '#4a2410', '#ffe3a0'), 0, 6.78, .14));
    g.add(at(sign(name, 7.4, .9), 0, 5.82, .26));
  } else {
    g.add(tprop('arch1', b => { for (const x of [-4.7,4.7]) { b.use('bark').tube([x,0,0], [x,6.6,0], .36, '#9a6a42', .28, 10); b.tube([x,4.9,0], [x*.82,6,0], .14, '#8a5a36', .12, 7); b.use('plain').tube([x,6.6,0], [x,6.62,0], .27, '#d9aa72', .24, 10); b.use('rock'); for (let k = 0; k < 6; k++) b.blob(x+Math.cos(k)*.45, .16, Math.sin(k)*.45, .26, .2, .26, '#b0987e', .25, 0); }
      b.use('bark').tube([-5.4,6.1,0], [5.4,6.1,0], .28, '#a9784a', .28, 10); b.use('plain'); for (const x of [-2.6,2.6]) b.tube([x,5.9,0], [x,5.55,0], .03, IRON, .03, 4); for (const x of [-4.7,4.7]) for (const y of [5.95,6.15]) b.tube([x,y,0], [x,y+.09,0], .37, '#d9c28a', .37, 10); }));
    g.add(at(sign(name, 6.6, 1.05, '#8a5a2c', '#fff1cc'), 0, 5.02, .06));
  }
  return g;
}

/* ---------- the telegraph line, and the poles that break across the road ---------- */
const POLE_X = 3.05, POLE_H = 4.4, POLE_GAP = 24;
const WIRE_AT = [-.5, -.22, .22, .5];
/* the upright: a slightly tapered trunk with old iron bands, standing from y0 to y1 */
function trunk(b, y0, y1) {
  const r = y => .15 - .05 * y / POLE_H;
  b.use('bark').tube([0, y0, 0], [0, y1, 0], r(y0), '#9a6e4a', r(y1), 8);
  b.use('plain'); for (const y of [1.1, 3.2]) if (y > y0 && y < y1) b.tube([0, y, 0], [0, y+.07, 0], r(y)+.012, IRON, r(y)+.012, 8);
}
function crossarm(b, y) {
  b.use('plankh').box(0, y, 0, 1.2, .11, .11, '#8a5a36'); b.use('plain'); for (const s of [-1, 1]) b.tube([s*.35, y-.02, 0], [0, y-.38, 0], .02, IRON, .02, 4);
  for (const x of WIRE_AT) { b.tube([x, y+.05, 0], [x, y+.15, 0], .022, '#3a3a40', .022, 5); b.tube([x, y+.11, 0], [x, y+.2, 0], .045, '#8fd0c0', .02, 6); }
}
/* one pole of the line; its wires run on to the next pole, POLE_GAP further along */
function linePole() {
  const g = new THREE.Group();
  g.add(tprop('linepole', b => { trunk(b, 0, POLE_H); crossarm(b, POLE_H - .22); b.use('rock'); for (let k = 0; k < 4; k++) b.blob(Math.cos(k*1.6)*.22, .06, Math.sin(k*1.6)*.22, .14, .1, .14, '#b0987e', .25, 0); }));
  const wires = tprop('linewires', b => { b.use('plain'); const y = t => POLE_H - .04 - .42 * 4 * t * (1 - t); for (const x of WIRE_AT) for (let k = 0; k < 8; k++) b.tube([x, y(k/8), -k/8*POLE_GAP], [x, y((k+1)/8), -(k+1)/8*POLE_GAP], .011, '#2a2626', .011, 3); });
  g.add(wires); g.userData.wires = wires; return g;
}
/* long splinters standing out of a break, at height y, pointing up or down */
function splinters(b, y, dir, r) { b.use('plankv'); for (let k = 0; k < 7; k++) { const a = k/7*TAU, c = (k+.8)/7*TAU, m = (a+c)/2, l = .14 + (k*5 % 7) * .045; b.tri([Math.cos(a)*r, y, Math.sin(a)*r], [Math.cos(c)*r, y, Math.sin(c)*r], [Math.cos(m)*r*.55, y + dir*l, Math.sin(m)*r*.55], k % 2 ? '#f0cf98' : '#d9ab72'); } }
/* A pole that snaps and falls over the road. Broken at the foot, the long piece lies across two lanes: jump it.
   Broken in the middle, the short piece stays up on its splinters over one lane: slide under it.
   The group sits on the lane nearest the pole, like any obstacle. */
function breakPole(side, low) {
  const g = new THREE.Group(), x = side * (POLE_X - LANE), h = low ? .55 : 1.95, L = POLE_H - h, key = low ? 'lo' : 'mid';
  const stump = tprop('stump' + key, b => { trunk(b, 0, h); splinters(b, h, 1, .13); b.use('rock'); for (let k = 0; k < 4; k++) b.blob(Math.cos(k*1.6)*.22, .06, Math.sin(k*1.6)*.22, .14, .1, .14, '#b0987e', .25, 0); });
  stump.position.set(x, 0, 0); g.add(stump);
  const top = new THREE.Group(); top.position.set(x, h, 0); g.add(top);
  top.add(tprop('toppiece' + key, b => { const r = .15 - .05 * h / POLE_H; b.use('bark').tube([0, .02, 0], [0, L, 0], r, '#9a6e4a', .1, 8); splinters(b, .06, -1, r);
    /* a red rag and a pale band, so that it reads from a distance */
    b.use('plain').tube([0, L*.5, 0], [0, L*.5+.22, 0], r+.01, '#f0e6cc', r+.01, 8); b.tube([0, L*.62, 0], [0, L*.62+.22, 0], r+.008, '#c8362c', r+.008, 8); }));
  const arm = tprop('toparm' + key, b => crossarm(b, 0)); arm.position.set(0, L - .22, 0); top.add(arm);
  /* torn wires trailing from the top */
  const tail = tprop('topwire', b => { b.use('plain'); for (const [wx, l] of [[-.5, 1], [.22, .7]]) { b.tube([wx, .15, 0], [wx*1.1, .05, -l*.6], .011, '#2a2626', .011, 3); b.tube([wx*1.1, .05, -l*.6], [wx*1.3, -.2, -l], .011, '#2a2626', .011, 3); } });
  tail.position.set(0, L - .22, 0); top.add(tail);
  const rest = low ? Math.acos((.18 - h) / L) : PI / 2 + .3;
  g.userData.pole = { top, arm, tail, side, rest, low, t: 0, len: L };
  posePole(g, 0); return g;
}
/* k: 0 cracked and leaning, 1 fallen */
function posePole(g, k) {
  const u = g.userData.pole, fall = k * k;
  u.top.rotation.z = u.side * (.09 + (u.rest - .09) * fall); u.arm.rotation.y = fall * PI / 2; u.tail.rotation.x = fall * (u.low ? .2 : -.5);
}
