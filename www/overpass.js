'use strict';
/* Railway bridges that stretch right across the road, one on Canyon Road and one on Creek Street. The runner passes
   underneath while a train crosses. Both are built with the road running through x = 0 and are turned half about when
   the canyon or the creek is on the left. */
const RAIL_H = 8.5;                         /* top of the deck */
const STONES = ['#b08a68', '#9c7a5e', '#c29c78', '#8d6e56', '#a9876c', '#bd9270'];

/* a flattened arch: how high its underside is at x */
const archY = (A, x) => A.y0 + A.rise * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x - A.x) / A.a), A.n)), 1 / A.n);
/* a ring of wedge stones round the arch */
function voussoirs(b, A, thick, depth, count) {
  const at = i => { const t = PI - i / count * PI, c = Math.cos(t), s = Math.sin(t), p = 2 / A.n; return [A.x + A.a * Math.sign(c) * Math.pow(Math.abs(c), p), A.y0 + A.rise * Math.pow(Math.abs(s), p)]; };
  for (let i = 0; i < count; i++) {
    const p = at(i + .04), q = at(i + .96), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, h = thick * b.rnd(.88, 1.12);
    const nx = -dy / L * h, ny = dx / L * h, z = depth / 2 + b.rnd(-.07, .07), col = STONES[b.rnd(0, 6) | 0];
    const V = [[p[0], p[1]], [q[0], q[1]], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]], F = V.map(v => [v[0], v[1], z]), K = V.map(v => [v[0], v[1], -z]);
    b.use('rock'); b.quad(F[0], F[1], F[2], F[3], col); b.quad(K[1], K[0], K[3], K[2], col);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.quad(F[k], K[k], K[j], F[j], shadeHex(col, .82)); }
  }
}
/* rough coursed rock between x0 and x1, from the height under(x) up to the deck; every stone stands a little proud */
function masonry(b, x0, x1, under, depth) {
  const top = RAIL_H - .34, CH = .7;
  for (let row = 0, y1 = top; row < 22; row++, y1 -= CH) {
    for (let x = x0; x < x1 - .02;) {
      const w = Math.min(x1 - x, b.rnd(.6, 1.45)), lo = Math.max(y1 - CH, Math.min(under(x), under(x + w / 2), under(x + w)));
      if (lo < y1 - .07) { const h = y1 - lo, col = STONES[b.rnd(0, 6) | 0]; b.use('rock'); b.box(x + w / 2, (lo + y1) / 2, 0, w - .07, h - .06, depth + b.rnd(-.25, .2), col);
        /* most faces carry a rounded boulder, so that it reads as rock and not as brick */
        for (const z of [-1, 1]) if (b.rnd() < .7) b.blob(x + w / 2 + b.rnd(-.06, .06), (lo + y1) / 2, z * depth * .47, w * .46, h * .46, .3, col, .24, 0); }
      x += w;
    }
  }
}
function railsOnDeck(b, from, to) {
  b.use('plankh'); for (let x = from; x < to; x += 1) b.box(x, RAIL_H + .03, 0, .34, .08, 2.2, '#6b4226');
  b.use('metal'); for (const z of [-.7, .7]) b.box((from + to) / 2, RAIL_H + .12, z, to - from, .1, .12, '#8d9299');
}

/* Creek Street: a bridge of rock. One wide arch takes the road and the creek together, lower arches carry on either side */
function stoneBridge() {
  return tprop('over_stone', b => {
    const main = { x: 4.35, a: 9.5, y0: 1.2, rise: 5.9, n: 2.6 }, ring = .72;
    const sides = [];
    for (let k = 0; k < 5; k++) for (const [edge, s] of [[-7.55, -1], [16.25, 1]]) sides.push({ x: edge + s * (4.3 + k * 10.1), a: 4.3, y0: 2.1, rise: 4.5, n: 2.1 });
    for (const [A, d, count] of [[main, 2.7, 34], ...sides.map(A => [A, 2.5, 15])]) {
      voussoirs(b, A, A === main ? ring : .55, d, count);
      masonry(b, A.x - A.a, A.x + A.a, x => archY(A, x) + (A === main ? ring : .55) - .25, 2.15);
    }
    /* piers, from the river bed to the deck, with a wider rocky foot and a cap where the arches spring */
    const piers = [[-6.35, 2.4, 3.1], [15.05, 2.4, 3.1]];
    for (let k = 1; k <= 5; k++) piers.push([-7.55 - k * 10.1 + .75, 1.5, 2.6], [16.25 + k * 10.1 - .75, 1.5, 2.6]);
    for (const [x, w, d] of piers) {
      masonry(b, x - w / 2, x + w / 2, () => -2.2, d);
      const spring = w > 2 ? 1.2 : 2.1;
      b.use('stone').box(x, spring - .1, 0, w + .3, .26, d + .3, '#c8ab8a'); b.box(x, .25, 0, w + .45, .7, d + .5, '#8f735c');
      b.use('rock'); for (let k = 0; k < (w > 2 ? 9 : 4); k++) { const s = b.rnd(.25, .6); b.blob(x + b.rnd(-w * .8, w * .8), b.rnd(-.15, .1), (k % 2 ? 1 : -1) * b.rnd(d / 2, d / 2 + .7), s, s * .7, s, STONES[b.rnd(0, 6) | 0], .3, 0); }
    }
    /* coping, then a low kerb of blocks along both edges of the deck */
    b.use('stone').box(0, RAIL_H - .17, 0, 124, .34, 2.95, '#bfa283');
    for (let x = -61; x < 61; x += 1.5) for (const z of [-1.38, 1.38]) { b.use('rock').box(x + b.rnd(-.1, .1), RAIL_H + .18, z, b.rnd(.9, 1.3), b.rnd(.28, .4), .28, STONES[b.rnd(0, 6) | 0]); }
    railsOnDeck(b, -62, 62);
  });
}

