'use strict';
/* Two streets with a look of their own.
   Cottonwood Road: a leafy home quarter. Great cottonwoods on both sides, drifting cotton, fallen leaves, a dry ditch.
   Boot Hill Road: a long climb over bare gravel, past graves, gallows and ruins. */
const onCotton = () => G.streetIndex === 3, onBoot = () => G.streetIndex === 4;

/* ---------- small things ---------- */
/* a tuft of grass blades */
function tuft(b, x, z, h, cols, n = 9) { b.use('straw'); for (let j = 0; j < n; j++) { const a = b.rnd(0, TAU), q = b.rnd(.02, .16), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; b.tri([px - .026, 0, pz], [px + .026, 0, pz], [px + Math.cos(a) * q * 1.4, h * b.rnd(.6, 1.2), pz + Math.sin(a) * q * 1.4], cols[j % cols.length]); } }
/* a little heap of cotton */
function fluffAt(b, x, y, z, s = .1) { b.use('plain'); for (let k = 0; k < 4; k++) b.blob(x + b.rnd(-s, s), y + b.rnd(0, s * .6), z + b.rnd(-s, s), s * b.rnd(.5, .9), s * .55, s * b.rnd(.5, .9), k % 2 ? '#ffffff' : '#f1f0e8', .35, 0); }
const LEAF = ['#e0b32e', '#c99a24', '#a9b23a', '#7f9c38', '#e8c94a', '#b4792a'];
function leafAt(b, x, z, s = .09) { const a = b.rnd(0, TAU), c = Math.cos(a) * s, n = Math.sin(a) * s, y = b.rnd(.028, .045); b.use('plain'); b.quad([x - c, y, z - n], [x + n * .55, y + .012, z - c * .55], [x + c, y, z + n], [x - n * .55, y, z + c * .55], LEAF[b.rnd(0, LEAF.length) | 0]); }
function flowers(b, x, z, w, d, n = 14) {
  b.use('leaves'); for (let k = 0; k < n / 2; k++) b.blob(x + b.rnd(-w, w), .1, z + b.rnd(-d, d), .15, .12, .15, '#5f8f34', .35, 0);
  b.use('plain'); for (let k = 0; k < n; k++) { const px = x + b.rnd(-w, w), pz = z + b.rnd(-d, d), h = b.rnd(.2, .42); b.tube([px, 0, pz], [px, h, pz], .012, '#557f2a', .01, 3); b.blob(px, h + .04, pz, .065, .05, .065, ['#e2483a', '#f4d03a', '#a86cc8', '#f48ab0', '#f6f2e4', '#5f8fd8'][b.rnd(0, 6) | 0], .3, 0); }
}
function picket(b, x0, x1, z, col = '#ece2c8') { b.use('plankv'); for (let x = x0; x <= x1 + .01; x += .28) { b.box(x, .34, z, .09, .68, .05, col); b.tri([x - .045, .68, z + .026], [x + .045, .68, z + .026], [x, .8, z + .026], col); } b.use('plankh'); for (const y of [.22, .52]) b.box((x0 + x1) / 2, y, z - .04, x1 - x0, .07, .04, col); }
/* a footing that reaches into the ground, so nothing floats on a slope */
const footing = (b, w, d, z = 0, col = '#8d7d68') => b.use('stone').box(0, -.45, z, w, .9, d, col);
function chimney(b, x, z, top) { b.use('brick').box(x, top / 2, z, .46, top, .46, '#b0624a'); b.use('stone').box(x, top + .06, z, .6, .14, .6, '#8d8070'); }
function windowBox(b, x, y, z) { b.use('plankh').box(x, y, z + .1, .95, .18, .24, '#8a5a36'); b.use('plain'); for (let k = 0; k < 8; k++) { b.blob(x - .38 + k * .11, y + .14, z + .12, .07, .06, .07, '#5f8f34', .3, 0); b.blob(x - .38 + k * .11, y + .21, z + .14, .045, .045, .045, k % 3 ? '#e2483a' : '#f4d03a', .2, 0); } }

/* ---------- cottonwoods ---------- */
function cottonwoodModel(b, v) {
  b.seed = 331 + v * 97;
  const top = 4.6 + v * .25, bark = '#8d8272', greens = ['#6f9e3c', '#86b044', '#5c8c34', '#a4bc48', '#c9c04a'];
  b.use('bark').tube([0, -.5, 0], [b.rnd(-.15, .15), 2.3, 0], .46, bark, .3, 9);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + v, q = .55; b.tube([Math.cos(a) * q, -.2, Math.sin(a) * q], [0, .55, 0], .1, bark, .2, 5); }
  const ends = [[-1.7, top, .2], [1.6, top + .3, -.3], [.1, top + 1.5, .1], [-.5, top + .2, 1.5], [.4, top, -1.6]];
  for (const e of ends) { const m = [e[0] * .45, (2.2 + e[1]) / 2 + .3, e[2] * .45]; b.tube([0, 2.1, 0], m, .24, bark, .15, 7); b.tube(m, e, .15, bark, .07, 6); }
  b.use('leaves');
  for (const e of ends) for (let k = 0; k < 4; k++) b.blob(e[0] + b.rnd(-.9, .9), e[1] + b.rnd(-.25, .75), e[2] + b.rnd(-.9, .9), b.rnd(.75, 1.2), b.rnd(.5, .75), b.rnd(.75, 1.2), greens[(k + v + (e[0] > 0 ? 1 : 0)) % (k === 3 ? 5 : 3)], .42, 0);
  for (let k = 0; k < 5; k++) fluffAt(b, b.rnd(-2, 2), top + b.rnd(-.3, 1.4), b.rnd(-1.8, 1.8), .13);
  for (let k = 0; k < 6; k++) fluffAt(b, b.rnd(-.8, .8), 0, b.rnd(-.8, .8), .09);
}
const cottonwood = () => { const v = Math.random() * 3 | 0; return tprop('cottonwood' + v, b => cottonwoodModel(b, v)); };

