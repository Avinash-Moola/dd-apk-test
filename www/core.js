'use strict';
/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const PI = Math.PI, TAU = Math.PI * 2;

/* ---------- low-poly geometry builder: flat-coloured triangles merged into one mesh ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
class Build {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, col) { const k = typeof col === 'string' ? hex(col) : col; this.p.push(...a, ...b, ...c); this.c.push(...k, ...k, ...k); return this; }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); return this; }
  box(x, y, z, w, h, d, col, ry = 0) {
    const co = Math.cos(ry), si = Math.sin(ry);
    const P = (i, j, k) => { const X = i * w / 2, Z = k * d / 2; return [x + X * co + Z * si, y + j * h / 2, z - X * si + Z * co]; };
    const k = hex(col), dk = k.map(v => v * .86);
    this.quad(P(-1,-1,1), P(1,-1,1), P(1,1,1), P(-1,1,1), k); this.quad(P(1,-1,-1), P(-1,-1,-1), P(-1,1,-1), P(1,1,-1), k);
    this.quad(P(1,-1,1), P(1,-1,-1), P(1,1,-1), P(1,1,1), dk); this.quad(P(-1,-1,-1), P(-1,-1,1), P(-1,1,1), P(-1,1,-1), dk);
    this.quad(P(-1,1,1), P(1,1,1), P(1,1,-1), P(-1,1,-1), k); this.quad(P(-1,-1,-1), P(1,-1,-1), P(1,-1,1), P(-1,-1,1), dk);
    return this;
  }
  /* tapered prism from point a to point b */
  tube(a, b, r, col, r2 = r, n = 6) {
    let dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
    let u = Math.abs(dy) > .9 ? [0, dz, -dy] : [-dz, 0, dx]; const ul = Math.hypot(...u); u = u.map(v => v / ul);
    const v = [dy*u[2]-dz*u[1], dz*u[0]-dx*u[2], dx*u[1]-dy*u[0]], k = hex(col);
    const ring = (o, q, i) => { const t = i / n * TAU, c = Math.cos(t) * q, s = Math.sin(t) * q; return [o[0]+u[0]*c+v[0]*s, o[1]+u[1]*c+v[1]*s, o[2]+u[2]*c+v[2]*s]; };
    for (let i = 0; i < n; i++) {
      const p = ring(a, r, i), q = ring(a, r, i+1), s = ring(b, r2, i+1), t = ring(b, r2, i), sh = k.map(x => x * (i % 2 ? .9 : 1));
      this.quad(p, q, s, t, sh); this.tri(a, q, p, sh); this.tri(b, t, s, sh);
    }
    return this;
  }
  ball(x, y, z, rx, ry, rz, col, n = 7, m = 5, flat) {
    const P = (i, j) => { const a = i / n * TAU, b = -PI/2 + j / m * PI; return [x + rx*Math.cos(b)*Math.cos(a), y + ry*Math.sin(b), z - rz*Math.cos(b)*Math.sin(a)]; };
    const k = hex(col);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const sh = k.map(v => v * (flat ? 1 : (i + j) % 2 ? .93 : 1.02)); this.quad(P(i,j), P(i+1,j), P(i+1,j+1), P(i,j+1), sh); }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    g.computeVertexNormals(); return g;
  }
}
const MAT = {};
function material(name) {
  if (!MAT[name]) MAT[name] = {
    lit: () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    skin: () => new THREE.MeshLambertMaterial({ vertexColors: true, skinning: true, side: THREE.DoubleSide }),
    glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    sky: () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
    shadow: () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .28, depthWrite: false }),
    glass: () => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .34, depthWrite: false }),
    smoke: () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .45, depthWrite: false })
  }[name]();
  return MAT[name];
}
const GEO = {};
/* cached prop: the geometry is built once and shared by every copy */
function prop(key, make, mat = 'lit') {
  if (!GEO[key]) { const b = new Build(); make(b); GEO[key] = b.geo(); }
  return new THREE.Mesh(GEO[key], material(mat));
}

/* ---------- matrices used to find ground contact ---------- */
const I = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; }
const chain = (...m) => m.reduce(mul);
const T = (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; };
const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; };
const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; };