/* Canyon Road: a black steel arch, footed in the cliff on one side and on a tall pier out in the canyon */
function steelBridge() {
  return tprop('over_steel', b => {
    const A = { x: 5, a: 12, y0: .8, rise: 6.1, n: 2.3 }, DECKLOW = RAIL_H - .75, STEEL = '#3d3a3c', DARKSTEEL = '#2e2b2e', Z = [-1.15, 1.15];
    const bar = (p, q, r, col = STEEL) => b.use('metal').tube(p, q, r, col, r, 4);
    /* deck girders and the guard rail */
    for (const z of Z) { b.use('metal').box(16, RAIL_H - .1, z, 92, .2, .3, STEEL); b.box(16, DECKLOW, z, 92, .18, .22, DARKSTEEL); bar([-30, RAIL_H + .95, z * 1.12], [62, RAIL_H + .95, z * 1.12], .045); }
    for (let x = -30; x <= 62; x += 2) for (const z of Z) { bar([x, DECKLOW, z], [x, RAIL_H, z], .08, DARKSTEEL); bar([x, RAIL_H, z * 1.12], [x, RAIL_H + .95, z * 1.12], .04); if (x < 62) bar([x, x % 4 ? RAIL_H - .15 : DECKLOW, z], [x + 2, x % 4 ? DECKLOW : RAIL_H - .15, z], .055); }
    b.use('metal').box(16, RAIL_H - .04, 0, 92, .06, 2.3, '#4a3a30');
    /* the arch: two ribs, with posts and crossed bracing up to the deck */
    const N = 16, xs = Array.from({ length: N + 1 }, (_, i) => { const t = PI - i / N * PI, c = Math.cos(t); return A.x + A.a * Math.sign(c) * Math.pow(Math.abs(c), .9); });
    for (const z of Z) for (let i = 0; i < N; i++) {
      const p = [xs[i], archY(A, xs[i]), z], q = [xs[i + 1], archY(A, xs[i + 1]), z];
      bar(p, q, .24);
      const up = i < N / 2 ? [q, [p[0], DECKLOW, z]] : [p, [q[0], DECKLOW, z]];
      if (DECKLOW - Math.max(p[1], q[1]) > .5) bar(up[0], up[1], .09);
    }
    for (let i = 0; i <= N; i++) {
      const x = xs[i], y = archY(A, x);
      for (const z of Z) bar([x, y, z], [x, DECKLOW, z], .12);
      bar([x, y, -1.15], [x, y, 1.15], .08, DARKSTEEL);
      if (i < N) bar([x, y, Z[i % 2]], [xs[i + 1], archY(A, xs[i + 1]), Z[1 - i % 2]], .05, DARKSTEEL);
    }
    /* footings: rock and concrete */
    b.use('rock').box(17.2, -8.4, 0, 2, 17.6, 3.2, '#b98a68'); b.box(17.2, .5, 0, 2.5, .6, 3.6, '#d0a47e'); b.box(17.2, -15.5, 0, 3, 2.2, 4.2, '#9c6c50');
    b.box(-7.2, .2, 0, 2.1, 1.4, 3.4, '#b98a68'); b.use('rock'); for (let k = 0; k < 10; k++) b.blob(k < 5 ? -7.4 + b.rnd(-.9, .5) : 17.2 + b.rnd(-2.2, 2.2), k < 5 ? .1 : -15.8, (k % 2 ? 1 : -1) * b.rnd(1.7, 2.6), .7, .6, .7, '#b4704a', .3, 0);
    b.use('rock').box(17.2, 3.4, 0, .9, 5.3, 2.5, '#7a5a4a');
    /* trestle towers carry the line on across the canyon */
    for (let x = 27; x <= 57; x += 10) {
      for (const z of Z) { bar([x - 1.4, -16.4, z * 1.5], [x - .7, DECKLOW, z], .17); bar([x + 1.4, -16.4, z * 1.5], [x + .7, DECKLOW, z], .17);
        for (let y = -16; y < DECKLOW - 4; y += 6) { const w = k => 1.4 - .7 * (k + 16.4) / (DECKLOW + 16.4); bar([x - w(y), y, z], [x + w(y + 6), y + 6, z], .07, DARKSTEEL); bar([x + w(y), y, z], [x - w(y + 6), y + 6, z], .07, DARKSTEEL); bar([x - w(y), y, z], [x + w(y), y, z], .08); } }
    }
    railsOnDeck(b, -30, 62);
  });
}
/* where the line runs into the cliff: a timbered stone tunnel mouth. It faces +x */
function portal() {
  return tprop('over_portal', b => {
    for (const z of [-1.85, 1.85]) { b.use('stone').box(0, RAIL_H + 1.6, z, 1.9, 4, .7, '#bfa283'); b.box(0, RAIL_H - .55, z, 2.2, .9, 1, '#a58668'); }
    b.use('stone').box(0, RAIL_H + 3.9, 0, 2.1, .8, 4.7, '#c8ab8a'); b.box(0, RAIL_H + 4.45, 0, 1.8, .34, 3.6, '#a58668');
    b.use('plankv'); for (const z of [-1.38, 1.38]) b.box(.8, RAIL_H + 1.7, z, .28, 3.4, .28, '#5a3a24'); b.box(.8, RAIL_H + 3.4, 0, .3, .3, 3.1, '#5a3a24');
    b.use('plain').quad([-.3, RAIL_H, -1.5], [-.3, RAIL_H, 1.5], [-.3, RAIL_H + 3.5, 1.5], [-.3, RAIL_H + 3.5, -1.5], '#140c08');
    b.use('rock'); for (let k = 0; k < 18; k++) { const s = b.rnd(.6, 1.2); b.blob(b.rnd(-1.7, -.8), RAIL_H + b.rnd(-1, 4), (k % 2 ? 1 : -1) * b.rnd(2.4, 3), s, s * .8, s, ['#a8502f', '#c96a3c', '#d9895a', '#b55a34'][k % 4], .3, 0); }
  });
}

