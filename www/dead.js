'use strict';
/* Dead Man's Alley: a sand track through nobody's land.
   No fences, houses, poles, boards or trees beside it: only dunes, now and then a relic, and long passes under red cliffs. */
const DEAD_STREET = 6;
/* where the dead land begins and ends, in distance run */
const deadZone = () => G.deadLand || (G.streetIndex === DEAD_STREET ? { a: STREETS[DEAD_STREET][1] + (G.loops || 0) * LOOP, b: Infinity } : null);
const deadNear = d => { const z = deadZone(), w = (G.dist || 0) + d; return !!z && w >= z.a && w < z.b; };
/* a cliff pass: 210 m in every 420, the first one a little way in */
const cliffNear = d => { if (!deadNear(d)) return false; const c = ((G.dist || 0) + d - deadZone().a + 90) % 420; return c >= 210; };

/* ---------- red sandstone ---------- */
const STRATA = ['#b4553a', '#c4673f', '#a44a34', '#cf7a4c', '#bb5e3c', '#d8905c', '#9c4430'];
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
    /* the shelf between one band and the next */
    ox += b.rnd(-.18, .18) * rx * .4; oz += b.rnd(-.18, .18) * rz * .3; k = (1.04 - .42 * (l + 1) / layers) * b.rnd(.86, 1.14); y = top;
    const up = l === layers - 1 ? shape.map(() => [x + ox, y + .5, z + oz]) : ring(top, k, ox, oz);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.quad(next[i], next[j], up[j], up[i], shadeHex(col, 1.14)); }
    low = up;
  }
}
/* flat slabs fanning out of the foot of a wall */
function talus(b, x, z, s) { b.use('rock'); for (let i = 0; i < 3; i++) b.blob(x + b.rnd(-.5, .5) * s, .06 + i * .1 * s, z + b.rnd(-1, 1) * s, s * b.rnd(.7, 1.2), s * b.rnd(.14, .3), s * b.rnd(.9, 1.8), STRATA[b.rnd(0, 6) | 0], .3, 0); }
/* v: 0 to 2; the face stands towards -x, so the piece is mirrored for the right-hand side */
function cliffPiece(v, side) {
  return tprop('cliff' + v + side, b => {
    b.seed = 1201 + v * 131 + (side > 0 ? 7 : 0); const X = x => side * x, h = [10.5, 13.5, 8.8][v];
    crag(b, X(.3), 0, 2.9, 5.4, h);
    crag(b, X(-1.5), [3.4, -3.1, 1.2][v], 1.5, 2.2, h * .55, 8);
    crag(b, X(1.8), [-3.6, 2.8, -2.2][v], 2.4, 3, h * 1.12, 8);
    talus(b, X(-2.8), -2.6, 1.1); talus(b, X(-3.1), 2.4, .9);
    for (let i = 0; i < 7; i++) sharpRock(b, X(b.rnd(-4.3, -2.6)), b.rnd(-4.5, 4.5), b.rnd(.16, .45));
  });
}
const farCrag = v => tprop('farcrag' + v, b => { b.seed = 1601 + v * 77; crag(b, 0, 0, 5.5, 6.5, 13 + v * 3.5); crag(b, v ? 3 : -3, 6, 3, 3.5, 8 + v); crag(b, v ? -4 : 4, -5, 2.6, 3, 6); });

