'use strict';
/* Painted western advertisements for every board: the posts at the road's edge, the hanging gantry boards and the
   roadside posters. Each is drawn once on a canvas and then shared. */
const ADS = {
  bank: ['BANK', '#2e6b4a', '#f4e3b2'], salon: ['SALON', '#b3372c', '#f6e6c4'], wanted: ['WANTED', '#eddcae', '#3a2010'], gun: ['GUN SHOP', '#28496e', '#f0e2bd'],
  whiskey: ['WHISKEY', '#a9622a', '#f8e8c0'], boots: ['COWBOY BOOTS', '#3f8f92', '#fbeed0'], hats: ['HATS', '#d9a22e', '#3f2208'], sheriff: ['SHERIFF', '#7a2638', '#f4e3b2'],
  horseshoe: ['HORSE SHOE', '#ece4d0', '#4a2a14'], smith: ['BLACKSMITH', '#c8591f', '#fff0cc'], street: ['', '#6a3d22', '#ffe6ad']
};
const AD_MAT = {};
let lastAd = '';

/* the two faces on a wanted poster: one of each rider */
function adFace(c, x, y, s, girl) {
  const R = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a * s, y + b * s, w * s, h * s); };
  if (girl) { R(-.34, -.12, .15, .6, '#4a2a1a'); R(.19, -.12, .15, .6, '#4a2a1a'); }
  c.fillStyle = girl ? '#efb892' : '#dca078'; c.beginPath(); c.arc(x, y + .04 * s, .25 * s, 0, TAU); c.fill();
  R(-.46, -.22, .92, .11, girl ? '#6d5a41' : '#83592f'); R(-.24, -.47, .48, .27, girl ? '#6d5a41' : '#83592f'); R(-.24, -.29, .48, .06, '#3a2010');
  R(-.14, -.04, .08, .055, '#2a1a12'); R(.06, -.04, .08, .055, '#2a1a12');
  c.fillStyle = girl ? '#2f7d78' : '#b23a32'; c.beginPath(); c.moveTo(x - .3 * s, y + .12 * s); c.lineTo(x + .3 * s, y + .12 * s); c.lineTo(x, y + .47 * s); c.fill();
}
/* symbols, each drawn to fit a square of side s about (0, 0) */
const AD_ICONS = {
  bank(c, s, fg) { c.fillStyle = '#ffcc3d'; c.strokeStyle = '#5a3a08'; c.lineWidth = s * .05; c.font = (s * 1.08) + 'px "Lilita One", Impact, sans-serif'; c.strokeText('$', 0, s * .04); c.fillText('$', 0, s * .04); },
  salon(c, s) { c.strokeStyle = '#e8edf2'; c.lineCap = 'round'; for (const k of [-1, 1]) { c.lineWidth = s * .09; c.beginPath(); c.moveTo(k * s * .36, -s * .44); c.lineTo(-k * s * .12, s * .16); c.stroke(); c.lineWidth = s * .08; c.beginPath(); c.arc(-k * s * .24, s * .3, s * .16, 0, TAU); c.stroke(); } c.fillStyle = '#4a4a52'; c.beginPath(); c.arc(0, -s * .02, s * .05, 0, TAU); c.fill(); },
  gun(c, s) {
    /* two revolvers crossed, muzzles up and outward: k = 1 points right */
    for (const k of [1, -1]) { c.save(); c.scale(k, 1); c.rotate(-.5); c.translate(-s * .06, s * .02);
      c.fillStyle = '#dde3e8'; c.strokeStyle = '#2a2a30'; c.lineWidth = s * .022;
      const shape = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); c.closePath(); c.fill(); c.stroke(); };
      shape([[.02, -.11], [.5, -.11], [.5, -.02], [.02, -.02]], '#dde3e8'); shape([[.44, -.15], [.48, -.15], [.48, -.11], [.44, -.11]], '#dde3e8');
      shape([[-.2, -.1], [-.14, -.15], [.05, -.12], [.07, .06], [-.14, .07]], '#b9c0c8'); shape([[-.12, -.07], [.02, -.06], [.02, .02], [-.12, .03]], '#8d949c');
      shape([[-.19, .02], [-.07, .06], [-.2, .34], [-.38, .29], [-.3, .13]], '#8a4c28');
      c.strokeStyle = '#dde3e8'; c.lineWidth = s * .03; c.beginPath(); c.arc(s * .02, s * .08, s * .075, -.1, PI * 1.02); c.stroke(); c.restore(); }
  },
  whiskey(c, s) { const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * s, y * s, w * s, h * s); }; R(-.22, -.14, .44, .62, '#7a3410'); c.fillStyle = '#7a3410'; c.beginPath(); c.moveTo(-.22 * s, -.13 * s); c.lineTo(-.09 * s, -.3 * s); c.lineTo(.09 * s, -.3 * s); c.lineTo(.22 * s, -.13 * s); c.fill(); R(-.09, -.45, .18, .18, '#7a3410'); R(-.1, -.5, .2, .09, '#2a1a12'); R(-.22, .02, .44, .3, '#f3e3b6'); R(-.15, .09, .3, .05, '#7a3410'); R(-.11, .2, .22, .04, '#7a3410'); R(-.17, -.1, .05, .08, '#e09a55'); },
  boots(c, s) {
    for (const k of [-1, 1]) { c.save(); c.translate(k * s * .3, 0); c.scale(k, 1); c.fillStyle = '#7a4222'; c.strokeStyle = '#2a1408'; c.lineWidth = s * .03; c.beginPath();
      [[-.17, -.42], [.13, -.42], [.1, .08], [.14, .2], [.29, .3], [.3, .4], [.04, .4], [-.02, .33], [-.09, .4], [-.19, .4], [-.15, .08]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#e8b86a'; c.beginPath(); c.moveTo(-.11 * s, -.3 * s); c.lineTo(-.02 * s, -.18 * s); c.lineTo(.07 * s, -.3 * s); c.stroke(); c.fillStyle = '#d9b34a'; c.beginPath(); c.arc(-.22 * s, .3 * s, .045 * s, 0, TAU); c.fill(); c.restore(); }
  },
  hats(c, s) { c.fillStyle = '#7a4a24'; c.strokeStyle = '#2a1408'; c.lineWidth = s * .03; c.beginPath(); c.ellipse(0, s * .14, s * .5, s * .17, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-s * .25, s * .14); c.bezierCurveTo(-s * .32, -s * .44, -s * .08, -s * .3, 0, -s * .24); c.bezierCurveTo(s * .08, -s * .3, s * .32, -s * .44, s * .25, s * .14); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2a1408'; c.fillRect(-s * .26, s * .03, s * .52, s * .09); },
  sheriff(c, s) { c.fillStyle = '#f2c14a'; c.strokeStyle = '#6a4408'; c.lineWidth = s * .035; const P = i => { const a = -PI / 2 + i * PI / 6, r = s * (i % 2 ? .25 : .45); return [Math.cos(a) * r, Math.sin(a) * r]; }; c.beginPath(); for (let i = 0; i < 12; i++) c[i ? 'lineTo' : 'moveTo'](...P(i)); c.closePath(); c.fill(); c.stroke(); for (let i = 0; i < 12; i += 2) { c.beginPath(); c.arc(...P(i), s * .055, 0, TAU); c.fill(); c.stroke(); } c.beginPath(); c.arc(0, 0, s * .14, 0, TAU); c.stroke(); },
  horseshoe(c, s) {
    c.strokeStyle = '#8b9096'; c.lineWidth = s * .15; c.beginPath(); c.arc(0, -s * .02, s * .38, PI * .68, PI * 2.32); c.stroke();
    c.fillStyle = '#3a3a40'; for (const a of [.82, 1.1, 1.36, 1.64, 1.9, 2.18]) { c.beginPath(); c.arc(Math.cos(a * PI) * s * .38, -s * .02 + Math.sin(a * PI) * s * .38, s * .028, 0, TAU); c.fill(); }
    /* the horse's head, looking left */
    const path = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); c.closePath(); c.fill(); };
    path([[.02, -.3], [.14, -.2], [.21, -.02], [.21, .3], [.07, .3], [.04, -.08]], '#3a1e0e');
    path([[-.02, -.3], [.04, -.2], [.12, -.1], [.14, .08], [.14, .3], [-.06, .3], [-.05, .1], [-.13, .11], [-.22, .06], [-.21, -.01], [-.09, -.17], [-.07, -.22]], '#a0572a');
    path([[-.01, -.22], [.04, -.34], [.08, -.19]], '#a0572a'); c.fillStyle = '#160a04'; c.beginPath(); c.arc(-.03 * s, -.11 * s, .023 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(-.17 * s, .03 * s, .018 * s, 0, TAU); c.fill();
  },
  smith(c, s) { c.fillStyle = '#33343a'; c.beginPath(); [[-.46, .0], [-.2, -.02], [.4, -.02], [.4, .12], [.16, .15], [.1, .28], [.24, .34], [.24, .42], [-.24, .42], [-.24, .34], [-.08, .28], [-.13, .15], [-.3, .11]].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); c.closePath(); c.fill(); c.save(); c.translate(s * .06, -s * .26); c.rotate(.6); c.fillStyle = '#7a4a24'; c.fillRect(-s * .04, -s * .02, s * .08, s * .36); c.fillStyle = '#33343a'; c.fillRect(-s * .17, -s * .13, s * .34, s * .15); c.restore(); },
  street(c, s, fg) { c.fillStyle = '#5f8f4a'; const R = (x, y, w, h) => c.fillRect(x * s, y * s, w * s, h * s); R(-.09, -.4, .18, .8); R(-.34, -.18, .12, .3); R(-.34, .02, .28, .11); R(.22, -.28, .12, .3); R(.06, -.08, .28, .11); c.fillStyle = fg; R(-.46, .4, .92, .06); }
};

