'use strict';
/* First-person view (focus mode). The real horse or motorcycle stays in the world under the camera; this file adds
   the runner's arms, hands, reins, sliding legs and hand-held weapons, and places the eyes. */
const FP = { kit: null, eye: [0, 1.7, 0], look: [0, 1, -16], seat: [0, 1.63, -.07], wpn: null, equip: 1, t: 0 };
const fpOn = () => (G.focusOn || cineAiming()) && roarW() < .08 && G.mode !== 'menu' && G.mode !== 'dying' && G.mode !== 'over';
const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const vLen = a => Math.hypot(a[0], a[1], a[2]);

/* every part points down its own -Z axis */
function fpAim(m, d, roll = 0) { const n = V3.n(d); m.rotation.set(Math.atan2(n[1], -n[2]), Math.asin(clamp(-n[0], -1, 1)), roll); }
function fpSpan(m, a, b) { m.position.set(a[0], a[1], a[2] - FP.kit.g.position.z); const d = vSub(b, a); fpAim(m, d); m.scale.set(1, 1, Math.max(.001, vLen(d))); }
function fpPut(m, p, d, roll = 0) { m.position.set(p[0], p[1], p[2] - FP.kit.g.position.z); fpAim(m, d, roll); }

function fpBuild(name) {
  if (FP.kit) scene.remove(FP.kit.g);
  /* skin, upper sleeve, its crease, forearm, its crease, hands, trousers, boots */
  const [skin, cloth, fold, fore, crease, glove, trouser, hide] = {
    cowboy: ['#dca078', '#b9a283', '#a68f70', '#b9a283', '#a68f70', '#5a3418', '#3f567a', '#5a3418'],
    cowgirl: ['#efb892', '#5b8a84', '#4d7872', '#5b8a84', '#4d7872', '#5a3418', '#6b4a36', '#5a3418'],
    apacheMan: ['#b4744a', '#3f8a3a', '#347431', '#b4744a', '#a96a42', '#b4744a', '#1f4a2c', '#241a16'],
    apacheWoman: ['#c48258', '#c48258', '#b8774f', '#c48258', '#b8774f', '#c48258', '#c48258', '#2e8c86'] }[name];
  const leather = '#5a3418', dark = '#33200f', brass = '#d8a640', steel = '#8d959c', gunmetal = '#4b5158', black = '#1d1f22';
  const g = new THREE.Group(); g.userData.noHill = false;
  const add = m => { g.add(m); return m; };
  /* a limb of length 1: rounded, narrowing, with creases in the cloth */
  const limb = (key, r0, r1, cuff, cloth, fold) => add(prop(key + name, b => {
    const n = 6; for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, ra = lerp(r0, r1, a) * (1 + (i % 2) * .06), rc = lerp(r0, r1, c) * (1 + ((i + 1) % 2) * .06); b.tube([0, 0, -a], [0, 0, -c], ra, i % 2 ? fold : cloth, rc, 10); }
    b.ball(0, 0, 0, r0, r0, r0 * .06, cloth, 10, 6);
    if (cuff) { b.tube([0, 0, -.86], [0, 0, -.99], r1 * 1.3, leather, r1 * 1.22, 10); b.tube([0, 0, -.9], [0, 0, -.93], r1 * 1.36, brass, r1 * 1.36, 10); }
  }));
  /* gloved fist closed around a bar that runs along X; side = 1 right hand, -1 left */
  const fist = side => add(prop('fpfist' + name + side, b => {
    b.ball(0, .03, .012, .048, .024, .052, glove, 9, 6);                    /* back of the hand */
    b.tube([0, .005, .09], [0, .02, .03], .032, skin, .038, 9);               /* wrist */
    b.tube([0, .003, .085], [0, .012, .052], .041, glove, .043, 9);         /* glove cuff */
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .023, k = i === 0 || i === 3 ? .92 : 1;
      b.tube([x, .033, -.01], [x, .026 * k, -.046 * k], .0118, glove, .0112, 7);
      b.tube([x, .026 * k, -.046 * k], [x, -.018, -.046 * k], .0112, glove, .0105, 7);
      b.tube([x, -.018, -.046 * k], [x, -.034, -.012], .0105, skin, .0095, 7);
    }
    b.tube([-side * .04, .012, .02], [-side * .056, -.018, -.012], .016, glove, .0135, 7);
    b.tube([-side * .056, -.018, -.012], [-side * .032, -.034, -.034], .0135, skin, .0105, 7);
  }));
  const arm = side => ({ up: limb('fpup', .062, .048, false, cloth, fold), low: limb('fplow', .049, .031, true, fore, crease), hand: fist(side) });

  /* revolver: barrel along -Z, grip below and behind */
  const gun = add(new THREE.Group());
  gun.add(prop('fpgun', b => {
    b.tube([0, .05, -.07], [0, .05, -.31], .019, gunmetal, .018, 8);
    b.tube([0, .05, -.3], [0, .05, -.315], .023, steel, .023, 8);
    b.tube([0, .05, -.315], [0, .05, -.317], .011, black, .011, 8);
    b.tube([0, .022, -.075], [0, .022, -.23], .009, steel);
    b.box(0, .074, -.19, .009, .007, .23, steel);
    b.tri([0, .078, -.3], [0, .097, -.288], [0, .078, -.272], brass);
    b.tube([0, .042, -.072], [0, .042, .012], .04, steel, .04, 12);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = Math.cos(a) * .032, y = .042 + Math.sin(a) * .032; b.tube([x, y, -.062], [x, y, .002], .0105, gunmetal, .0105, 6); }
    b.box(0, .045, .032, .036, .07, .04, gunmetal); b.box(0, .082, -.03, .022, .012, .12, gunmetal); b.box(0, .004, -.03, .03, .014, .11, gunmetal);
    b.tube([0, .08, .045], [0, .115, .07], .009, steel); b.box(0, .12, .073, .022, .01, .016, steel);
    b.tube([0, .02, .025], [0, -.085, .072], .025, '#8a4f24', .031, 8); b.tube([0, -.085, .072], [0, -.1, .078], .033, brass, .029, 8);
    for (const x of [-.026, .026]) b.ball(x, -.035, .047, .004, .009, .009, brass, 6, 4);
    b.tube([0, -.006, -.058], [0, -.043, -.04], .006, steel); b.tube([0, -.043, -.04], [0, -.03, .026], .006, steel); b.tube([0, -.004, -.02], [0, -.028, -.012], .005, black);
  }));
  const flash = prop('fpflash', b => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? .05 : .11; b.tri([0, 0, -.11], [Math.cos(a) * r, Math.sin(a) * r, -.02], [Math.cos(a + .6) * .025, Math.sin(a + .6) * .025, 0], i % 2 ? '#ffe680' : '#ff9a2a'); } }, 'glow');
  flash.position.set(0, .05, -.33); gun.add(flash);
  /* whip: braided handle with the lash coiled in the same fist */
  const whip = add(new THREE.Group());
  whip.add(prop('fpwhip', b => {
    for (let i = 0; i < 9; i++) b.tube([0, 0, .1 - i * .028], [0, 0, .072 - i * .028], .022 - i * .0007, i % 2 ? '#4a2a12' : '#7a4a22', .022 - (i + 1) * .0007, 8);
    b.ball(0, 0, .11, .028, .028, .025, brass, 8, 6); b.tube([0, 0, -.15], [0, 0, -.175], .019, brass, .017, 8);
  }));
  const coil = prop('fpcoil', b => { for (let l = 0; l < 3; l++) for (let i = 0; i < 22; i++) { const P = j => { const a = j / 22 * TAU; return [-.035 + l * .016 + Math.sin(a) * .012, -.1 - l * .006 + Math.cos(a) * (.095 + l * .006), Math.sin(a) * (.085 + l * .005)]; }; b.tube(P(i), P(i + 1), .009, (i + l) % 2 ? '#5c3416' : '#7a4a22', .009, 5); } });
  whip.add(coil);
  const lash = Array.from({ length: 20 }, (_, i) => add(prop('fplash' + i, b => b.tube([0, 0, 0], [0, 0, -1], .013 - i * .00045, i % 2 ? '#5c3416' : '#86532a', .0125 - i * .00045, 6))));
  /* hand grenade */
  const grenade = add(prop('fpnade', b => {
    b.ball(0, 0, 0, .054, .07, .054, '#4c5a2c', 10, 8);
    for (const y of [-.033, 0, .033]) for (let i = 0; i < 14; i++) { const r = .056 * Math.cos(y / .085), a = i / 14 * TAU, c = (i + 1) / 14 * TAU; b.tube([Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(c) * r, y, Math.sin(c) * r], .0045, '#2c3618', .0045, 4); }
    b.tube([0, .063, 0], [0, .095, 0], .024, steel, .02, 8); b.box(.012, .1, 0, .05, .012, .022, brass); b.tube([.036, .098, 0], [.062, .02, 0], .007, brass);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = (i + 1) / 10 * TAU; b.tube([-.04 + Math.cos(a) * .02, .105 + Math.sin(a) * .02, 0], [-.04 + Math.cos(c) * .02, .105 + Math.sin(c) * .02, 0], .0035, steel, .0035, 4); }
  }));
  /* fire bottle with a burning rag */
  const molotov = add(new THREE.Group());
  molotov.add(prop('fpbottle', b => {
    b.tube([0, -.09, 0], [0, .08, 0], .05, '#3f7d46', .05, 11); b.tube([0, .08, 0], [0, .13, 0], .05, '#4d9055', .019, 11); b.tube([0, .13, 0], [0, .19, 0], .019, '#4d9055', .019, 9); b.tube([0, .185, 0], [0, .2, 0], .024, '#2f6236', .024, 9);
    b.tube([0, -.035, 0], [0, .045, 0], .0515, '#e3cf9a', .0515, 11);
    b.tube([0, .195, 0], [.012, .245, 0], .02, '#e9e1c8', .014); b.tube([.012, .24, 0], [.05, .2, .01], .013, '#d8ccaa', .006);
  }));
  const fire = prop('fpfire', b => { b.ball(0, .02, 0, .028, .038, .028, '#ff8a1e', 7, 5); b.tube([0, .03, 0], [0, .11, 0], .023, '#ffb02a', .001, 7); b.ball(0, .015, .012, .015, .022, .015, '#fff09a', 6, 4); }, 'glow');
  fire.position.set(.012, .25, 0); molotov.add(fire);
  /* legs for the slide */
  const leg = (key, r0, r1) => add(prop(key + name, b => { b.tube([0, 0, 0], [0, 0, -1], r0, trouser, r1, 9); b.ball(0, 0, -1, r1, r1, r1 * .1, trouser, 9, 6); }));
  const boot = () => add(prop('fpboot', b => {
    b.tube([0, 0, .06], [0, 0, -.13], .075, hide, .068, 9); b.tube([0, .01, -.12], [0, .03, -.16], .066, hide, .078, 9);
    b.ball(0, .075, -.19, .062, .115, .055, hide, 9, 6); b.box(0, -.04, -.19, .11, .03, .07, dark);
    b.tube([0, -.02, -.13], [0, -.075, -.12], .012, steel); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.tri([0, -.08, -.12], [Math.cos(a) * .035, -.08 + Math.sin(a) * .035, -.12], [Math.cos(a + .5) * .012, -.08 + Math.sin(a + .5) * .012, -.12], brass); }
    b.box(0, .02, -.05, .155, .02, .03, brass);
  }));
  const legs = [-1, 1].map(() => ({ thigh: leg('fpthigh', .095, .07), shin: leg('fpshin', .07, .055), boot: boot() }));
  const rein = () => add(prop('fprein', b => b.tube([0, 0, 0], [0, 0, -1], .011, '#4a2c14', .011, 5)));
  const reins = [0, 1, 2, 3].map(rein);
  const loop = add(prop('fploop', b => { for (let i = 0; i < 10; i++) { const P = j => { const t = j / 10; return [(t - .5) * .34, -Math.sin(PI * t) * .11, Math.sin(PI * t) * .03]; }; b.tube(P(i), P(i + 1), .011, '#4a2c14', .011, 5); } }));
  scene.add(camera);
  scene.add(g); g.visible = false;
  FP.kit = { g, l: arm(-1), r: arm(1), gun, flash, whip, coil, lash, grenade, molotov, fire, legs, reins, loop };
}