/* ---------- skinned characters ---------- */
let RAW = null;
const CHARGEO = {};
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function charGeometry(name) {
  if (CHARGEO[name]) return CHARGEO[name];
  /* 'model:variant' is the same model without its spear (the last 496 triangles), optionally with its cloth re-dyed */
  const [base, dye] = name.split(':'), src = RAW[base], p = new Int16Array(bytes(src.p).buffer), sk = bytes(src.s), ix = new Uint16Array(bytes(src.i).buffer), c = bytes(src.c), n = ix.length - (dye ? 496 * 3 : 0);
  const to = dye && dye[0] === '#' ? hex(dye) : null;
  const pos = new Float32Array(n*3), col = new Float32Array(n*3), si = new Uint16Array(n*4), sw = new Float32Array(n*4), low = [];
  for (let i = 0; i < n; i++) {
    const q = ix[i]*3, t = (i/3|0)*3;
    for (let k = 0; k < 3; k++) { pos[i*3+k] = p[q+k] / 4000; col[i*3+k] = c[t+k] / 255; }
    if (to) { const R = c[t], G_ = c[t+1], B = c[t+2], cloth = base === 'apacheMan' ? G_ > R * 1.15 && G_ > B * 1.15 : G_ > R * 1.5 && B > R * 1.4; if (cloth) for (let k = 0; k < 3; k++) col[i*3+k] = Math.min(1, to[k] * G_ / 120); }
    si[i*4] = sk[q]; si[i*4+1] = sk[q+1]; sw[i*4+1] = sk[q+2] / 255; sw[i*4] = 1 - sk[q+2] / 255;
    if (i % 23 === 0) low.push([[pos[i*3], pos[i*3+1], pos[i*3+2]], sk[q]]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.computeVertexNormals();
  return CHARGEO[name] = { g, low, joints: src.joints.map(([name, parent, pos]) => ({ name, parent, pos })) };
}
class Actor {
  constructor(name) {
    const d = charGeometry(name); this.joints = d.joints; this.low = d.low; this.cur = {}; this.J = new Float32Array(256);
    this.mesh = new THREE.SkinnedMesh(d.g, material('skin')); this.mesh.frustumCulled = false;
    this.bones = d.joints.map(j => { const b = new THREE.Bone(); b.name = j.name; b.rotation.order = 'ZYX'; return b; });
    this.by = {};
    d.joints.forEach((j, i) => { const b = this.bones[i], q = j.parent < 0 ? [0,0,0] : d.joints[j.parent].pos; b.position.set(j.pos[0]-q[0], j.pos[1]-q[1], j.pos[2]-q[2]); this.by[j.name] = b; if (j.parent >= 0) this.bones[j.parent].add(b); });
    this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones));
  }
  solve(r, root) {
    const W = [];
    this.joints.forEach((j, i) => {
      const a = r[j.name] || [0,0,0], rot = chain(RZ(a[2]), RY(a[1]), RX(a[0]));
      if (j.parent < 0) W[i] = chain(T(...root), rot);
      else { const q = this.joints[j.parent].pos; W[i] = chain(W[j.parent], T(j.pos[0]-q[0], j.pos[1]-q[1], j.pos[2]-q[2]), rot); }
      this.J.set(mul(W[i], T(-j.pos[0], -j.pos[1], -j.pos[2])), i*16);
    });
    return W;
  }
  lowest() { let m = 1e9; for (const [p, j] of this.low) { const k = j*16, J = this.J, y = J[k+1]*p[0] + J[k+5]*p[1] + J[k+9]*p[2] + J[k+13]; if (y < m) m = y; } return m; }
  smooth(r, k) { const out = {}; for (const j of this.joints) { const to = r[j.name] || [0,0,0], c = this.cur[j.name] || (this.cur[j.name] = to.slice()); for (let i = 0; i < 3; i++) c[i] += (to[i]-c[i]) * k; out[j.name] = c; } return out; }
  apply(r, root) {
    this.joints.forEach((j, i) => { const a = r[j.name] || [0,0,0]; this.bones[i].rotation.set(a[0], a[1], a[2]); });
    this.bones[0].position.set(root[0], root[1], root[2]);
  }
  /* pose and keep the lowest point on the ground */
  ground(r, lift = 0) { this.solve(r, [0,0,0]); const y = -this.lowest() + lift; this.apply(r, [0, y, 0]); return y; }
}