/* ---------- the homes and trades of Cottonwood Road (all face +Z) ---------- */
const signed = (mesh, text, w, y, z) => group(mesh, at(sign(text, w, .5), 0, y, z));
const HOMES = {
  school: () => signed(tprop('school', b => {
    footing(b, 4.6, 3.4, -.3); shell(b, 'plankh', '#b9483a', 4.4, 3); gable(b, 0, 3, -.3, 4.4, 3.4, 1.35, '#5f5a56', { alongZ: true, wall: '#b9483a', wallMat: 'plankh', eave: .25 });
    door(b, 0, 1.44, 1, 1.95, '#f0e2c0'); for (const x of [-1.45, 1.45]) pane(b, x, 1.55, 1.43, .85, 1.25);
    b.use('plankh').box(0, 4.5, .9, .9, .55, .9, '#e9e2d2'); for (const x of [-.38, .38]) for (const z of [.52, 1.28]) b.box(x, 5.05, z, .1, .6, .1, TRIMC); b.use('shingle').tube([0, 5.34, .9], [0, 5.95, .9], .75, '#5f5a56', .02, 4); b.use('plain').tube([0, 5.3, .9], [0, 4.92, .9], .07, '#c99a3a', .24, 9);
    b.use('plain').tube([2.55, -.3, 2], [2.55, 4.2, 2], .035, '#d9d2c0', .03, 5); b.quad([2.55, 4.15, 2], [3.4, 4.05, 2], [3.4, 3.6, 2], [2.55, 3.65, 2], '#b5433a'); b.box(2.78, 4, 2.02, .4, .24, .01, '#3f5f9a');
    b.use('stone').box(0, .08, 1.85, 1.6, .16, .7, '#c3b49c'); flowers(b, -1.6, 1.95, .6, .2, 10); flowers(b, 1.6, 1.95, .6, .2, 10); }), 'SCHOOLHOUSE', 2.4, 2.72, 1.5),
  apothecary: () => signed(tprop('apothecary', b => {
    footing(b, 4.6, 3.4, -.3); shell(b, 'plankv', '#6f9a8e', 4.4, 3.1); b.use('plankh').box(0, 3.55, 1.3, 4.4, .9, .2, '#6f9a8e'); cornice(b, 4.05, 4.4); gable(b, 0, 3.1, -.6, 4.4, 2.9, .8, '#8a5540', { alongZ: true, wall: '#6f9a8e', eave: .15 });
    porch(b, 4.4, '#7a4a3a', { y: 2.35 }); door(b, -1.1, 1.44, .9, 2, '#3a5a50');
    b.use('plain').box(.9, 1.45, 1.43, 1.9, 1.35, .05, '#2a3a40'); b.use('plankh'); for (const y of [.98, 1.5]) b.box(.9, y, 1.5, 1.85, .06, .14, '#c9a577');
    b.use('plain'); for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { const x = .14 + k * .22, y = 1.01 + r * .52, col = ['#e2483a', '#3f8ad0', '#58b05a', '#e8b23a', '#a86cc8'][(k + r * 2) % 5]; b.tube([x, y, 1.52], [x, y + .24, 1.52], .075, col, .065, 6); b.tube([x, y + .24, 1.52], [x, y + .34, 1.52], .03, col, .03, 5); }
    b.box(1.85, 2.05, 2.8, .5, .5, .06, '#f4efe0'); b.box(1.85, 2.05, 2.85, .32, .1, .02, '#c8362c'); b.box(1.85, 2.05, 2.85, .1, .32, .02, '#c8362c');
    for (const x of [-2, 2]) { b.use('adobe').tube([x, .26, 2.4], [x, .6, 2.4], .15, '#c06a42', .22, 8); b.use('leaves').blob(x, .78, 2.4, .28, .24, .28, '#5f8f34', .3, 0); } }), 'APOTHECARY', 2.9, 3.58, 1.45),
  boarding: () => signed(tprop('boarding', b => {
    footing(b, 5.6, 3.4, -.3); shell(b, 'plankh', '#d9b980', 5.4, 4.3); gable(b, 0, 4.3, -.3, 5.4, 3.4, 1.25, '#8a4a3a', { wall: '#d9b980', wallMat: 'plankh', eave: .3 });
    porch(b, 5.4, '#6f6a5a', { y: 2.4 }); door(b, 0, 1.44, .95, 2.05, '#5a3a28'); for (const x of [-1.8, 1.8]) pane(b, x, 1.35, 1.43, .9, 1.05, TRIMC, '#4a6a4a');
    for (const x of [-1.95, -.65, .65, 1.95]) pane(b, x, 3.55, 1.43, .62, .8, TRIMC, '#4a6a4a');
    chimney(b, -2.2, -.8, 5.9); chimney(b, 2.2, -.8, 5.9); b.use('plankh').box(1.9, .5, 2.2, 1, .08, .42, WOOD); for (const x of [1.5, 2.3]) b.box(x, .32, 2.2, .08, .35, .36, DARK); barrel(b, -2.3, 2.3, .26, .8); }), 'BOARDING HOUSE', 2.8, 2.98, 1.48),
  cottage: (v = Math.random() * 3 | 0) => tprop('cottage' + v, b => {
    const col = ['#e9e2d2', '#c9d6c0', '#e8c9a0'][v], roof = ['#9a4a38', '#5f6a58', '#7a5240'][v]; b.seed = 41 + v * 13;
    footing(b, 3.8, 3, -.5); shell(b, 'plankh', col, 3.6, 2.4, -.5, 2.8); gable(b, 0, 2.4, -.5, 3.6, 2.8, 1.3, roof, { alongZ: v === 1, wall: col, wallMat: 'plankh', eave: .3 });
    door(b, v === 2 ? .7 : -.7, .93, .8, 1.7, ['#4f6a8a', '#8a3f34', '#4f6a4a'][v]); const wx = v === 2 ? -.8 : .8; pane(b, wx, 1.35, .93, .9, .85, TRIMC, roof); windowBox(b, wx, .78, .93);
    chimney(b, 1.4, -1.1, 4.1); picket(b, -2.5, -1.3, 2.1); picket(b, 1.3, 2.5, 2.1); flowers(b, -1.8, 1.65, .55, .25, 12); flowers(b, 1.8, 1.65, .55, .25, 12);
    b.use('stone'); for (let k = 0; k < 4; k++) b.box(v === 2 ? .7 : -.7, .02, 1.2 + k * .32, .5, .04, .24, '#b9a990'); }),
  carpenter: () => signed(tprop('carpenter', b => {
    footing(b, 5, 3.4, -.3); b.use('plankv').box(0, 1.6, -1.5, 4.8, 3.2, 1, '#b08458'); for (const x of [-2.3, 2.3]) b.box(x, 1.4, -.1, .2, 2.8, 2, '#a57848');
    b.use('plankh'); for (const x of [-2.3, 2.3]) b.box(x, 1.5, 1.5, .18, 3, .18, DARK); b.box(0, 3, 1.5, 5, .22, .22, DARK); gable(b, 0, 3.1, -.3, 5, 3.6, 1.1, '#8a6a50', { wall: '#b08458' });
    b.use('plankh').box(-.7, .85, .5, 1.9, .14, .7, '#d0a468'); for (const x of [-1.55, .15]) b.box(x, .4, .5, .14, .8, .6, DARK); b.box(-.7, .98, .5, 1.1, .08, .26, '#e8c48a'); b.use('plain').box(-.2, 1.02, .55, .34, .08, .16, IRON);
    b.use('plankh'); for (const x of [.95, 1.75]) { b.tube([x - .2, 0, 1.2], [x, .6, 1.2], .045, WOOD, .045, 4); b.tube([x + .2, 0, 1.2], [x, .6, 1.2], .045, WOOD, .045, 4); } b.box(1.35, .66, 1.2, 1.5, .1, .3, '#e0b57a');
    b.use('plankv'); for (let k = 0; k < 5; k++) b.tube([1.3 + k * .18, 0, -.6], [1.45 + k * .19, 2.5 - (k % 2) * .4, -.98], .07, k % 2 ? '#e0b57a' : '#c9995c', .07, 4);
    for (let k = 0; k < 4; k++) { const x = -1.8 + k * .5; b.use('plain').box(x, 2.1, -.96, .06, .55, .05, WOOD); b.box(x, 2.4, -.94, .28, .12, .06, IRON); }
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) b.use('plankh').box(-1.7, .07 + k * .14, 1.5 + j * .24, 1.4, .1, .2, '#dcae72');
    b.use('soil').blob(.5, .04, 1.7, .6, .14, .4, '#e8c48a', .35, 0); }), 'CARPENTER', 2.4, 3.42, 1.66),
  feed: () => signed(tprop('feedstore', b => {
    footing(b, 5, 3.4, -.3); shell(b, 'plankv', '#8f9a58', 4.8, 3); gable(b, 0, 3, -.3, 4.8, 3.4, 1.4, '#7a5a40', { alongZ: true, wall: '#8f9a58', eave: .25 });
    door(b, -.4, 1.44, 1.5, 2.2, '#6f4a2c'); pane(b, 1.55, 1.5, 1.43, .9, 1); b.use('plain').box(0, 3.55, 1.45, .7, .6, .05, '#2a160c'); b.use('straw').blob(0, 3.32, 1.5, .34, .18, .14, '#eec855', .3, 0);
    for (const [x, y, z] of [[1.1, 0, 2], [1.6, 0, 2.15], [2.1, 0, 1.95], [1.35, .48, 2.05], [1.85, .48, 2.05]]) sack(b, x, z, y);
    b.use('straw'); for (const [x, y, r] of [[-2, .26, .2], [-1.95, .75, -.15], [-1.2, .26, -.1]]) b.box(x, y, 2.1, .85, .48, .5, '#e6bc48', r);
    chicken(b, -.4, 2.6); chicken(b, .6, 2.45, -1); }), 'FEED STORE', 2.6, 2.75, 1.52),
  bakery: () => signed(tprop('bakery', b => {
    footing(b, 4.6, 3.4, -.3); shell(b, 'adobe', '#f0d9ac', 4.4, 3.1); b.use('adobe').box(0, 3.5, 1.3, 4.4, .8, .22, '#f0d9ac'); cornice(b, 3.95, 4.4); gable(b, 0, 3.1, -.6, 4.4, 2.9, .9, '#a0503a', { wall: '#f0d9ac', eave: .2 });
    chimney(b, 1.7, -1.3, 5.2); door(b, -1.35, 1.44, .9, 2.05, '#8a3f34'); b.use('plain').box(.75, 1.45, 1.43, 2.2, 1.2, .05, '#3a2a1c');
    b.use('plankh'); for (const y of [1, 1.55]) b.box(.75, y, 1.55, 2.1, .07, .22, '#c9a577'); b.box(.75, .78, 1.6, 2.4, .1, .34, '#8a5a36');
    b.use('soil'); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) b.blob(-.12 + k * .34, 1.13 + r * .55, 1.58, .15, .1, .09, ['#d89a48', '#c8823a', '#e8b868'][(k + r) % 3], .08, 0);
    for (let k = 0; k < 10; k++) { const x = -2.25 + k * .45; b.use('plain').quad([x, 2.3, 2.3], [x + .45, 2.3, 2.3], [x + .45, 2.75, 1.45], [x, 2.75, 1.45], k % 2 ? '#f4efe2' : '#c9513f'); b.tri([x, 2.3, 2.31], [x + .45, 2.3, 2.31], [x + .22, 2.1, 2.31], k % 2 ? '#f4efe2' : '#c9513f'); }
    b.use('plankh').box(1.6, .5, 2.2, .9, .08, .55, '#a9784a'); for (const x of [1.25, 1.95]) b.box(x, .25, 2.2, .08, .5, .45, DARK); b.use('soil'); for (let k = 0; k < 4; k++) b.blob(1.3 + k * .2, .63, 2.2, .1, .09, .14, '#d89a48', .1, 0); barrel(b, -2.2, 2.0, 0, .75); }), 'BAKERY', 1.9, 3.5, 1.44),
  church: () => PLACES[1](), chapel: () => PLACES[2](),
  garden: () => { const v = Math.random() * 2 | 0; return tprop('garden' + v, b => {
    b.seed = 613 + v * 41; b.use('soil').box(0, 0, 0, 5, .05, 3, '#8a6a44'); picket(b, -2.6, 2.6, 1.6); flowers(b, -1.3, .5, 1, .8, 26); flowers(b, 1.4, .2, .9, .9, 20);
    b.use('bark').tube([.2 - v, -.3, -.8], [.25 - v, 1.6, -.8], .15, '#8a6244', .09, 7); b.use('leaves'); for (let k = 0; k < 6; k++) b.blob(.25 - v + b.rnd(-.6, .6), 2 + b.rnd(-.35, .5), -.8 + b.rnd(-.5, .5), .7, .55, .7, ['#6f9e3c', '#86b044', '#5c8c34'][k % 3], .4, 0);
    for (const x of [-2.2, 2.2]) for (let k = 0; k < 3; k++) b.blob(x + b.rnd(-.3, .3), .35, -.6 + b.rnd(-.5, .5), .42, .4, .42, ['#4f7a2e', '#6a8c34'][k % 2], .4, 0); }); }
};
let homeBag = [];
/* drawn from a shuffled bag, so that every trade turns up */
function nextHome() {
  if (!homeBag.length) homeBag = ['church', 'chapel', 'school', 'apothecary', 'boarding', 'cottage', 'cottage', 'cottage', 'carpenter', 'feed', 'bakery', 'garden', 'garden'].sort(() => Math.random() - .5);
  return homeBag.pop();
}
/* the lip of the road: leaves, dry grass, a little dry ditch and here and there a rail fence with cotton caught in it */
function cottonVerge(side) {
  const v = Math.random() * 3 | 0, fence = v === 0;
  return tprop('cverge' + v + side, b => {
    b.seed = 211 + v * 59; const X = x => side * x;
    b.use('soil'); b.quad([X(.45), .03, -5], [X(1.15), .03, -5], [X(1.15), .03, 5], [X(.45), .03, 5], '#6f5238'); b.quad([X(.62), .034, -5], [X(.98), .034, -5], [X(.98), .034, 5], [X(.62), .034, 5], '#4f3826');
    for (const [a, c] of [[.3, .5], [1.1, 1.34]]) for (let k = 0; k < 10; k++) { const z = -5 + k, h = b.rnd(.08, .16); b.quad([X(a), 0, z], [X((a + c) / 2), h, z + .5], [X((a + c) / 2), h, z + .5], [X(c), 0, z], '#a8845a'); b.tri([X(a), 0, z], [X((a + c) / 2), h, z + .5], [X(a), 0, z + 1], '#a8845a'); b.tri([X(c), 0, z], [X((a + c) / 2), h, z + .5], [X(c), 0, z + 1], '#8f6c48'); }
    for (let i = 0; i < 12; i++) tuft(b, X(b.rnd(-.2, .4)), b.rnd(-4.9, 4.9), b.rnd(.12, .3), ['#c9b05a', '#a8a046', '#d9c274']);
    for (let i = 0; i < 14; i++) tuft(b, X(b.rnd(1.35, 2.3)), b.rnd(-4.9, 4.9), b.rnd(.16, .36), ['#8aa23c', '#b9ae52', '#6f9032']);
    for (let i = 0; i < 70; i++) leafAt(b, X(b.rnd(-.9, 2)), b.rnd(-5, 5));
    for (let i = 0; i < 6; i++) fluffAt(b, X(b.rnd(.6, 1)), .02, b.rnd(-4.8, 4.8), .09);
    if (fence) { rails(b, [X(1.55), -5], [X(1.55), 5], 4); for (let i = 0; i <= 4; i++) { fluffAt(b, X(1.4), .02, -5 + i * 2.5, .17); fluffAt(b, X(1.55), .74, -5 + i * 2.5 + .25, .08); } }
  });
}