/* where the eyes are and what they look at */
function fpCamera() {
  const C = G.cross, t = G.time, slide = G.slide > 0, sway = -(G.lane * LANE - G.x);
  let eye, drop, pz;
  const hop = G.ride ? 0 : G.y;
  if (G.ride === 'horse') { const s = FP.seat; eye = [G.x, G.y + s[1] + (slide ? .72 : 1.2), -s[2] + .34]; drop = 4.6; }
  else if (G.ride === 'bike') { eye = [G.x, G.y + (slide ? 1.5 : 1.86) + Math.sin(t * 47) * .004, .55]; drop = slide ? 3 : 4.4; }
  else if (G.flight > 0) { eye = [G.x, G.y + 1.55 + Math.sin(t * 5) * .03, .35]; drop = 2.6; }
  else if (slide) { eye = [G.x, G.y + .92 + Math.sin(t * 31) * .008, .45]; drop = 1.9; }
  else { const run = G.y < .05 ? 1 : 0; eye = [G.x + Math.sin(G.ph) * .035 * run, 1.68 + hop + (Math.abs(Math.sin(G.ph)) - .6) * .085 * run, .05]; drop = 2.7; }
  eye[1] += riseAt(0, G.x) * (G.ride ? 0 : 1);
  if (driving()) { eye[1] += .3; eye[2] += .55; }   /* from the back seat, over the driver's shoulder */
  return { pos: eye, look: [G.x + curveX(30) * .7 - sway * .35, eye[1] - drop, eye[2] - 16], roll: clamp(sway * .05, -.09, .09) + (G.ride || slide ? 0 : Math.sin(G.ph) * .009) };
}