/* one or two lines of lettering as large as they will go in w by h, centred on (x, y) */
function adText(c, words, x, y, w, h) {
  const lines = words.length, lh = h / lines;
  words.forEach((t, i) => {
    let s = Math.floor(lh * 1.02); do { c.font = s + 'px "Lilita One", Impact, sans-serif'; s -= 2; } while (c.measureText(t).width > w && s > 9);
    c.fillText(t, x, y + (i - (lines - 1) / 2) * lh);
  });
}
function adPaint(c, W, H, kind, title) {
  const [, bg, fg] = ADS[kind];
  let seed = 11 + title.length * 7 + W; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  /* weathered planks: seams, grain, chips and four nails */
  for (let i = 0; i < 70; i++) { c.fillStyle = r() < .5 ? 'rgba(40,18,5,.13)' : 'rgba(255,240,205,.11)'; c.fillRect(r() * W - 30, r() * H, 12 + r() * 90, 1 + r() * 2); }
  if (kind !== 'wanted') { c.fillStyle = 'rgba(30,12,2,.3)'; const n = H > W * .6 ? 4 : 3; for (let i = 1; i < n; i++) c.fillRect(0, i * H / n, W, 2); }
  for (let i = 0; i < 36; i++) { const side = r() < .5; c.fillStyle = 'rgba(90,50,22,.55)'; c.fillRect(side ? r() * W : (r() < .5 ? 0 : W - 7), side ? (r() < .5 ? 0 : H - 6) : r() * H, 4 + r() * 12, 4 + r() * 5); }
  c.strokeStyle = 'rgba(50,24,8,.85)'; c.lineWidth = 7; c.strokeRect(3.5, 3.5, W - 7, H - 7);
  c.strokeStyle = fg; c.lineWidth = 2; c.strokeRect(12, 12, W - 24, H - 24);
  c.fillStyle = '#2a1a12'; for (const x of [17, W - 17]) for (const y of [17, H - 17]) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
  const words = title.split(' '), wide = H < W * .42, m = 26;
  const icon = (x, y, s) => { c.save(); c.translate(x, y); c.textAlign = 'center'; AD_ICONS[kind](c, s, fg); c.restore(); };
  if (kind === 'wanted') {
    if (wide) { adText(c, ['WANTED', '$5,000'], W * .3, H / 2, W * .46, H - 14); const s = Math.min(H - 16, W * .2); adFace(c, W * .65, H / 2, s, false); adFace(c, W * .85, H / 2, s, true); return; }
    adText(c, ['WANTED'], W / 2, H * .17, W - 2 * m, H * .22); const s = Math.min(H * .42, W * .4);
    adFace(c, W * .29, H * .5, s, false); adFace(c, W * .71, H * .5, s, true);
    c.fillStyle = fg; adText(c, ['$5,000 REWARD'], W / 2, H * .82, W - 2 * m, H * .15); return;
  }
  if (wide) { const s = Math.min(H - 12, W * .25); adText(c, words.length > 1 && H > 60 ? words : [title], (W - s) / 2, H / 2 + 2, W - s - 2 * m, H - 16); icon(W - m - s / 2, H / 2, s); return; }
  const two = words.length > 1 && H > W * .7;
  const th = H * (two ? .42 : .32), top = 20; adText(c, two ? words : [title], W / 2, top + th / 2, W - 2 * m, th);
  const room = H - top - th - 14, s = Math.min(room * .98, W * .7); icon(W / 2, top + th + room / 2, s);
}
/* a flat board face, w by h, showing a random advertisement; now and then the name of the street being run */
function adSign(w, h) {
  const kinds = Object.keys(ADS).filter(k => k !== 'street' && k !== lastAd);
  const kind = Math.random() < .2 ? 'street' : pick(kinds); lastAd = kind;
  const title = kind === 'street' ? G.street.toUpperCase() : ADS[kind][0];
  const m = sign('', w, h); m.material = adMat(kind, title, w, h); m.userData.ad = kind;
  return m;
}
function adMat(kind, title, w, h) {
  const key = kind + '|' + title + '|' + w + 'x' + h;
  if (!AD_MAT[key]) {
    const c = document.createElement('canvas'); c.width = 384; c.height = Math.round(384 * h / w);
    adPaint(c.getContext('2d'), c.width, c.height, kind, title);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    AD_MAT[key] = new THREE.MeshBasicMaterial({ map: t });
  }
  return AD_MAT[key];
}