/* ---------- Boot Hill ---------- */
const DRY = ['#d8b84e', '#c4a23e', '#e4cc6a'], DEADWOOD = ['#7a6a5a', '#948472', '#63544a'], BONE = '#e9e0c8';
function sharpRock(b, x, z, s) { b.use('rock'); b.blob(x, s * .4, z, s * b.rnd(.7, 1.1), s * b.rnd(.6, 1.3), s * b.rnd(.7, 1.1), ['#8d8074', '#a3907c', '#73685e', '#9a7a60'][b.rnd(0, 4) | 0], .55, 0); }
function gravel(b, x0, x1, n, s = .07) { b.use('rock'); for (let i = 0; i < n; i++) { const q = b.rnd(.025, s); b.blob(b.rnd(x0, x1), q * .35, b.rnd(-5, 5), q, q * .6, q, ['#8d8074', '#b0a08a', '#6f645a'][i % 3], .5, 0); } }
function snag(b, x, z, h) {
  const col = DEADWOOD[b.rnd(0, 3) | 0]; b.use('bark'); const lean = b.rnd(-.5, .5), mid = [x + lean * .4, h * .55, z], tip = [x + lean, h, z + b.rnd(-.3, .3)];
  b.tube([x, -.4, z], mid, .2, col, .13, 7); b.tube(mid, tip, .13, col, .02, 6);
  for (let k = 0; k < 6; k++) { const y = h * b.rnd(.3, .85), s = k % 2 ? 1 : -1, a = [x + lean * y / h, y, z], e = [a[0] + s * b.rnd(.4, 1.1), y + b.rnd(-.1, .8), z + b.rnd(-.6, .6)], f = [e[0] + s * b.rnd(.1, .5), e[1] + b.rnd(-.4, .5), e[2] + b.rnd(-.3, .3)]; b.tube(a, e, .065, col, .035, 5); b.tube(e, f, .035, col, .008, 4); b.tube(e, [e[0], e[1] + b.rnd(.2, .5), e[2] + b.rnd(-.3, .3)], .022, col, .006, 3); }
}
/* a mesquite bush gone grey: many crooked stems from one root */
function deadBush(b, x, z, s) { b.use('bark'); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + b.rnd(-.3, .3), q = s * b.rnd(.35, .8), m = [x + Math.cos(a) * q * .5, s * b.rnd(.4, .7), z + Math.sin(a) * q * .5], e = [x + Math.cos(a) * q + b.rnd(-.2, .2), s * b.rnd(.6, 1.15), z + Math.sin(a) * q]; b.tube([x, -.1, z], m, .045 * s, DEADWOOD[k % 3], .025 * s, 4); b.tube(m, e, .025 * s, DEADWOOD[k % 3], .007, 3); b.tube(m, [m[0] + b.rnd(-.3, .3) * s, m[1] + b.rnd(.1, .45) * s, m[2] + b.rnd(-.3, .3) * s], .015, DEADWOOD[(k + 1) % 3], .005, 3); } }
function sage(b, x, z, s) { b.use('leaves'); for (let k = 0; k < 5; k++) b.blob(x + b.rnd(-s, s) * .6, s * .45 + b.rnd(-.05, .15), z + b.rnd(-s, s) * .6, s * .55, s * .45, s * .55, ['#8f9a80', '#a5ae92', '#7a8670'][k % 3], .55, 0); }
function pear(b, x, z, s) {
  b.use('cactus'); const pads = [[0, .3, 0], [-.32, .68, .05], [.3, .72, -.04], [-.45, 1.08, 0], [.1, 1.12, .06], [.55, 1.04, 0]];
  for (const [px, py, pz] of pads) b.blob(x + px * s, py * s, z + pz * s, .25 * s, .34 * s, .09 * s, '#6f9a52', .08);
  b.use('plain'); for (const [px, py, pz] of pads.slice(3)) b.blob(x + px * s, (py + .34) * s, z + pz * s, .07 * s, .09 * s, .07 * s, '#c8385a', .2, 0);
}
function saguaro(b, x, z, h) { b.use('cactus'); const c = '#5f8a4a'; b.tube([x, -.3, z], [x, h, z], .22, c, .2, 8); b.blob(x, h, z, .2, .18, .2, c, .04); for (const [s, y] of [[-1, h * .45], [1, h * .6]]) { b.tube([x, y, z], [x + s * .55, y + .1, z], .12, c, .12, 7); b.tube([x + s * .55, y + .1, z], [x + s * .57, y + h * .3, z], .12, c, .11, 7); b.blob(x + s * .57, y + h * .3, z, .11, .11, .11, c, .04, 0); } }
function skull(b, x, y, z, s = 1, horns = true) {
  b.use('plain').blob(x, y + .14 * s, z, .15 * s, .13 * s, .15 * s, BONE, .08); b.tube([x, y + .12 * s, z + .08 * s], [x, y + .04 * s, z + .34 * s], .09 * s, BONE, .05 * s, 6);
  for (const k of [-1, 1]) { b.blob(x + k * .07 * s, y + .16 * s, z + .13 * s, .036 * s, .032 * s, .03 * s, '#241a14', .1, 0); if (horns) { b.tube([x + k * .12 * s, y + .2 * s, z], [x + k * .36 * s, y + .25 * s, z], .035 * s, '#cbbd9a', .024 * s, 5); b.tube([x + k * .36 * s, y + .25 * s, z], [x + k * .46 * s, y + .42 * s, z + .02], .024 * s, '#cbbd9a', .004, 5); } }
}
function ribs(b, x, z, s = 1) { b.use('plain').tube([x - .7 * s, .34 * s, z], [x + .6 * s, .46 * s, z], .05 * s, BONE, .045 * s, 5); for (let i = 0; i < 6; i++) { const px = x - .48 * s + i * .19 * s, y = (.36 + i * .017) * s; for (const k of [-1, 1]) { b.tube([px, y, z], [px, y * .85, z + k * .3 * s], .026 * s, BONE, .024 * s, 4); b.tube([px, y * .85, z + k * .3 * s], [px + .02, .04, z + k * .36 * s], .024 * s, BONE, .01, 4); } } }
function bones(b, x, z, n = 6) { b.use('plain'); for (let i = 0; i < n; i++) { const px = x + b.rnd(-.5, .5), pz = z + b.rnd(-.4, .4), a = b.rnd(0, TAU), l = b.rnd(.14, .3), c = Math.cos(a) * l, q = Math.sin(a) * l; b.tube([px - c, .05, pz - q], [px + c, .06, pz + q], .028, BONE, .028, 4); for (const k of [-1, 1]) b.blob(px + k * c, .06, pz + k * q, .045, .04, .045, BONE, .2, 0); } }
function headstone(b, x, z, kind) {
  const tilt = b.rnd(-.12, .12);
  if (kind % 3 === 0) { b.use('plankv').tube([x, -.3, z], [x + tilt, .95, z], .055, '#8a7258', .05, 4); b.tube([x + tilt * .7 - .28, .66, z], [x + tilt * .7 + .28, .68, z], .045, '#8a7258', .045, 4); }
  else { const col = kind % 3 === 1 ? '#a8a296' : '#8f897e', h = b.rnd(.5, .75); b.use('stone').box(x + tilt / 2, h / 2 - .1, z, .46, h + .2, .12, col); if (kind % 3 === 1) b.tube([x + tilt / 2, h, z - .06], [x + tilt / 2, h, z + .06], .23, col, .23, 10); b.use('plain'); for (const y of [.62, .48]) b.box(x + tilt / 2, h * y, z + .066, .24, .03, .008, '#4a453e'); }
  b.use('soil').blob(x, .03, z + .45, .26, .1, .46, '#8a5c3e', .2, 0);
}
function ironFence(b, x0, x1, z, gap = 0) { b.use('plain'); for (let x = x0; x <= x1; x += .3) { if (Math.abs(x) < gap || b.rnd() < .1) continue; const lean = b.rnd() < .12 ? b.rnd(-.3, .3) : 0; b.tube([x, -.2, z], [x + lean, .8, z], .022, '#3a3a40', .018, 4); b.tri([x + lean - .04, .8, z], [x + lean + .04, .8, z], [x + lean, .95, z], '#3a3a40'); } for (const y of [.2, .62]) for (const [a, c] of gap ? [[x0, -gap], [gap, x1]] : [[x0, x1]]) b.tube([a, y, z], [c, y, z], .025, '#3a3a40', .025, 4); }
const noose = (b, x, y, z, drop) => { b.use('plain').tube([x, y, z], [x, y - drop, z], .02, '#c9b07a', .02, 4); for (let k = 0; k < 10; k++) { const P = j => { const a = j / 10 * TAU; return [x + Math.sin(a) * .13, y - drop - .18 + Math.cos(a) * .18, z]; }; b.tube(P(k), P(k + 1), .024, '#c9b07a', .024, 4); } b.box(x, y - drop + .03, z, .07, .14, .07, '#b49a66'); };
/* boards nailed askew, some missing */
function ragged(b, x0, x1, z, h, col, seed = 0) { b.use('plankv'); for (let x = x0; x < x1; x += .34) { if (b.rnd() < .12) continue; const top = h * b.rnd(.55, 1.05); b.box(x + .17, top / 2 - .2, z + b.rnd(-.04, .04), .31, top + .4, .09, shadeHex(col, b.rnd(.82, 1.1))); b.tri([x + .02, top, z + .05], [x + .32, top, z + .05], [x + b.rnd(.05, .3), top + b.rnd(.08, .3), z + .05], col); } }