/* camera-space (right, up, forward) to world */
function fpBasis() {
  const p = [camPos.x, camPos.y, camPos.z], f = V3.n(vSub([camLook.x, camLook.y, camLook.z], p)), r = V3.n(V3.x(f, [0, 1, 0])), u = V3.x(r, f);
  const dir = (x, y, z) => [r[0] * x + u[0] * y + f[0] * z, r[1] * x + u[1] * y + f[1] * z, r[2] * x + u[2] * y + f[2] * z];
  return { dir, at: (x, y, z) => vAdd(p, dir(x, y, z)) };
}
/* a point fixed to the horse or motorcycle, in world space */
function fpMounted(p) {
  const rz = mount.rotation.z, rx = mount.rotation.x, c = Math.cos(rz), s = Math.sin(rz), x = p[0] * c - p[1] * s, y = p[0] * s + p[1] * c, z = p[2];
  const X = -x, Z = -z, cx = Math.cos(rx), sx = Math.sin(rx);
  return [X + mount.position.x, y * cx - Z * sx + mount.position.y, y * sx + Z * cx + mount.position.z];
}
/* two-bone arm from shoulder to hand */
function fpArm(a, shoulder, hand, pole, grip, roll) {
  const to = vSub(hand, shoulder), D = vLen(to) || .01, u = vMul(to, 1 / D), stretch = Math.max(1, D / .62), l1 = .33 * stretch, l2 = .32 * stretch;
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = V3.n(vSub(pole, vMul(u, V3.d(pole, u))));
  const elbow = vAdd(shoulder, vAdd(vMul(u, x), vMul(side, h)));
  const wrist = vSub(hand, vMul(V3.n(grip), .075));
  fpSpan(a.up, shoulder, elbow); fpSpan(a.low, elbow, wrist); fpPut(a.hand, hand, grip, roll);
}