/* ---------- dunes ---------- */
/* a smooth mound with a sharp crest, sunk a little so that its edge never shows */
function dune(b, x, z, rx, rz, h, turn = 0) {
  b.use('plain');
  const n = 14, m = 4, co = Math.cos(turn), si = Math.sin(turn);
  const P = (i, j) => { const a = i / n * TAU, q = 1 - j / m, c = Math.cos(a) * rx * q, s = Math.sin(a) * rz * q, up = Math.pow(j / m, 1.25) * h; return [x + c * co + s * si + up * .35, up - .06, z - c * si + s * co]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const lit = Math.cos(i / n * TAU + .4) > 0; b.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), shadeHex(lit ? '#e6b878' : '#cf9a63', 1 + j * .025)); }
}
function pebbles(b, x0, x1, n) { b.use('rock'); for (let i = 0; i < n; i++) { const q = b.rnd(.025, .085); b.blob(b.rnd(x0, x1), q * .35, b.rnd(-5, 5), q, q * .6, q, STRATA[i % 6], .5, 0); } }
/* wind-blown ridges of sand along the lip of the track: what there is in place of a verge */
function deadVerge(side) {
  const v = Math.random() * 3 | 0;
  return tprop('dverge' + v + side, b => {
    b.seed = 1301 + v * 53; const X = x => side * x;
    for (let i = 0; i < 4; i++) dune(b, X(b.rnd(.9, 1.6)), -3.8 + i * 2.5 + b.rnd(-.6, .6), b.rnd(.6, 1), b.rnd(1.4, 2.4), b.rnd(.1, .24));
    pebbles(b, Math.min(X(-.5), X(2)), Math.max(X(-.5), X(2)), 16);
  });
}
function duneField(v) {
  return tprop('dunes' + v, b => {
    b.seed = 1401 + v * 67;
    dune(b, 0, 0, 3.6 + v * .3, 6.5, .8 + v * .45, v * .3 - .3); dune(b, 2.6, 3.8, 2.6, 4, .7 + (2 - v) * .4, -.2);
    pebbles(b, -3.5, -1.5, 8);
  });
}
const farDune = v => tprop('fardune' + v, b => { b.seed = 1501 + v * 41; dune(b, 0, 0, 8 + v * 2, 11, 2 + v * 1.3, v * .5 - .5); dune(b, 6, 7, 6, 8, 3 - v * .6, .4); });