const RUINS = {
  cemetery: () => signed(tprop('cemetery', b => {
    b.seed = 5; ironFence(b, -2.9, 2.9, 1.9, .75); b.use('bark'); for (const x of [-.8, .8]) b.tube([x, -.3, 1.9], [x, 2.5, 1.9], .1, '#6a5646', .085, 6); b.use('plankh').box(0, 2.45, 1.9, 1.9, .34, .12, '#8a7258');
    let k = 0; for (const z of [.6, -.7, -1.9]) for (const x of [-2.2, -1.1, .1, 1.3, 2.4]) headstone(b, x + b.rnd(-.2, .2), z + b.rnd(-.2, .2), k += 1 + (b.rnd() < .5));
    for (let i = 0; i < 16; i++) tuft(b, b.rnd(-2.8, 2.8), b.rnd(-2.2, 1.6), .28, DRY, 6); skull(b, -2.5, 0, 1.4); }), 'BOOT HILL', 1.7, 2.45, 1.98),
  graves: () => tprop('graves', b => {
    b.seed = 19; let k = 1; for (const z of [.9, -.9]) for (const x of [-2, -.6, .9]) headstone(b, x + b.rnd(-.25, .25), z, k++);
    b.use('soil').blob(2.1, .1, .7, .75, .5, .6, '#8a5232', .3); b.use('plain').box(2.1, .03, -.45, .95, .05, 1.5, '#1c100a');
    b.use('bark').tube([2.55, .1, .9], [2.95, 1.35, .75], .03, WOOD, .03, 5); b.use('plain').box(2.5, .12, .93, .22, .3, .05, IRON); deadBush(b, -2.9, -1.4, .9); skull(b, .2, 0, 1.9, .9); bones(b, -1.3, 1.9, 4); }),
  shack: () => signed(tprop('gravedigger', b => {
    b.seed = 23; footing(b, 3.2, 2.8, -.4, '#6f6258'); b.use('plankv').box(0, 1.1, -1.55, 3, 2.2, .1, '#6a5644'); for (const x of [-1.5, 1.5]) b.box(x, 1.1, -.6, .1, 2.2, 2, '#73604c');
    ragged(b, -1.5, -.45, .45, 2.2, '#8a7258'); ragged(b, .45, 1.5, .45, 2.2, '#8a7258'); b.use('plain').box(0, .95, .4, .85, 1.9, .03, '#140c08'); b.use('plankv').box(-.62, .92, .7, .08, 1.8, .75, '#5f4a38', .45);
    b.use('metal').quad([-1.8, 2.2, .95], [1.8, 2.55, .95], [1.8, 2.85, -1.75], [-1.8, 2.5, -1.75], '#7a6a60'); b.use('plankh').box(0, 2.15, .5, 3.2, .16, .12, DARK); b.use('metal').tube([1, 2.6, -.8], [1.15, 3.5, -.8], .1, '#4f4a48', .1, 7);
    lantern(b, 1.15, 1.6, .75); for (let i = 0; i < 3; i++) { const x = -2.2 + i * .25; b.use('bark').tube([x, 0, .9], [x + .15, 1.3, .55], .028, WOOD, .028, 4); b.use('plain').box(x, .1, .92, .18, .26, .05, IRON); }
    b.use('plankh'); for (let i = 0; i < 3; i++) b.box(2.25, .14 + i * .24, .1, .7, .2, 1.7 - i * .1, i % 2 ? '#6a4a32' : '#7a5a3e', i * .06); headstone(b, -2.6, -.2, 0); gravel(b, -2.5, 2.5, 20); }), 'GRAVEDIGGER', 2.2, 2.28, .65),
  hangtree: () => tprop('hangtree', b => {
    b.seed = 31; const c = '#5f4c40'; b.use('bark'); b.tube([0, -.4, 0], [.15, 2.4, 0], .42, c, .27, 9); b.tube([.15, 2.4, 0], [-.2, 4.4, 0], .27, c, .13, 8); b.tube([-.2, 4.4, 0], [.3, 5.6, .2], .13, c, .02, 6);
    b.tube([.1, 3, 0], [2.1, 3.55, .3], .19, c, .11, 7); b.tube([2.1, 3.55, .3], [3.2, 3.4, .4], .11, c, .03, 6); b.tube([0, 3.4, 0], [-1.6, 4.3, -.2], .14, c, .05, 6); b.tube([-1.6, 4.3, -.2], [-2, 5.2, -.3], .05, c, .01, 4); b.tube([-1, 3.95, -.1], [-2.3, 4, .2], .05, c, .01, 4); b.tube([2.1, 3.55, .3], [2.5, 4.4, 0], .06, c, .01, 4); b.tube([.15, 4, 0], [1.1, 4.9, -.4], .08, c, .01, 5);
    noose(b, 1.7, 3.36, .25, .7); noose(b, 2.75, 3.38, .36, .95); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.use('bark').tube([Math.cos(a) * .9, -.15, Math.sin(a) * .9], [0, .5, 0], .05, c, .18, 5); }
    headstone(b, -1.7, .7, 0); headstone(b, -.9, 1.3, 2); skull(b, 1.4, 0, 1.1); gravel(b, -2, 2, 18, .1); }),
  gallows: () => tprop('gallows', b => {
    b.seed = 37; const w = '#7a5e44'; b.use('plankv'); for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) b.box(x, .5, z, .2, 1.8, .2, DARK);
    b.use('plankh'); for (let i = 0; i < 10; i++) b.box(-1.7 + i * .38, 1.46, 0, .34, .12, 2.3, shadeHex(w, i % 2 ? 1.08 : .88)); for (const z of [-1, 1]) { b.tube([-1.7, .1, z], [1.7, 1.3, z], .045, w, .045, 4); b.tube([1.7, .1, z], [-1.7, 1.3, z], .045, w, .045, 4); }
    for (const x of [-1.45, 1.45]) { b.use('plankv').box(x, 2.95, -.2, .24, 3, .24, w); b.use('plankh').tube([x, 3.7, -.2], [x * .55, 4.38, -.2], .07, w, .07, 4); } b.box(0, 4.52, -.2, 3.4, .26, .26, DARK);
    noose(b, -.45, 4.4, -.2, .95); noose(b, .55, 4.4, -.2, 1.15);
    for (let k = 0; k < 6; k++) b.use('plankh').box(2.15 + k * .24, 1.3 - k * .25, .4, .3, .1, 1, w); b.tube([1.9, 1.3, -.1], [3.45, -.2, -.1], .06, DARK, .06, 4);
    bones(b, -2.4, .9); skull(b, 0, 0, 1.6); sharpRock(b, -2.6, -.8, .5); }),
  mine: () => signed(tprop('ruinmine', b => {
    b.seed = 43; b.use('rock'); for (const [x, y, z, rx, ry, rz] of [[-1.8, .8, -.7, 1.6, 1.8, 1.4], [1.8, .9, -.8, 1.7, 1.9, 1.4], [0, 2.6, -1.1, 2.2, 1.3, 1.4], [-2.8, .3, .5, .8, .7, .8], [2.8, .4, .3, .9, .8, .8]]) b.blob(x, y, z, rx, ry, rz, '#8a6a54', .3, 0);
    b.use('plain').box(0, 1, .65, 1.9, 2, .1, '#0c0704'); b.use('plankv'); b.box(-1, 1.1, .85, .22, 2.2, .22, '#6f5a46'); b.tube([1, -.1, .85], [.72, 1.9, .9], .13, '#6f5a46', .11, 5); b.use('plankh').tube([-1.3, 2.3, .9], [1.15, 1.75, .95], .13, DARK, .13, 5);
    for (const [a, c] of [[[-.85, .5, .95], [.8, 1.25, 1]], [[-.75, 1.45, 1], [.85, .9, .95]]]) b.tube(a, c, .07, '#8a7258', .07, 4);
    b.use('plankh'); for (let z = .9; z < 3; z += .42) b.box(b.rnd(-.1, .1), .03, z, .95, .05, .14, DARK, b.rnd(-.2, .2)); b.use('metal'); b.quad([1.3, .1, 1.5], [2.1, .35, 1.4], [2.25, .8, 1.9], [1.3, .5, 2.05], '#7a5a48');
    skull(b, -1.6, 0, 1.6); bones(b, -1.4, 1.9); for (let i = 0; i < 7; i++) sharpRock(b, b.rnd(-2.6, 2.6), b.rnd(1.2, 2.3), b.rnd(.12, .3)); }), 'DANGER', 1.5, 2.55, 1.15),
  house: () => tprop('brokenhouse', b => {
    b.seed = 53; const c = '#94785a'; footing(b, 4.6, 3.2, -.3, '#6f6258'); ragged(b, -2.2, 2.2, -1.8, 2.8, '#73604c'); for (const x of [-2.2, 2.2]) { b.use('plankv').box(x, .8, -.9, .1, 1.8, 1.8, '#7a644e'); b.box(x, 2, -1.45, .1, .8, .7, '#7a644e'); }
    ragged(b, -2.2, -.55, .9, 2.7, c); ragged(b, .55, 1.0, .9, 1.4, c); ragged(b, 1.0, 2.2, .9, .8, c);
    b.use('plain').box(-1.4, 1.35, .96, .7, .75, .03, '#140c08'); b.use('plankh'); b.tube([-1.85, 1.0, 1], [-.95, 1.75, 1], .05, '#a8906c', .05, 4); b.tube([-1.85, 1.75, 1], [-1.05, 1.15, 1], .05, '#a8906c', .05, 4);
    b.use('shingle').quad([-2.45, 2.75, 1.15], [-.3, 2.55, 1.15], [-.2, 3.8, -.5], [-2.45, 3.9, -.5], '#6a4438'); b.quad([-.3, .3, 1.3], [1.6, 1.7, .2], [1.8, 2.9, -1.3], [0, 2.2, -1.2], '#5c3a30');
    b.use('plankh'); for (const [a, e] of [[[-.3, 3.8, -.5], [1.9, 2.1, -.3]], [[.4, 3.3, -1.6], [2.3, .3, .6]], [[-.9, 2.6, 1], [.4, .1, 1.7]]]) b.tube(a, e, .08, DARK, .08, 4);
    b.use('brick').box(1.75, 1.6, -1.3, .55, 3.6, .55, '#9a5a44'); b.box(1.85, 3.55, -1.3, .3, .35, .45, '#8a4e3c', .3); b.use('plankv').box(.35, .09, 1.9, .8, .12, 1.4, '#6a5240', .5);
    for (let i = 0; i < 12; i++) b.use('plankh').box(b.rnd(-2, 2.4), .06, b.rnd(1.2, 2.4), b.rnd(.4, .9), .07, .14, '#7a644e', b.rnd(0, 3)); deadBush(b, -2.8, 1.2, .8); }),
  church: () => tprop('brokenchurch', b => {
    b.seed = 61; const c = '#b0a48e'; footing(b, 4, 3.6, 0, '#6f6258'); ragged(b, -1.8, -.55, 1.7, 3, c); ragged(b, .55, 1.8, 1.7, 1.9, c); ragged(b, -1.8, 1.8, -1.7, 3.1, '#8a7e6a');
    for (const x of [-1.8, 1.8]) { b.use('plankh').box(x, .9, 0, .1, 2, 3.4, '#9a8e78'); b.box(x, 2.3, -.9, .1, .9, 1.4, '#9a8e78'); }
    b.use('shingle').quad([-2.05, 3, 1.5], [-.1, 4.3, .9], [-.1, 4.4, -1.8], [-2.05, 3.1, -1.8], '#5f3a30'); b.quad([1.9, 1.1, .6], [.5, 2.9, .4], [.6, 3.2, -1.6], [2, 2, -1.7], '#53322a');
    b.use('plankh'); for (const z of [-1.7, -.6, .5]) { b.tube([-.1, 4.35, z], [1.0, 3.6, z], .06, DARK, .06, 4); b.tube([1.9, 2.4, z], [1.2, 2.95, z], .06, DARK, .06, 4); }
    b.box(-.9, 3.9, 1.45, 1, 1.3, .9, '#a39780'); b.use('plain').box(-.9, 4, 1.93, .42, .55, .02, '#140c08'); b.use('shingle').tube([-.9, 4.55, 1.45], [-.55, 5.5, 1.45], .75, '#5f3a30', .02, 4);
    b.use('plankv').tube([-.62, 5.3, 1.45], [-.2, 6.05, 1.45], .045, DARK, .045, 4); b.tube([-.72, 5.95, 1.45], [-.2, 5.65, 1.45], .04, DARK, .04, 4);
    b.use('plain').box(0, .95, 1.66, 1, 1.9, .03, '#140c08'); b.use('plankv').box(.95, .1, 2.2, .55, .12, 1.6, '#6a4a38', -.4); b.blob(1.5, .25, 1.8, .24, .3, .22, '#8a7440', .1);
    headstone(b, -2.5, 1.5, 0); headstone(b, 2.5, 1.2, 1); headstone(b, 2.7, -.2, 0); for (let i = 0; i < 9; i++) sharpRock(b, b.rnd(-2.2, 2.2), b.rnd(1.9, 2.4), b.rnd(.1, .24)); }),
  windmill: () => tprop('brokenmill', b => {
    b.seed = 67; const w = '#7a644e'; b.use('plankv'); for (const [x, z, h] of [[-1, -1, 4.6], [1, -1, 4.2], [-1, 1, 3], [1, 1, 4.4]]) b.tube([x, -.3, z], [x * (1 - h * .16), h, z * (1 - h * .16)], .09, w, .065, 5);
    for (const y of [1.2, 2.6]) { const s = 1 - y * .16; for (const k of [-1, 1]) { b.tube([-s, y, k * s], [s, y, k * s], .045, DARK, .045, 4); if (y < 2 || k < 0) b.tube([k * s, y, -s], [k * s, y, s], .045, DARK, .045, 4); b.tube([-s, y, k * s], [s * .8, y + 1.2, k * s * .8], .03, DARK, .03, 4); } }
    b.tube([-1, 1.1, 1.2], [1.3, .1, 1.7], .045, w, .045, 4);
    const hub = [.15, 4.45, .1]; b.use('metal'); for (const i of [0, 1, 2, 4, 7, 8]) { const a = i / 12 * TAU, P = (t, q, dz = 0) => [hub[0] + Math.cos(t) * q, hub[1] + Math.sin(t) * q, hub[2] + q * .12 + dz]; const l = i % 3 ? 1.5 : .95; b.quad(P(a - .06, .3), P(a - .17, l), P(a + .17, l, .12), P(a + .06, .3), i % 2 ? '#8a7a6c' : '#a89a8a'); b.tube(hub, P(a, l), .02, IRON, .02, 3); }
    b.tube([hub[0], hub[1], -.2], [hub[0], hub[1], .35], .15, '#6f4a3a', .1, 7); b.quad([-1.9, .05, 1], [-.9, .3, 1.5], [-.6, .12, 2.3], [-1.8, .05, 2], '#8a7a6c');
    b.tube([1.7, -.2, -.3], [1.7, .55, -.3], .62, '#7a6a5c', .66, 10); b.use('plain').tube([1.7, .5, -.3], [1.7, .52, -.3], .56, '#2a1c12', .56, 10); ribs(b, -.1, 1.7, .9); skull(b, .8, 0, 1.75); }),
  bonefield: () => tprop('bonefield', b => { b.seed = 71; ribs(b, -.6, .2, 1.5); skull(b, .9, 0, .5, 1.7); skull(b, -2, 0, 1.3, 1); bones(b, 1.6, -.4, 10); bones(b, -1.6, -1, 8); deadBush(b, 2.4, -.8, 1.2); b.use('bark').tube([2.2, -.3, 1.4], [2.25, 1.15, 1.4], .08, '#7a644e', .065, 6); skull(b, 2.25, 1.02, 1.42, 1.1); for (let i = 0; i < 8; i++) sharpRock(b, b.rnd(-2.6, 2.6), b.rnd(-1.6, 1.8), b.rnd(.15, .42)); })
};
let ruinBag = [];
function nextRuin() {
  if (!ruinBag.length) ruinBag = ['cemetery', 'cemetery', 'graves', 'graves', 'shack', 'hangtree', 'gallows', 'mine', 'house', 'church', 'windmill', 'bonefield'].sort(() => Math.random() - .5);
  return ruinBag.pop();
}
/* dead growth: mesquite, snags, sage, prickly pear, cactus */
function scrub(v) {
  return tprop('scrub' + v, b => {
    b.seed = 401 + v * 89;
    if (v === 0) { snag(b, 0, 0, 3.6); deadBush(b, .9, 1.2, .8); }
    if (v === 1) { deadBush(b, 0, 0, 1.5); sage(b, 1.1, -1.3, .5); }
    if (v === 2) { pear(b, 0, 0, 1.15); deadBush(b, -.6, -1.6, .9); }
    if (v === 3) { saguaro(b, .3, 0, 2.6); sage(b, -.4, 1.4, .55); }
    if (v === 4) { sage(b, 0, -.8, .7); sage(b, .7, .9, .5); deadBush(b, -.2, 1.9, .7); }
    if (v === 5) { snag(b, .2, -1, 2.4); pear(b, -.3, 1.3, .8); }
    for (let i = 0; i < 7; i++) tuft(b, b.rnd(-.8, 1.4), b.rnd(-3, 3), b.rnd(.2, .42), DRY);
    for (let i = 0; i < 6; i++) sharpRock(b, b.rnd(-.8, 1.6), b.rnd(-3.2, 3.2), b.rnd(.1, .34));
  });
}
function bootVerge(side) {
  const v = Math.random() * 3 | 0;
  return tprop('bverge' + v + side, b => {
    b.seed = 503 + v * 71; const X = x => side * x;
    gravel(b, Math.min(X(-1), X(1.8)), Math.max(X(-1), X(1.8)), 90);
    for (let i = 0; i < 11; i++) sharpRock(b, X(b.rnd(.2, 2)), b.rnd(-4.8, 4.8), b.rnd(.1, .3));
    for (let i = 0; i < 15; i++) tuft(b, X(b.rnd(-.2, 2)), b.rnd(-4.9, 4.9), b.rnd(.15, .38), DRY);
    for (let i = 0; i < 2; i++) deadBush(b, X(b.rnd(1.1, 2)), b.rnd(-4.2, 4.2), b.rnd(.45, .7));
    if (v === 0) { skull(b, X(.6), 0, b.rnd(-3, 3), .9); bones(b, X(1.1), b.rnd(-3, 3), 4); }
  });
}