function fpUpdate(dt) {
  const k = FP.kit; if (!k) return;
  k.g.visible = fpOn();
  if (!k.g.visible) { FP.wpn = null; return; }
  k.g.position.set(0, 0, camPos.z);
  const t = G.mode === 'paused' ? 0 : dt, B = fpBasis(), A = G.anim, ride = driving() ? 'pillion' : G.ride, slide = G.slide > 0, fly = G.flight > 0;
  const w = G.cine ? 'gun' : fly ? null : A ? A.w : G.weapon, p = A ? clamp(A.t / .4, 0, 1) : 0;
  if (w !== FP.wpn) { FP.wpn = w; FP.equip = A ? 1 : 0; }
  FP.equip = Math.min(1, FP.equip + t * 4.5);
  const up = (1 - FP.equip) * -.35, air = !ride && !fly && G.y > .12, run = !ride && !fly && !slide && !air;
  const ph = G.ph, shake = ride === 'bike' ? Math.sin(G.time * 47) * .003 : 0;

  /* where each hand wants to be, and which way its knuckles point */
  let L, R, gl = B.dir(.12, -.1, 1), gr = B.dir(-.12, -.1, 1), rl = 0, rr = 0;
  if (ride === 'bike') {
    const gy = MOTO.grip[1] + .035, gz = MOTO.grip[2] - .03;
    L = fpMounted([MOTO.grip[0] - .03, gy, gz]); R = fpMounted([-MOTO.grip[0] + .03, gy, gz]);
    L[1] += shake; R[1] += shake; gl = [.1, -.35, -1]; gr = [-.1, -.35, -1];
  } else if (ride === 'horse') {
    const pull = Math.sin(ph) * .035;
    L = B.at(-.13, -.41 + pull, .7 + pull); R = B.at(.13, -.41 + pull, .7 + pull); gl = B.dir(.16, -.05, 1); gr = B.dir(-.16, -.05, 1); rl = -.35; rr = .35;
  } else if (ride === 'pillion') {
    L = B.at(-.24, -.42, .55); R = B.at(.24, -.42, .55); if (w) R = B.at(.14, -.3, .66);
  } else if (fly) {
    L = B.at(-.15, -.27 + Math.sin(G.time * 5) * .015, .74); R = B.at(.15, -.27 - Math.sin(G.time * 5) * .015, .74);
  } else if (air) {
    L = B.at(-.22, -.2, .6); R = B.at(.22, -.2, .6); gl = B.dir(.05, .5, 1); gr = B.dir(-.05, .5, 1); rl = -.6; rr = .6;
  } else if (slide) {
    L = B.at(-.27, -.3, .48); R = B.at(.24, -.34, .55); gl = B.dir(-.3, -.3, 1); gr = B.dir(.1, -.3, 1); rl = -.8;
  } else {
    const s = Math.sin(ph), c = Math.cos(ph);
    L = B.at(-.17 + Math.max(0, s) * .05, -.37 + s * .09, .65 + s * .11); R = B.at(.17 - Math.max(0, -s) * .05, -.37 - s * .09, .65 - s * .11);
    gl = B.dir(.25, .25 + s * .25, 1); gr = B.dir(-.25, .25 - s * .25, 1); rl = -1.1; rr = 1.1;
    if (w) { R = B.at(.1, -.35 + Math.abs(c) * .012, .66); }
  }

  /* the weapon hand */
  let aim = null, held = w;
  if (w === 'gun') {
    const kick = A ? Math.max(0, 1 - p * 2.2) : 0, bob = run ? Math.sin(ph * 2) * .008 : 0;
    R = B.at(.085, -.24 + bob + up + kick * .055, .68 - kick * .12);
    aim = B.dir(-.07, .07 + kick * .55, 1); gr = aim; rr = 0;
  } else if (w === 'whip') {
    if (A) { const wind = Math.max(0, 1 - p * 3); R = B.at(.13 - p * .08, -.16 + wind * .12 - p * .1, .5 + Math.min(1, p * 2) * .22); aim = B.dir(-.1, .9 * wind - p * .5, .35 + p); }
    else { R = B.at(.1, -.31 + up + Math.sin(ph * 2) * .008, .66); aim = B.dir(-.15, .75, .65); }
    gr = B.dir(-.1, 0, 1); rr = 1.35;
  } else if (w) {
    if (A) {
      const wind = p < .35 ? p / .35 : 1, out = p < .35 ? 0 : Math.min(1, (p - .35) / .4);
      R = B.at(.11 + wind * .04 - out * .13, -.29 + wind * .17 - out * .03, .68 - wind * .1 + out * .34);
      if (p > .45) held = null;
    } else R = B.at(.085, -.27 + up + Math.sin(ph * 2) * .01, .7);
    aim = B.dir(-.1, 0, 1); gr = B.dir(-.15, 0, 1); rr = 1.35;
  }

  const hide = a => { a.up.visible = a.low.visible = a.hand.visible = true; };
  hide(k.l); hide(k.r);
  fpArm(k.l, B.at(-.27, -.47, .02), L, B.dir(-1, -.7, 0), gl, rl);
  fpArm(k.r, B.at(.27, -.47, .02), R, B.dir(1, -.7, 0), gr, rr);

  /* weapons sit in the right fist */
  k.gun.visible = held === 'gun'; k.whip.visible = held === 'whip'; k.grenade.visible = held === 'grenade'; k.molotov.visible = held === 'molotov';
  if (k.gun.visible) { fpPut(k.gun, vAdd(R, B.dir(-.004, .006, .012)), aim); k.gun.scale.set(1.12, 1.12, 1.12); k.flash.visible = !!A && p < .3; k.flash.rotation.z = p * 20; }
  const cracking = held === 'whip' && !!A;
  if (k.whip.visible) { fpPut(k.whip, R, aim); k.coil.visible = !cracking; k.coil.rotation.x = -.85 + Math.sin(ph * 2) * .08; }
  if (k.grenade.visible) { fpPut(k.grenade, vAdd(R, B.dir(-.01, .06, .04)), aim, -.25); k.grenade.scale.set(1.15, 1.15, 1.15); }
  if (k.molotov.visible) { fpPut(k.molotov, vAdd(R, B.dir(-.005, .065, .03)), aim, .2); const f = .85 + Math.random() * .4; k.fire.scale.set(f, f * (.9 + Math.random() * .3), f); k.fire.rotation.z = .25 + Math.sin(G.time * 13) * .2; }
  /* the lash flies out from the handle in a travelling wave */
  k.lash.forEach(m => m.visible = cracking);
  if (cracking) {
    const tip = vAdd(R, vMul(V3.n(aim), .17)), ext = Math.min(1, p * 1.7 + .12), N = k.lash.length;
    const at = s => { const wave = Math.sin(s * 8 - p * 15) * .16 * (1 - p) * Math.sin(PI * s); return vAdd(tip, B.dir(-.3 * s * ext + wave * .5, (Math.sin(PI * s) * .5 * (1 - p) - .12 * s * p) * ext + wave, 3 * s * ext)); };
    k.lash.forEach((m, i) => fpSpan(m, at(i / N), at((i + 1) / N)));
  }

  /* reins run from the bit in the horse's mouth to the hands */
  const onHorse = ride === 'horse';
  k.reins.forEach(m => m.visible = onHorse); k.loop.visible = onHorse && !w;
  if (onHorse) {
    const J = horse.J, o = 32, bit = x => { const q = [x, 1.74, 1.17]; return fpMounted([0, 1, 2].map(i => J[o + i] * q[0] + J[o + 4 + i] * q[1] + J[o + 8 + i] * q[2] + J[o + 12 + i])); };
    /* the horse mesh faces +Z, so its +X side is on the rider's left */
    for (const [i, x, hand] of [[0, .11, L], [2, -.11, w ? L : R]]) {
      const a = bit(x), mid = vAdd(vMul(vAdd(a, hand), .5), [(x > 0 ? -1 : 1) * .03, -.09 + Math.sin(ph) * .02, 0]);
      fpSpan(k.reins[i], a, mid); fpSpan(k.reins[i + 1], mid, hand);
    }
    if (!w) fpPut(k.loop, vMul(vAdd(L, R), .5), [0, 0, -1]);
  }

  /* boots and legs stretched ahead while sliding */
  const sliding = slide && !ride && !fly;
  k.legs.forEach((leg, i) => {
    const s = i ? 1 : -1, j = Math.sin(G.time * 29 + i) * .006, base = G.y + riseAt(0, G.x);
    leg.thigh.visible = leg.shin.visible = leg.boot.visible = sliding;
    if (!sliding) return;
    const hip = [G.x + s * .11, base + .22, .2], knee = i ? [G.x + .15, base + .28 + j, -.28] : [G.x - .2, base + .5 + j, -.14], foot = i ? [G.x + .14, base + .24 + j, -.76] : [G.x - .22, base + .14, -.5];
    fpSpan(leg.thigh, hip, knee); fpSpan(leg.shin, knee, foot); fpPut(leg.boot, foot, i ? [0, .25, -1] : [-.1, -.2, -1], i ? .15 : -.3);
  });
}