/* ---------- relics: rare ---------- */
function manBones(b, x, y, z) {   /* hanging: y is the crown of the skull */
  b.use('plain').blob(x, y - .16, z, .15, .17, .15, BONE, .06);
  for (const k of [-1, 1]) b.blob(x + k * .06, y - .14, z + .13, .035, .04, .03, '#1c120c', 0, 0);
  b.tube([x, y - .3, z], [x, y - 1, z], .035, BONE, .035, 5);
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) { const yy = y - .42 - i * .1, w = .2 - i * .022; b.tube([x, yy, z], [x + k * w, yy - .04, z + .05], .02, BONE, .018, 4); b.tube([x + k * w, yy - .04, z + .05], [x + k * .03, yy - .08, z + .13], .018, BONE, .014, 4); }
  for (const k of [-1, 1]) {
    b.tube([x + k * .2, y - .42, z], [x + k * .29, y - .82, z], .028, BONE, .024, 4); b.tube([x + k * .29, y - .82, z], [x + k * .27, y - 1.22, z + .03], .022, BONE, .018, 4);
    b.tube([x, y - 1, z], [x + k * .13, y - 1.06, z], .045, BONE, .045, 4);
    b.tube([x + k * .13, y - 1.06, z], [x + k * .16, y - 1.55, z + .04], .032, BONE, .026, 4); b.tube([x + k * .16, y - 1.55, z + .04], [x + k * .15, y - 2.02, z], .026, BONE, .02, 4); b.tube([x + k * .15, y - 2.02, z], [x + k * .15, y - 2.06, z + .16], .022, BONE, .015, 4);
  }
}
const RELICS = {
  hanging: () => tprop('dhang', b => {
    b.seed = 1701; const c = '#5a463a'; b.use('bark');
    b.tube([0, -.4, 0], [.2, 2.4, 0], .34, c, .22, 8); b.tube([.2, 2.4, 0], [-.1, 4.3, 0], .22, c, .05, 7);
    b.tube([.15, 3.3, 0], [1.7, 3.75, .2], .16, c, .09, 7); b.tube([1.7, 3.75, .2], [2.8, 3.6, .3], .09, c, .02, 6);
    b.tube([0, 3.6, 0], [-1.5, 4.5, -.2], .11, c, .02, 6); b.tube([1.7, 3.75, .2], [2.1, 4.6, 0], .05, c, .01, 4); b.tube([-1, 4.2, -.1], [-1.8, 4.1, .2], .045, c, .01, 4);
    b.use('plain').tube([1.9, 3.7, .22], [1.9, 2.75, .22], .022, '#c9b07a', .022, 4); b.box(1.9, 2.74, .22, .08, .12, .08, '#b49a66');
    manBones(b, 1.9, 2.72, .22);
    dune(b, .2, .2, 1.6, 1.8, .2); skull(b, -.9, .1, 1, 1); bones(b, 1.9, .9, 6);
  }),
  skulls: () => tprop('dskulls', b => { b.seed = 1709; skull(b, 0, 0, .3, 2.2); skull(b, -1.5, 0, -1, 1.2); skull(b, 1.1, 0, 1.4, .9, false); bones(b, -.9, 1.1, 8); bones(b, 1.3, -.5, 6); pebbles(b, -2, 2, 10); }),
  carcass: () => tprop('dcarcass', b => { b.seed = 1721; for (let i = 0; i < 7; i++) { const x = -1.3 + i * .44, h = .55 + Math.sin((i + .6) / 7.5 * PI) * .95; b.use('plain').blob(x, h, 0, .12, .1, .1, BONE, .12, 0); if (i < 6) b.tube([x, h, 0], [x + .44, .55 + Math.sin((i + 1.6) / 7.5 * PI) * .95, 0], .07, BONE, .065, 5); for (const k of [-1, 1]) { if (k < 0 && i % 3 === 1) continue; const p = [[x, h, 0], [x + .08, h * .92, k * h * .5], [x + .16, h * .5, k * h * .66], [x + .22, -.05, k * h * .48]]; for (let j = 0; j < 3; j++) b.tube(p[j], p[j + 1], .052 - j * .008, BONE, .044 - j * .008, 5); } }
    skull(b, -2.1, 0, .2, 2); bones(b, 1.8, .6, 9); dune(b, .6, -.6, 1.6, 1, .3); }),
  fence: () => tprop('dfence', b => {   /* what is left of a fence, lying along the road */
    b.seed = 1733; const w = '#80664c';
    for (let i = 0; i < 6; i++) { const z = -4 + i * 1.6; if (i === 3) continue; const lean = b.rnd(-.45, .45), h = i === 2 ? .35 : b.rnd(.7, 1); b.use('bark').tube([0, -.2, z], [lean * .5, h, z + lean * .3], .08, w, .06, 5); }
    b.use('plankh').tube([.02, .7, -4], [-.05, .66, -2.4], .045, w, .045, 4); b.tube([0, .42, -2.4], [.5, .05, -1], .045, w, .045, 4); b.tube([.05, .7, -.8], [.35, .08, .6], .045, w, .045, 4); b.tube([0, .4, 2.4], [0, .44, 4], .045, w, .045, 4); b.tube([-.4, .05, 1], [.5, .07, 2.2], .045, w, .045, 4);
    dune(b, .2, 1.2, .9, 1.8, .18); skull(b, -.5, 0, -2.8, .9);
  }),
  graves: () => tprop('dgraves', b => { b.seed = 1741; let k = 0; for (const [x, z] of [[0, 1.2], [-1.2, -.2], [.9, -.6], [-.1, -1.8], [1.6, .9]]) headstone(b, x, z, k++); dune(b, .6, -1, 1.6, 2, .2); skull(b, -1.4, 0, 1.4, .8, false); bones(b, 1.2, 2, 4); }),
  church: () => RUINS.church()
};
let relicBag = [];
function nextRelic() {
  if (!relicBag.length) relicBag = Object.keys(RELICS).sort(() => Math.random() - .5);
  return relicBag.pop();
}