/* ---------- what stands where on these two streets ---------- */
function streetItem(side, slot, d) {
  const facing = -side * PI / 2, w = (G.dist || 0) + d, empty = () => ({ m: new THREE.Group(), x: 8 });
  if (onCotton()) {
    if (slot === 'near') return { m: cottonVerge(side), x: 3.5 };
    if (slot === 'wood') return trackAt(d, side) || Math.floor(w / 7) % 2 ? empty() : { m: cottonwood(), x: rand(5.5, 5.9), turn: rand(0, TAU) };
    if (slot === 'mid') { const k = nextHome(), big = k === 'church' || k === 'boarding'; return { m: HOMES[k](), x: big ? 9.2 : 8.8, turn: facing }; }
    if (slot === 'far') { const r = Math.random(); return r < .5 ? { m: cottonwood(), x: rand(14, 28), turn: rand(0, TAU) } : r < .8 ? { m: HOMES.cottage(), x: rand(14, 24), turn: facing } : { m: nature(), x: rand(15, 30) }; }
  }
  if (onBoot()) {
    if (slot === 'near') return { m: bootVerge(side), x: 3.5 };
    if (slot === 'wood') return Math.floor(w / 7) % 2 ? empty() : { m: scrub(Math.random() * 6 | 0), x: rand(5.3, 5.9), turn: side > 0 ? 0 : PI };
    if (slot === 'mid') return Math.random() < .14 ? { m: scrub(Math.random() * 6 | 0), x: 8.5, turn: facing } : { m: RUINS[nextRuin()](), x: 8.2, turn: facing * .8 };
    if (slot === 'far') { const r = Math.random(); return r < .55 ? { m: scrub(Math.random() * 6 | 0), x: rand(13, 28), turn: rand(0, TAU) } : r < .75 ? { m: RUINS.graves(), x: rand(15, 24), turn: facing } : { m: nature(), x: rand(18, 34) }; }
  }
  return null;
}