/* the whole crossing: bridge, train and, in the canyon, the tunnel mouth. side is where the water or the drop is */
function overpass(kind, side, w, dir) {
  const g = new THREE.Group(), turn = side > 0 ? 0 : PI, bridge = kind === 'canyon' ? steelBridge() : kind === 'apache' ? drystoneBridge() : stoneBridge();
  bridge.rotation.y = turn; bridge.frustumCulled = false; g.add(bridge);
  if (kind === 'apache') { g.userData.over = { train: null }; return g; }        /* a footbridge: no trains in the village */
  const train = trainMesh(); for (let i = WAGONS.length; i < 8; i++) { const m = carMesh(i); m.position.x = 5.1 - i * 4.05; train.add(m); }
  train.rotation.y = dir > 0 ? 0 : PI; train.position.y = RAIL_H + .1; g.add(train);
  if (kind === 'canyon') { const p = portal(); p.rotation.y = turn; p.position.x = -side * (wallBase(w) + 2.3); g.add(p); }
  /* a train leaving the canyon's tunnel is given a head start, or it would still be inside the cliff as the runner gets there */
  g.userData.over = { train, dir, lead: kind === 'canyon' && dir === side ? 17 : 6.5, in: false, out: false };
  return g;
}
/* the train moves with the runner's approach, so that it is always overhead as they pass beneath */
function updateOverpass(o) {
  const u = o.mesh.userData.over;
  if (!u.train) return;
  u.train.position.x = u.dir * (u.lead - .34 * o.d);
  if (!u.in && o.d < 105) { u.in = true; Sound.play('horn'); }
  if (!u.out && o.d < -1) { u.out = true; Sound.play('horn2'); }
}
const overRail = (d, m) => objs.some(o => o.kind === 'overpass' && Math.abs(o.d - d) < m);
/* twice on each visit to Canyon Road and to Creek Street: a little way in, and again from about half way. The two
   trains run opposite ways */
function overpassPlan() {
  const kind = G.streetIndex === 1 ? 'canyon' : G.streetIndex === 2 ? 'creek' : G.streetIndex === APACHE_STREET ? 'apache' : null;
  if (!kind) return;
  const visit = G.nextArch.score;
  if (G.overSeen !== visit) { G.overSeen = visit; G.overCount = 0; G.overDue = G.dist + 260; G.overDir = pick([-1, 1]); }
  const d = 170;
  if (G.overCount >= 2 || G.dist < G.overDue || (G.overCount === 1 && G.score < visit - 5500) || G.cross || crossSoon(350) || overRail(d, 400)) return;
  if (objs.some(o => (o.kind === 'bridge' && Math.abs(o.d - d) < 45) || ((o.kind === 'arch' || o.kind === 'board') && Math.abs(o.d - d) < 30))) return;
  const side = kind === 'canyon' ? canyonSide(d, -45) : kind === 'creek' ? creekSide(d, -12) || creekSide(d + 30) || 1 : 1;
  if (!side) return;
  add('overpass', 'overpass', 0, d, overpass(kind, side, G.dist + d, G.overDir));
  G.overCount++; G.overDir = -G.overDir; G.overDue = G.dist + 900;
}