/* ---------- animations (the current sprint, slide, saddle and horse gallop) ---------- */
const SIDES = [['Left',1,0], ['Right',-1,PI]];
const HIP = [38,18,-4,-24,-26,-4,36,70,84,64], KNEE = [30,46,34,22,58,110,138,128,88,42], ANKLE = [-10,12,8,-28,-32,-12,0,8,6,-6];
function curve(k, p) { const n = k.length, x = ((p%1)+1)%1*n, i = x|0, t = x-i, a = k[(i+n-1)%n], b = k[i%n], c = k[(i+1)%n], d = k[(i+2)%n]; return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t); }
function runPose(p) {
  const r = {}, set = (n, x=0, y=0, z=0) => r[n] = [x,y,z], D = PI/180, w = TAU;
  const twist = Math.cos(w*(p-.8)), sway = Math.sin(w*(p+.07));
  set('Hips', .2, -.17*twist, .05*sway); set('Spine', .24+.035*Math.cos(w*2*(p-.1)), .36*twist, -.07*sway);
  set('Neck', -.12, -.09*twist); set('Head', -.28-.03*Math.cos(w*2*(p-.1)), -.08*twist, .015*sway);
  for (const [s, x, o] of [['Left',1,0], ['Right',-1,.5]]) {
    const q = p+o; set(s+'UpperLeg', -curve(HIP,q)*D-.2, 0, -x*.03); set(s+'LowerLeg', curve(KNEE,q)*D); set(s+'Foot', -curve(ANKLE,q)*D);
    const swing = Math.cos(w*(q-.31)); set(s+'UpperArm', -(2+74*swing)*D, -x*.16, x*(.2-.07*swing)); set(s+'LowerArm', -(92+26*swing)*D, -x*.18); set(s+'Hand', -.05);
  }
  return r;
}
function runHeight(c, p) {
  if (!c.height) { const N = 48, h = []; for (let i = 0; i < N; i++) { const q = i/N; c.solve(runPose(q), [0,0,0]); const u = ((q%.5)/.5-.56)/.44; h.push(-c.lowest() + (u > 0 ? .13*Math.sin(PI*u) : 0)); } c.height = h.map((v,i) => (h[(i+N-1)%N]+2*v+h[(i+1)%N])/4); }
  const n = c.height.length, x = ((p%1)+1)%1*n, i = x|0; return c.height[i] + (c.height[(i+1)%n]-c.height[i])*(x-i);
}
const V3 = { n: a => { const l = Math.hypot(...a)||1; return a.map(v => v/l); }, x: (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], d: (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2] };
function frameBasis(up, fwd) { const u = V3.n(up), f = V3.n(fwd.map((v,i) => v-u[i]*V3.d(fwd,u))); return [V3.x(u,f), u, f]; }
function arc(a, b) { a = V3.n(a); b = V3.n(b); const v = V3.x(a,b), c = V3.d(a,b), k = 1/(1+c+1e-6); return [0,1,2].map(j => { const e = [0,0,0]; e[j] = 1; const ve = V3.x(v,e), vve = V3.x(v,ve); return [0,1,2].map(i => e[i]+ve[i]+vve[i]*k); }); }
const applyM = (M, v) => [0,1,2].map(i => M[0][i]*v[0]+M[1][i]*v[1]+M[2][i]*v[2]), invM = (M, v) => M.map(c => V3.d(c,v));
const euler = M => [Math.atan2(M[1][2], M[2][2]), Math.asin(clamp(-M[0][2], -1, 1)), Math.atan2(M[0][1], M[0][0])];
function slidePose(c) {
  if (c.slidePose) return c.slidePose;
  const P = {}; for (const j of c.joints) P[j.name] = j.pos;
  const WR = {}, r = {}, par = n => c.joints[c.joints.find(j => j.name === n).parent].name;
  const whole = (n, M) => { const pm = n === 'Hips' ? null : WR[par(n)]; WR[n] = M; r[n] = euler(pm ? M.map(col => invM(pm,col)) : M); };
  const bone = (n, rest, dir) => { const pm = WR[par(n)], local = arc(rest, invM(pm, V3.n(dir))); WR[n] = local.map(col => applyM(pm,col)); r[n] = euler(local); };
  const seg = (a, b) => P[b].map((v,i) => v-P[a][i]);
  whole('Hips', frameBasis([-.22,.55,-.8], [.12,.82,.55])); whole('Spine', frameBasis([-.34,.68,-.65], [.1,.66,.74]));
  whole('Neck', frameBasis([-.14,.93,-.32], [.05,.32,.95])); whole('Head', frameBasis([-.06,1,-.08], [.02,.08,1]));
  bone('LeftUpperLeg', seg('LeftUpperLeg','LeftLowerLeg'), [.06,-.04,1]); bone('LeftLowerLeg', seg('LeftLowerLeg','LeftFoot'), [.02,-.06,1]); bone('LeftFoot', [0,0,1], [0,.5,.87]);
  bone('RightUpperLeg', seg('RightUpperLeg','RightLowerLeg'), [-.5,-.22,.82]); bone('RightLowerLeg', seg('RightLowerLeg','RightFoot'), [.92,-.04,-.4]); bone('RightFoot', [0,0,1], [.6,0,-.8]);
  bone('RightUpperArm', seg('RightUpperArm','RightLowerArm'), [-.56,-.68,-.47]); bone('RightLowerArm', seg('RightLowerArm','RightHand'), [-.5,-.74,-.45]); bone('RightHand', [0,-1,0], [-.8,-.08,.3]);
  bone('LeftUpperArm', seg('LeftUpperArm','LeftLowerArm'), [.55,.8,.22]); bone('LeftLowerArm', seg('LeftLowerArm','LeftHand'), [-.55,.74,.38]); bone('LeftHand', [0,-1,0], [-.75,.45,.48]);
  return c.slidePose = r;
}
/* astride the motorcycle: hands are solved onto the grips and boots onto the pegs, for any rider */
const MOTO = { seat: [0, .85, -.43], grip: [.31, 1.128, .165], peg: [.29, .375, .11] };
function motoPose(c, duck) {
  const key = duck ? 'motoDuck' : 'motoSit';
  if (c[key]) return c[key];
  const P = {}, par = {}; for (const j of c.joints) { P[j.name] = j.pos; par[j.name] = j.parent < 0 ? null : c.joints[j.parent].name; }
  const WR = {}, AT = {}, r = {}, sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul3 = (a, k) => a.map(v => v * k);
  const place = n => AT[n] = par[n] === null ? MOTO.seat : add(AT[par[n]], applyM(WR[par[n]], sub(P[n], P[par[n]])));
  const world = (n, M) => { const pm = par[n] === null ? null : WR[par[n]]; WR[n] = M; r[n] = euler(pm ? M.map(col => invM(pm, col)) : M); };
  const bend = (n, a) => { place(n); world(n, frameBasis([0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)])); };
  const aim = (n, rest, dir) => { const pm = WR[par[n]], local = arc(rest, invM(pm, V3.n(dir))); WR[n] = local.map(col => applyM(pm, col)); r[n] = euler(local); };
  /* two-bone reach: the middle joint bends towards the pole */
  const reach = (a, b, e, target, pole) => {
    place(a); const l1 = Math.hypot(...sub(P[b], P[a])), l2 = Math.hypot(...sub(P[e], P[b]));
    const to = sub(target, AT[a]), D = clamp(Math.hypot(...to), Math.abs(l1 - l2) + .01, (l1 + l2) * .998), u = V3.n(to);
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const side = V3.n(sub(pole, mul3(u, V3.d(pole, u)))), mid = add(AT[a], add(mul3(u, x), mul3(side, h)));
    aim(a, sub(P[b], P[a]), sub(mid, AT[a])); place(b); aim(b, sub(P[e], P[b]), sub(add(AT[a], mul3(u, D)), mid)); place(e);
  };
  bend('Hips', duck ? .5 : .08); bend('Spine', duck ? 1.2 : .34); bend('Neck', duck ? .5 : .16); bend('Head', duck ? .05 : 0);
  for (const [s, x] of SIDES) {
    reach(s + 'UpperLeg', s + 'LowerLeg', s + 'Foot', [x * (MOTO.peg[0] - .02), MOTO.peg[1], MOTO.peg[2]], [x * .55, .8, .5]);
    world(s + 'Foot', frameBasis([0, 1, -.1], [x * .12, 0, 1]));
    reach(s + 'UpperArm', s + 'LowerArm', s + 'Hand', [x * MOTO.grip[0], MOTO.grip[1] + .035, MOTO.grip[2] - .05], [x * .8, -.5, -.35]);
    aim(s + 'Hand', [0, -1, 0], [0, -.55, .85]);
  }
  return c[key] = r;
}
function humanPose(mode, ph, time) {
  const r = {}, set = (n, x=0, y=0, z=0) => r[n] = [x,y,z];
  if (mode === 'idle') { const b = Math.sin(time*2.2); set('Spine', .014*b); set('Head', -.012*b); for (const [s,x] of SIDES) { set(s+'UpperArm', 0, 0, x*.04*(b+1.5)); set(s+'LowerArm', -.08); } return r; }
  if (mode === 'jump') { set('Spine', .18); for (const [s,x] of SIDES) { set(s+'UpperArm', -2.3, 0, x*.45); set(s+'LowerArm', -.5); } set('LeftUpperLeg', -1.2); set('LeftLowerLeg', 1.5); set('RightUpperLeg', .25); set('RightLowerLeg', 1.3); return r; }
  if (mode === 'fall') { set('Hips', -.5); set('LeftUpperArm', -2.6, 0, .7); set('RightUpperArm', -2.3, 0, -.8); set('LeftUpperLeg', -.8); set('LeftLowerLeg', 1.1); set('RightLowerLeg', .7); return r; }
  if (mode === 'down') { set('Hips', -1.55); set('LeftUpperArm', 0, 0, 1); set('RightUpperArm', 0, 0, -1); set('LeftLowerLeg', .6); return r; }
  if (mode === 'fly') { set('Hips', 1.45); set('Head', -1.05); set('Neck', -.3); for (const [s,x] of SIDES) { set(s+'UpperArm', -2.85, 0, x*.14); set(s+'LowerArm', -.1); set(s+'UpperLeg', .08 + .06*Math.sin(time*9 + x), 0, x*.03); set(s+'LowerLeg', .18); set(s+'Foot', .7); } return r; }
  const duck = mode === 'duck'; set('Spine', duck ? 1.15 : .22+.05*Math.sin(ph*2)); set('Head', duck ? -.8 : -.15);
  for (const [s,x] of SIDES) { set(s+'UpperLeg', -1.2, x*.55, x*.2); set(s+'LowerLeg', 1.35, 0, -x*.06); set(s+'Foot', -.2, x*.15); set(s+'UpperArm', duck ? -1.7 : -.75, 0, x*.06); set(s+'LowerArm', duck ? -.25 : -.85, -x*.2); }
  return r;
}
function horsePose(mode, ph, vy = 0) {
  const r = {}, set = (n, x=0, z=0) => r[n] = [x,0,z];
  if (mode === 'idle') { set('Neck', .04*Math.sin(ph*.3)); set('Tail', 0, .1*Math.sin(ph*.4)); return r; }
  if (mode === 'jump') { set('Body', -.035*clamp(vy,-7,7)); set('Neck', .15); for (const s of ['Left','Right']) { set('Front'+s+'Upper', -.9); set('Front'+s+'Lower', 1.9); set('Hind'+s+'Upper', .75); set('Hind'+s+'Lower', -.25); } set('Tail', .5); return r; }
  for (const [leg,o] of [['HindLeft',0], ['HindRight',.6], ['FrontLeft',2.9], ['FrontRight',3.5]]) { const a = ph+o, front = leg[0] === 'F'; set(leg+'Upper', -.62*Math.sin(a)); set(leg+'Lower', (front ? 1.5 : -.8)*Math.pow(Math.max(0, Math.cos(a)), 2)); }
  set('Body', .07*Math.sin(ph+1.2)); set('Neck', .12*Math.sin(ph+2.6)); set('Head', -.07*Math.sin(ph+2.6)); set('Tail', .6+.15*Math.sin(ph*2), .1*Math.sin(ph));
  return r;
}
/* a horse, optionally with a rider seated on it */
function poseHorse(h, mode, ph, vy) {
  const r = h.smooth(horsePose(mode, ph, vy), .5), root = [0, 1.18 + (mode === 'run' ? .07*Math.sin(ph) : 0), 0];
  const W = h.solve(r, root); h.apply(r, root);
  const B = W[0], o = [0, .45, -.07];
  return [0,1,2].map(i => B[i]*o[0] + B[4+i]*o[1] + B[8+i]*o[2] + B[12+i]);   /* saddle seat */
}