/* ---------- what lies on the road, and what floats over it ---------- */
const LITTER_N = 15, LITTER = { c: [], b: [], s: [] };
let fluff = null;
const litterPiece = (kind, v) => kind === 's' ? sandPiece(v) : kind === 'c'
  ? tprop('litter_c' + v, b => { b.seed = 809 + v * 37; for (let i = 0; i < 55; i++) leafAt(b, b.rnd(-3.6, 3.6), b.rnd(-5, 5), b.rnd(.06, .11)); for (let i = 0; i < 40; i++) leafAt(b, (i % 2 ? 1 : -1) * b.rnd(2.5, 3.8), b.rnd(-5, 5)); for (let i = 0; i < 5; i++) fluffAt(b, (i % 2 ? 1 : -1) * b.rnd(2.7, 3.6), .01, b.rnd(-5, 5), .09); })
  : tprop('litter_b' + v, b => { b.seed = 907 + v * 43; gravel(b, -3.6, 3.6, 70, .05); gravel(b, -3.9, -2.8, 30, .1); gravel(b, 2.8, 3.9, 30, .1); for (let i = 0; i < 8; i++) tuft(b, (i % 2 ? 1 : -1) * b.rnd(3, 3.7), b.rnd(-5, 5), b.rnd(.1, .22), DRY, 6); });