/* ---------- what stands where ---------- */
function deadItem(side, slot, d) {
  const w = (G.dist || 0) + d, cliff = cliffNear(d), empty = () => ({ m: new THREE.Group(), x: 8 }), facing = -side * PI / 2;
  if (slot === 'near') return { m: deadVerge(side), x: 3.5 };
  if (slot === 'wood') {
    if (cliff) return Math.random() < .25 ? { m: tprop('droad' + (side > 0 ? 1 : 0), b => { b.seed = 1801; talus(b, 0, 0, .85); for (let i = 0; i < 5; i++) sharpRock(b, b.rnd(-.6, .8), b.rnd(-2.5, 2.5), b.rnd(.12, .35)); }), x: 5 } : empty();
    return empty();
  }
  if (slot === 'mid') {
    if (cliff) return { m: cliffPiece(Math.random() * 3 | 0, side), x: rand(10.2, 11) };
    /* one relic about every 60 m, taking turns between the two sides */
    if ((((Math.floor(w / 9.5) - (side > 0 ? 6 : 0)) % 13) + 13) % 13 === 0) {
      const k = nextRelic(), x = { hanging: 6, skulls: 5.2, carcass: 6.4, fence: 4.6, graves: 6, church: 9.5 }[k];
      return { m: RELICS[k](), x, turn: k === 'church' ? facing * .8 : k === 'fence' ? 0 : k === 'hanging' && side > 0 ? PI : k === 'carcass' ? facing * .6 : 0 };
    }
    return Math.random() < .55 ? { m: duneField(Math.random() * 3 | 0), x: rand(10.5, 12), turn: side > 0 ? 0 : PI } : empty();
  }
  if (slot === 'far') {
    if (cliff) return { m: farCrag(Math.random() * 2 | 0), x: rand(21, 30), turn: rand(0, TAU) };
    return Math.random() < .12 ? { m: farCrag(Math.random() * 2 | 0), x: rand(45, 60), turn: rand(0, TAU) } : { m: farDune(Math.random() * 3 | 0), x: rand(19, 34), turn: rand(0, TAU) };
  }
  return empty();
}
/* drifts of sand across the track */
const sandPiece = v => tprop('litter_s' + v, b => {
  b.seed = 1901 + v * 29;
  /* thin ripples blown slantwise across the track */
  b.use('plain'); for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * b.rnd(.9, 3.1), z = b.rnd(-5, 5), l = b.rnd(.35, .9), w = b.rnd(.035, .08), k = b.rnd(-.2, .2), y = .012; b.quad([x - l, y, z - k], [x, y, z - w], [x + l, y, z + k], [x, y, z + w], i % 3 ? '#d69c62' : '#c48a55'); }
  pebbles(b, -3.3, 3.3, 18);
});

/* ---------- obstacles ---------- */
/* a hanging board gone to ruin: no paint, no paper, split planks and one end adrift */
function wreckBoard() {
  const g = gantryMesh('board'), hang = g.children[2], v = Math.random() * 2 | 0;
  hang.remove(...hang.children.slice());
  hang.add(tprop('wreckboard' + v, b => {
    b.seed = 2003 + v * 17; const col = ['#7a5e44', '#8a7058', '#66503c'];
    b.use('plankh');
    /* three courses, each broken short somewhere */
    for (const [y, x0, x1] of v ? [[.22, -.7, .15], [0, -.7, .7], [-.23, -.2, .7]] : [[.22, -.7, .7], [0, -.7, -.12], [-.23, -.7, .42]]) {
      b.box((x0 + x1) / 2, y, 0, x1 - x0, .2, .07, col[b.rnd(0, 3) | 0]);
      for (const [x, s] of [[x0, -1], [x1, 1]]) if (Math.abs(x) < .69) { b.tri([x, y + .1, .036], [x, y - .1, .036], [x + s * .17, y + b.rnd(-.02, .08), .036], '#c9a577'); b.tri([x, y + .01, .036], [x, y - .1, .036], [x + s * .1, y - .09, .036], '#c9a577'); }
    }
    b.use('plankv'); for (const x of [-.55, .55]) b.box(x, 0, -.06, .1, .66, .05, '#5a4432');
    b.tube([v ? .5 : .1, -.2, .06], [v ? .82 : .45, -.66, .1], .07, '#8a7058', .045, 4);
    b.use('plain'); for (const [x, y] of [[-.55, .22], [.55, .22], [-.55, -.23]]) b.blob(x, y, .05, .026, .026, .026, '#3a2a1a', 0, 0);
  }));
  hang.rotation.z = rand(-.09, .09);
  return g;
}
const bigSkull = () => tprop('bigskull', b => { b.seed = 2011; skull(b, 0, 0, -.1, 1.65); dune(b, 0, -.05, .65, .5, .08); bones(b, .1, .35, 3); });
/* the frame of a great beast, ribs arched high over the lane */
const skeleton = () => tprop('skeleton', b => {
  b.seed = 2017; b.use('plain');
  const spine = i => [0, 1.36 + Math.sin(i / 6 * PI) * .28, .9 - i * .34];
  for (let i = 0; i < 6; i++) { b.tube(spine(i), spine(i + 1), .08, BONE, .075, 6); b.blob(...spine(i), .11, .11, .09, BONE, .12, 0); }
  for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const [, y, z] = spine(i), w = .7 - Math.abs(i - 2.5) * .11, p = [[0, y, z], [k * w * .72, y - .14, z], [k * w, y * .55, z + .04], [k * w * .78, -.05, z + .1]]; for (let j = 0; j < 3; j++) b.tube(p[j], p[j + 1], .055 - j * .007, BONE, .048 - j * .007, 5); }
  b.tube(spine(0), [0, 1.05, 1.2], .085, BONE, .07, 6); skull(b, 0, .62, 1.15, 1.5);
  bones(b, 0, -.2, 5); dune(b, 0, -.2, .75, 1.4, .1);
});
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
  return group(bike, loose, tprop('bikesand', b => { b.seed = 2027; dune(b, 0, 0, .78, .6, .2); dune(b, .35, -.2, .45, .4, .26); pebbles(b, -.7, .7, 0); }));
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
EXTRA_OBST.wreck = wreckBoard; EXTRA_OBST.bigskull = bigSkull; EXTRA_OBST.skeleton = skeleton; EXTRA_OBST.wreckbike = wreckBike; EXTRA_OBST.coil = coil;
Object.assign(OBST, { wreck: { h: 0, duck: true }, bigskull: { h: .6 }, skeleton: { h: 99, long: 1.1 }, wreckbike: { h: .55 }, coil: { h: .6 } });