function fluffCloud(v) {
  return prop('fluffcloud' + v, b => {
    let s = 17 + v * 29; const r = (a, c) => { s = (s * 16807) % 2147483647; return a + (c - a) * s / 2147483647; };
    for (let i = 0; i < 14; i++) { const x = r(-5, 5), y = r(-1.6, 1.6), z = r(-6, 6), q = r(.022, .045); b.ball(x, y, z, q, q * .8, q, '#ffffff', 5, 3); for (let k = 0; k < 3; k++) b.ball(x + r(-q, q), y + r(-q, q), z + r(-q, q), q * .6, q * .5, q * .6, '#f2f1ea', 4, 3); }
  }, 'glow');
}
const TINT = { road: [1, 1, 1], ground: [1, 1, 1] };
function updateStreets(step, time) {
  const dist = G.dist || 0;
  /* the earth takes the colour of the country */
  const want = onCotton() ? [[.98, .97, .9], [.78, .9, .58]] : onBoot() ? [[.98, .96, .95], [.98, .9, .82]] : deadNear(10) ? [[1, .9, .78], [1, .86, .66]] : [[1, 1, 1], [1, 1, 1]], k = Math.min(1, (G.dt || .016) * 1.5);
  for (const [i, key] of ['road', 'ground'].entries()) for (let j = 0; j < 3; j++) TINT[key][j] += (want[i][j] - TINT[key][j]) * k;
  roadMesh.material.color.setRGB(...TINT.road); for (const g of ground) g.material.color.setRGB(...TINT.ground);
  for (const [kind, on] of [['c', onCotton()], ['b', onBoot()], ['s', deadNear(30)]]) {
    const set = LITTER[kind];
    if (!on) { for (const m of set) m.visible = false; continue; }
    if (!set.length) for (let i = 0; i < LITTER_N; i++) { const m = litterPiece(kind, i % 3); m.rotation.order = 'YXZ'; scene.add(m); set.push(m); }
    const shift = ((dist % 10) + 10) % 10, first = Math.floor(dist / 10);
    for (let i = 0; i < LITTER_N; i++) {   /* a piece keeps its own patch of road until it has passed behind */
      const n = first + i, m = set[n % LITTER_N], d = i * 10 - shift - 5, dx = curveX(d + 5) - curveX(d - 5);
      m.position.set(curveX(d), .012, -d); m.rotation.y = -Math.atan2(dx, 10); m.rotation.x = Math.atan2(hillY(d + 5) - hillY(d - 5), 10); m.scale.z = Math.hypot(10, dx) / 10;
      m.visible = !inGap(d, 6) && !bridgeNear(d, 6);
    }
  }
  if (onCotton()) {
    if (!fluff) fluff = Array.from({ length: 9 }, (_, i) => { const m = fluffCloud(i % 3); m.userData.d = i * 8 - 4; m.userData.x = ((i * 5) % 9 - 4) * .9; scene.add(m); return m; });
    fluff.forEach((m, i) => {
      const u = m.userData; u.d -= step + (G.mode === 'paused' ? 0 : (G.dt || .016) * .5); if (u.d < -8) u.d += 72;
      m.visible = u.d > 9; m.position.set(curveX(u.d) + u.x + Math.sin(time * .5 + i * 2) * 1.3, 2.3 + Math.sin(time * .7 + i) * .55, -u.d); m.rotation.y = Math.sin(time * .23 + i * 3) * .5; m.rotation.z = Math.sin(time * .4 + i) * .12;
    });
  } else if (fluff) for (const m of fluff) m.visible = false;
}
/* cotton caught against whatever stands on the road */
const snowed = mesh => { if (onCotton()) mesh.add(prop('fluffpile', b => { for (const [x, z, s] of [[-.46, .2, .11], [.42, .28, .09], [-.2, .36, .07], [.5, -.05, .06]]) for (let k = 0; k < 4; k++) b.ball(x + (k - 1.5) * s * .6, s * .4 + (k % 2) * s * .3, z + (k % 3 - 1) * s * .4, s * .7, s * .55, s * .7, k % 2 ? '#ffffff' : '#eeede4', 5, 4); }, 'glow')); return mesh; };

/* ---------- Boot Hill obstacles: broken coffins, vultures on a carcass, a heap of bones ---------- */
function coffinBody(b, x, z, ry, y, col) {
  const c = Math.cos(ry), n = Math.sin(ry), P = (l, h, w) => [x + c * l - n * w, y + h, z + n * l + c * w];
  const O = [[-.6, .15], [-.32, .27], [.6, .17], [.6, -.17], [-.32, -.27], [-.6, -.15]];
  b.use('plankh'); for (let i = 0; i < 6; i++) { const [a, p] = O[i], [e, q] = O[(i + 1) % 6]; b.quad(P(a, 0, p), P(e, 0, q), P(e, .34, q), P(a, .34, p), i % 2 ? col : shadeHex(col, .84)); b.tube(P(a, .34, p), P(e, .34, q), .024, '#3a2416', .024, 4); b.tri(P(0, .06, 0), P(a, .06, p), P(e, .06, q), '#2a180e'); }
  b.use('plain'); for (const [l, p] of O) b.blob(...P(l, .2, p), .022, .022, .022, '#c4c8d0', 0, 0);
}
const COFFINS = [
  b => { b.seed = 3; coffinBody(b, 0, -.05, .1, .02, '#8a5630'); skull(b, -.3, .12, -.05, .85, false); b.use('plain'); for (let k = 0; k < 4; k++) b.tube([-.02 + k * .11, .2, -.2], [-.02 + k * .11, .24, .14], .022, BONE, .022, 4);
    b.use('plankh').box(.16, .46, .24, 1.0, .07, .4, '#a06a3c', -.16); b.box(.16, .5, .24, .5, .02, .07, '#e9e0c8', -.16); b.box(.02, .5, .24, .07, .02, .26, '#e9e0c8', -.16);
    for (const [x, z, r] of [[-.56, .42, .7], [.55, -.38, -.4], [.6, .45, 1.9]]) b.box(x, .05, z, .42, .07, .11, '#a06a3c', r); },
  b => { b.seed = 9; b.use('soil').blob(0, .06, 0, .7, .2, .42, '#7a4a2c', .25, 0); coffinBody(b, -.05, 0, -.28, .12, '#6f4a30');
    b.use('plankh'); for (const [x, y, z, l, r] of [[-.28, .52, .05, .55, .5], [.3, .56, -.08, .48, -.7]]) { b.box(x, y, z, l, .07, .18, '#9a6a40', r); b.tri([x + l / 2 * Math.cos(r), y, z - l / 2 * Math.sin(r)], [x + l * .72 * Math.cos(r), y + .14, z - l * .72 * Math.sin(r)], [x + l / 2 * Math.cos(r), y + .04, z - l / 2 * Math.sin(r) + .08], '#c99a62'); }
    b.use('plain').tube([.25, .3, .05], [.55, .72, .2], .03, BONE, .026, 5); for (let k = -1; k <= 1; k++) b.tube([.55, .72, .2], [.62 + k * .07, .86, .24], .014, BONE, .01, 4); bones(b, .45, .42, 3); skull(b, -.55, 0, .42, .75, false); }
];
/* a vulture hunched on a carcass */
function roost(b) {
  b.seed = 15; ribs(b, .08, 0, .8); skull(b, -.55, 0, .16, 1.1); bones(b, .45, .3, 3);
  const dk = '#2e2420', y = .42;
  b.use('fur').blob(.08, y + .26, 0, .3, .24, .22, dk, .14); for (const k of [-1, 1]) { b.use('fur').blob(.16, y + .3, k * .2, .34, .17, .08, '#43352c', .2, 0); for (let i = 0; i < 4; i++) b.tri([.3, y + .34 - i * .04, k * .24], [.34, y + .22 - i * .03, k * .24], [.72 - i * .05, y + .1 - i * .03, k * (.26 + i * .015)], '#1c1512'); }
  b.use('wool').blob(-.15, y + .42, 0, .15, .09, .15, '#d9d0bc', .3, 0); b.use('plain').tube([-.15, y + .44, 0], [-.3, y + .66, 0], .06, '#c9766a', .045, 6); b.blob(-.33, y + .7, 0, .09, .08, .08, '#d0685c', .08); b.tube([-.39, y + .7, 0], [-.53, y + .66, 0], .042, '#d9b25a', .02, 5); b.tube([-.53, y + .66, 0], [-.55, y + .59, 0], .02, '#3a2a1a', .004, 4);
  for (const k of [-1, 1]) { b.blob(-.36, y + .73, k * .07, .018, .018, .018, '#0c0804', 0, 0); b.tube([.05, y + .06, k * .09], [.04, .34, k * .1], .022, '#d9b25a', .022, 4); }
}
const coffin = () => { const i = Math.random() * 2 | 0, m = tprop('coffin' + i, COFFINS[i]); m.scale.set(1.35, 1.35, 1.35); return m; };
EXTRA_OBST.coffin = coffin;
EXTRA_OBST.roost = () => { const m = tprop('roost', roost); m.scale.set(1.35, 1.35, 1.35); if (Math.random() < .5) m.rotation.y = PI; return group(m); };
OBST.coffin = { h: .48 }; OBST.roost = { h: .6 };
const BOOT_TYPES = ['coffin', 'coffin', 'coffin', 'coffin', 'roost', 'roost', 'roost', 'rock', 'cactus', 'gap', 'firewood'], BOOT_JUMPS = ['coffin', 'coffin', 'roost'];