/* ---------- the cliffs coming down ---------- */
/* mesh.userData.fall drives it: a boulder leaping off the wall into one lane, or a rock column toppling across two */
function rockfallMesh(kind, side, lane) {
  const g = new THREE.Group(), piece = new THREE.Group();
  if (kind === 'column') {
    piece.add(tprop('column', b => { b.seed = 2101; crag(b, 0, 0, .46, .5, 4, 8); b.use('rock'); b.blob(0, .1, 0, .55, .3, .6, STRATA[2], .35, 0); }));
  } else piece.add(tprop('boulderred', b => { b.seed = 2111; b.use('rock'); b.blob(0, .6, 0, .7, .75, .65, STRATA[0], .4); b.blob(.3, .3, .3, .4, .35, .4, STRATA[3], .4, 0); b.blob(-.35, .25, -.2, .35, .3, .35, STRATA[6], .4, 0); }));
  g.add(piece, tprop('fallrubble', b => { b.seed = 2121; for (let i = 0; i < 9; i++) sharpRock(b, b.rnd(-.7, .7), b.rnd(-.6, .6), b.rnd(.07, .17)); }));
  g.userData.fall = { kind, side, piece, t: 0, from: side * 5.2 - lane * LANE };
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

/* ---------- what comes down the road here ---------- */
const DEAD_TYPES = ['wreck', 'wreck', 'bigskull', 'bigskull', 'skeleton', 'skeleton', 'wreckbike', 'wreckbike', 'coil'], DEAD_JUMPS = ['bigskull', 'wreckbike', 'coil'];
function deadRow(d) {
  const lanes = [-1, 0, 1].sort(() => Math.random() - .5);
  if (cliffNear(d) && Math.random() < .28) return void rockfall(d);
  const r = Math.random();
  if (r < .13) { swoop(d, lanes.slice(0, 1)); if (Math.random() < .5) coinRow(lanes[2], d - 3.6, 5); return; }
  if (r < .25) {   /* a rattler crossing */
    const dir = pick([-1, 1]), m = group(ANIMAL.snake()); m.children[0].rotation.y = dir * PI / 2; m.children[0].scale.set(1.45, 1.45, 1.45);
    add('obstacle', 'snake', -dir * 3, d, m, { h: CRITTERS.snake.h, crossing: { dir, target: pick([-1, 0, 1]), small: true } }); return;
  }
  if (G.score > 1200 && r < .36) return void fullRow(d, false);
  const n = Math.random() < .45 ? 2 : 1;
  for (let i = 0; i < n; i++) { const t = pick(DEAD_TYPES); add('obstacle', t, lanes[i], d, obstacleMesh(t, lanes[i]), { h: OBST[t].h, duck: OBST[t].duck, long: OBST[t].long }); }
  if (Math.random() < .55) coinRow(lanes[n], d - 3.6, 5);
}
