'use strict';
/* The gangs (bandits, or mounted archers in Apache Territory), their leader, and the slow-motion shot of his fall. */
const APACHE_GANG = [['apacheMan', '#b03a2e'], ['apacheWoman', '#2f5f9e'], ['apacheMan', '#c98a22'], ['apacheWoman', '#7a3f8a'], ['apacheMan', '#3f8a3a']];
const apacheLand = () => G.streetIndex === 5 || tribeNear(16);
const gangAlive = () => bandits.filter(b => !b.dying);

/* a short bow held in the left hand: the limbs run along the hand's X, the arrow along the arm */
function bowMesh(drawn) {
  return prop(drawn ? 'bowdrawn' : 'bowrest', b => {
    const P = t => [t * .56, -.09 + .2 * t * t + (Math.abs(t) > .86 ? -(Math.abs(t) - .86) * .5 : 0), 0];
    for (let i = -8; i < 8; i++) b.tube(P(i / 8), P((i + 1) / 8), .024 - Math.abs(i + .5) * .0014, i === -1 || i === 0 ? '#c9a46a' : i % 2 ? '#6a3a1a' : '#8a5228', .024 - Math.abs(i + 1) * .0014, 6);
    const nock = [0, drawn ? .36 : .07, 0];
    for (const t of [-1, 1]) b.tube(P(t), nock, .005, '#f2ead8', .005, 3);
    if (drawn) { b.tube([0, .36, 0], [0, -.3, 0], .011, '#d9b77a', .011, 5); b.tube([0, -.3, 0], [0, -.4, 0], .035, '#cfd4d8', .002, 4); for (const x of [-.035, .035]) b.tri([0, .34, 0], [x, .39, 0], [0, .24, 0], '#b0402c'); }
  });
}
const bagMesh = () => prop('bag', q => { q.ball(0, 0, 0, .2, .24, .18, '#c9a45a'); q.tube([0, .2, 0], [0, .34, 0], .06, '#8a5a2a', .1); q.box(0, 0, -.19, .05, .18, .01, '#4f7f3a'); });
const quiverMesh = () => prop('quiver', b => {
  b.tube([.1, -.12, -.17], [-.13, .42, -.19], .065, '#7a4a2a', .082, 8); b.tube([-.09, .32, -.188], [-.11, .36, -.189], .088, '#2e8c86', .088, 8);
  for (let i = 0; i < 4; i++) { const x = -.17 + i * .03, z = -.21 + (i % 2) * .04; b.tube([-.12 + i * .012, .4, z], [x - .02, .6, z], .008, '#d9b77a', .008, 4); b.tri([x - .02, .62, z], [x - .065, .53, z], [x - .01, .5, z], i % 2 ? '#f4efe2' : '#b0402c'); b.tri([x - .02, .62, z], [x + .025, .54, z], [x - .01, .5, z], '#f4efe2'); }
});
/* an arrow in flight: the head leads, towards the runner */
const arrowMesh = () => prop('arrow', b => {
  b.tube([0, 0, -.55], [0, 0, .42], .022, '#e8c88a', .022, 6); b.tube([0, 0, .42], [0, 0, .66], .075, '#e8eef2', .002, 4);
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.tri([0, 0, -.58], [x * .11, y * .11, -.62], [0, 0, -.3], '#ff5a2a');
}, 'glow');
/* twisted round in the saddle: bow arm out behind, other hand drawing the string to the cheek */
function archerPose(ph) {
  const r = humanPose('saddle', ph, G.time);
  r.Spine = [.1, 1.3, 0]; r.Neck = [0, .2, 0]; r.Head = [-.05, .25, 0];
  r.LeftUpperArm = [0, 0, 1.5]; r.LeftLowerArm = [0, 0, .04]; r.LeftHand = [0, 0, 0];
  r.RightUpperArm = [0, 0, -1.55]; r.RightLowerArm = [0, 0, -2.6]; r.RightHand = [0, 0, 0];
  return r;
}
const leaderMark = () => prop('leadermark', b => {
  const n = 4; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, P = t => [Math.cos(t) * .2, 0, Math.sin(t) * .2]; b.tri(P(a), P(c), [0, -.3, 0], i % 2 ? '#ff3a22' : '#c4201a'); b.tri(P(c), P(a), [0, .14, 0], i % 2 ? '#ffd23f' : '#ffb414'); }
}, 'glow');

function startWave() {
  const tribe = apacheLand();
  Sound.play('alarm'); G.gang = tribe ? 'apache' : 'bandit';
  for (let i = 0; i < 5; i++) {
    const onHorse = tribe || i % 2 === 0, g = new THREE.Group(); let h = null, bk = null;
    const rider = new Actor(tribe ? APACHE_GANG[i].join(':') : 'bandit' + i);
    if (onHorse) { h = new Actor('banditHorse' + i); g.add(h.mesh); } else { bk = bikeMesh(); g.add(bk); }
    g.add(rider.mesh); g.rotation.y = PI; g.scale.set(1.2, 1.2, 1.2); scene.add(g);
    const b = { mesh: g, rider, horse: h, bike: bk, archer: tribe, lane: [-1, 0, 1, -1, 1][i], hp: 1, d: 16 + i * 1.8, goal: 19 + i * 2.2, shot: rand(2.5, 4.5) + i * .4, aim: 0, weave: rand(2, 4), y: 0, vy: 0, ph: i, dying: 0 };
    if (tribe) { b.bow = bowMesh(false); b.drawn = bowMesh(true); b.drawn.visible = false; rider.by.LeftHand.add(b.bow, b.drawn); b.bow.position.set(0, -.02, 0); b.drawn.position.set(0, -.02, 0); rider.by.Spine.add(quiverMesh()); }
    b.bag = i % 2 === 1 || Math.random() < .3; if (b.bag) { const s = bagMesh(); s.position.set(.38, 1.1, -.2); if (onHorse) s.position.set(.42, 1.45, -.45); g.add(s); }
    const side = i % 2 ? 1 : -1; b.x = side * (voidSide(16) === side ? 2.6 : 9);
    bandits.push(b);
  }
  for (let i = 0; i < 2; i++) addPickup(pick(['gun', 'gun', 'grenade', 'molotov']), freeLane(45 + i * 20), 45 + i * 20);
}
/* the last one still riding leads the gang: bigger, marked, and two extra hits to bring down */
function promoteLeader() {
  const left = gangAlive(); if (left.length !== 1 || left[0].leader) return;
  const b = left[0]; b.leader = true; b.hp = 3; b.size = 1.2; b.goal = 17; b.bag = true;
  b.mark = leaderMark(); b.mark.position.set(0, 3.05, 0); b.mesh.add(b.mark); Sound.play('alarm');
}
const dropBag = b => addPickup('diamond', clamp(Math.round(b.x / LANE), -1, 1), Math.max(8, b.d));
function hitBandit(b, by) {
  if (b.dying) return;
  if (b.leader && b.hp <= 1 && by === 'gun') return void startCine(b);   /* the shot is replayed from the muzzle */
  b.hp--; Sound.play('hurt'); burst(b.mesh.position.x, 1.5, b.mesh.position.z, '#e8d2a8', 10, 4);
  if (b.hp > 0) { b.flinch = .3; return; }
  b.dying = .001; if (b.mark) b.mark.visible = false;
  if (b.bag) dropBag(b);
  promoteLeader();
}

function updateBandits(dt, step) {
  if (apacheLand() && G.tribeWave !== G.loops) { G.tribeWave = G.loops; G.nextWave = Math.min(G.nextWave, G.score + 500); }   /* the archers show up soon after the border */
  if (!bandits.length) {
    if (G.waveOn) { G.waveOn = false; G.nextWave = G.score + 3000; G.tRocket = 60; }
    if (G.score >= G.nextWave && !G.cross && !G.boss && G.flight <= 0) { G.waveOn = true; startWave(); }
    return;
  }
  const alive = gangAlive().length;
  if (alive && G.flight <= 0 && (!G.weapon || G.weapon === 'whip' || G.ammo <= 1) && !objs.some(o => o.kind === 'pickup' && AMMO[o.type] && o.type !== 'whip' && o.d > 8)) addPickup(pick(['gun', 'gun', 'grenade', 'molotov']), freeLane(48), 48);
  for (const b of bandits) {
    if (b.dying) {
      /* until the slug arrives he rides on as before */
      if (b.cine && G.cine && G.cine.b === b && G.cine.t < HIT) {
        b.ph += dt * (G.cine.fired ? 4 : 13); const seat = b.horse ? poseHorse(b.horse, 'run', b.ph, 0) : MOTO.seat;
        poseRider(b, seat, b.horse ? 'saddle' : 'bike'); b.from = seat.slice(); b.mesh.position.set(b.x + curveX(b.d), b.y, -b.d); continue;
      }
      b.dying += dt; b.d -= b.cine ? step : step * .7;
      if (b.cine) fallLeader(b, dt); else b.mesh.visible = b.dying < .25;
      b.mesh.position.set(b.x + curveX(b.d), 0, -b.d); continue;
    }
    b.ph += dt * 13; b.d += (b.goal - b.d) * Math.min(1, dt * .9);
    if (b.leader) { b.size = Math.min(1.45, b.size + dt * .5); b.mesh.scale.set(b.size, b.size, b.size); b.mark.rotation.y += dt * 4; b.mark.position.y = 3.05 + Math.sin(G.time * 6) * .08; }
    if (b.flinch > 0) b.flinch -= dt;
    if ((b.weave -= dt) <= 0) { b.weave = rand(1.5, 3.5); b.lane = pick([-1, 0, 1]); }
    let lane = b.lane;
    if (alive <= 2) { const o = objs.find(o => o.kind === 'obstacle' && !o.crossing && o.lane === lane && o.d > b.d - 1 && o.d < b.d + 9); if (o) { if (o.type === 'gap' || Math.random() < .02) { if (b.y <= 0) b.vy = 7; } else b.lane = lane = [-1, 0, 1].find(l => l !== o.lane && Math.abs(l - o.lane) === 1); } }
    b.x += (lane * LANE - b.x) * Math.min(1, dt * 3.5);
    if (b.y > 0 || b.vy > 0) { b.vy -= 22 * dt; b.y = Math.max(0, b.y + b.vy * dt); if (!b.y) b.vy = 0; }
    if (b.aim > 0) {
      if (Math.random() < (b.archer ? .25 : .5)) effect(spark('#ff3a1e'), b.aimLane * LANE + curveX(b.d - 3), 1.2, -(b.d - 3), 0, 0, 0, .1, -1);
      if ((b.aim -= dt) <= 0) {
        const m = b.archer ? arrowMesh() : prop('ebullet', s => s.ball(0, 0, 0, .14, .14, .28, '#ff5a2a'), 'glow');
        Sound.play(b.archer ? 'throw' : 'enemy'); add('bullet', 'bullet', b.aimLane, b.d - 1, m, { y: b.archer ? 1.15 : 1.1, speed: b.archer ? 15 : 16 });
      }
    } else if ((b.shot -= dt) <= 0 && G.flight <= 0 && b.d < 30 && Math.abs(b.x) < 3) {
      b.shot = rand(1.8, 3); const l = Math.round(G.x / LANE);
      if (!objs.some(o => o.type === 'diamond' && o.lane === l && o.d > 0 && o.d < 36)) { b.aim = b.archer ? .8 : .35; b.aimLane = l; }
    }
    if (b.horse) { const seat = poseHorse(b.horse, b.y > 0 ? 'jump' : 'run', b.ph, b.vy); poseRider(b, seat, 'saddle'); }
    else { b.bike.userData.wheels.forEach(w => w.rotation.x += dt * 40); b.mesh.rotation.z = (b.lane * LANE - b.x) * .08; poseRider(b, MOTO.seat, 'bike'); }
    b.mesh.position.set(b.x + curveX(b.d), b.y, -b.d);
  }
  for (const b of bandits) if ((!b.cine && b.dying > 1) || b.d < -10) { scene.remove(b.mesh); b.gone = true; }
  bandits = bandits.filter(b => !b.gone);
}
function poseRider(b, seat, mode) {
  const aiming = b.aim > 0, target = mode === 'bike' ? motoPose(b.rider) : b.archer && aiming ? archerPose(b.ph) : humanPose('saddle', b.ph, G.time);
  const r = { ...b.rider.smooth(target, .4) };
  if (aiming && !b.archer) { r.RightUpperArm = [-1.55, 0, 0]; r.RightLowerArm = [0, 0, 0]; }
  if (b.flinch > 0) r.Spine = [(r.Spine || [0])[0] - b.flinch * 1.6, (r.Spine || [0, 0])[1], .2];
  if (b.bow) { b.bow.visible = !aiming; b.drawn.visible = aiming; }
  b.rider.apply(r, seat); b.seat = seat;
}

/* ---------- the last shot: follow the slug, swing to one side of the road, watch him fall ---------- */
const FIRE = 1.25, HIT = 5.4, CINE = 8.6;   /* seconds of real time: into the eyes and fire, the slug lands, the whole shot */
/* while he takes aim the view is his own eyes; he stays out of the picture until the camera has pulled away */
const cineAiming = () => !!G.cine && G.cine.t > .55 && G.cine.t < FIRE + .3;
const cineHides = () => !!G.cine && G.cine.t > .55 && G.cine.t < FIRE + (HIT - FIRE) * .55;
const fleck = col => prop('fleck' + col, b => b.ball(0, 0, 0, .04, .04, .04, col, 5, 3), 'glow');
const ease = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const slugMesh = () => {
  const g = group(prop('slug', b => { b.tube([0, 0, .1], [0, 0, -.04], .048, '#c8862c', .048, 10); b.tube([0, 0, -.04], [0, 0, -.11], .048, '#d99a50', .026, 10); b.tube([0, 0, -.11], [0, 0, -.135], .026, '#e8b878', .004, 10); b.tube([0, 0, .06], [0, 0, .08], .052, '#8a5a1c', .052, 10); }),
    prop('slugtrail', b => { b.tube([0, 0, .14], [0, 0, .5], .01, '#fff1c0', .001, 6); for (const [z, r] of [[.22, .046], [.36, .058]]) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, c = (i + 1) / 14 * TAU; b.tube([Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(c) * r, Math.sin(c) * r, z], .0028, '#f4f8ff', .0028, 3); } }, 'smoke'));
  return g;
};
/* the middle of the rider's chest, in the world */
function chestOf(b) { const g = b.mesh, s = g.scale.x, rp = b.rider.bones[0].position; return [g.position.x - s * rp.x, g.position.y + s * (rp.y + .3), g.position.z - s * rp.z]; }
function startCine(b) {
  b.cine = true; b.hp = 0; b.dying = .001; b.aim = 0; if (b.mark) b.mark.visible = false;
  b.from = b.seat ? b.seat.slice() : [0, 1.6, 0]; b.d = clamp(b.d, 9, 40); b.mesh.position.set(b.x + curveX(b.d), b.y, -b.d);
  const slug = slugMesh(); scene.add(slug); slug.visible = false;
  const start = [G.x + .2, G.y + (G.ride ? 1.95 : 1.32), -.75], lane = Math.round(b.x / LANE);
  /* watch from the far side of the road from him; a man in the middle may be seen from either */
  G.cine = { b, t: 0, side: lane ? -Math.sign(lane) : pick([-1, 1]), focus: G.focusOn, landed: false, hit: false, fired: false, slug, start,
    cam0: { pos: [camPos.x, camPos.y, camPos.z], look: [camLook.x, camLook.y, camLook.z], fov: camFov } };
  G.anim = null;
  if (G.focusOn) setFocus(false);
  for (const o of [...objs]) if (o.kind === 'bullet') remove(o);
  for (const s of shots) scene.remove(s.mesh); shots.length = 0;
  if (b.bow) { b.bow.visible = true; b.drawn.visible = false; }
}
/* the shooter's eyes, turned on the leader */
function aimView() {
  const e = fpCamera(), A = chestOf(G.cine.b);
  return { pos: e.pos, look: [A[0], A[1] - .1, A[2]] };
}
/* the slug leaves from where the revolver's muzzle sits in that view */
function fireSlug(C) {
  const v = aimView(), f = V3.n(vSub(v.look, v.pos)), r = V3.n(V3.x(f, [0, 1, 0])), u = V3.x(r, f);
  C.start = v.pos.map((q, i) => q + f[i] * 1.04 + r[i] * .06 - u[i] * .165); C.eye = v.pos; C.fired = true; C.slug.visible = true; Sound.play('gun');
  effect(fleck('#ffd23f'), C.start[0], C.start[1], C.start[2], 0, 0, 0, .06, -1);
}
const flight = C => clamp((C.t - FIRE) / (HIT - FIRE), 0, 1);
const slugAt = C => { const u = flight(C), k = 1 - Math.pow(1 - u, 1.6), end = chestOf(C.b); return [0, 1, 2].map(i => lerp(C.start[i], end[i], k)); };
function moveSlug(C) {
  const p = slugAt(C), end = chestOf(C.b); C.slug.position.set(p[0], p[1], p[2]);
  const d = V3.n([end[0] - C.start[0], end[1] - C.start[1], end[2] - C.start[2]]); fpAim(C.slug, d, C.t * 6); C.slug.children[1].visible = C.t > FIRE + .25;
  const big = .5 + .5 * ease((flight(C) - .5) / .4); C.slug.scale.set(big, big, big);   /* so it still reads from the roadside */
}
/* thrown back out of the saddle, turning over, a bounce and then still; the mount bolts on without him */
function fallLeader(b) {
  const C = G.cine, t = C && C.b === b ? (C.t - HIT) * 1.1 : CINE;
  const p = clamp((t - .55) / 1.55, 0, 1), hit = clamp((t - 2.1) / .4, 0, 1), side = (C ? C.side : 1);
  const r = { ...b.rider.smooth(t < .55 ? humanPose('saddle', b.ph, G.time) : p < .75 ? humanPose('fall', 0, G.time) : humanPose('down', 0, G.time), t < .55 ? .1 : .16) };
  if (t < 1.1) { const jolt = Math.sin(clamp(t / 1.1, 0, 1) * PI); r.Spine = [-.7 * jolt, .2 * jolt, .15 * jolt]; r.Head = [-.5 * jolt, 0, 0]; r.LeftUpperArm = [-2.2 * jolt, 0, .9 * jolt]; r.RightUpperArm = [-1.8 * jolt, 0, -1.1 * jolt]; }
  if (p > 0) r.Hips = [-1.55 * p * p * (3 - 2 * p), 0, side * .5 * Math.sin(p * PI)];
  /* the group is turned round, so local +x is the world's -x */
  b.rider.apply(r, [lerp(b.from[0], -side * .8, p), lerp(b.from[1], .2, p * p) + Math.sin(p * PI) * .45 + Math.sin(hit * PI) * .12, lerp(b.from[2], -.9, p)]);
  if (b.horse) { if (t > .55) b.horse.mesh.position.z += G.dt * (5 + (t - .55) * 7); poseHorse(b.horse, 'run', b.ph += G.dt * 13); b.horse.mesh.visible = b.horse.mesh.position.z < 30; }
  else if (b.bike) { b.bike.rotation.z = Math.min(1.35, p * 2) * side; b.bike.userData.wheels.forEach(w => w.rotation.x += G.dt * 30); }
  if (C && C.b === b && !C.landed && p >= 1) { C.landed = true; Sound.play('thud'); for (let i = 0; i < 16; i++) effect(puff(), b.mesh.position.x + side * 1.1 + rand(-.7, .7), .2, b.mesh.position.z + 1.1 + rand(-.6, .6), rand(-1.5, 1.5), rand(.3, 1.8), rand(-1, 1), 1, 2.4); }
}
/* where the camera goes: into his eyes, along behind the slug, then out to the roadside, square on to the road */
function cineCamera() {
  const C = G.cine; if (!C || C.t > CINE - .7) return null;
  const A = chestOf(C.b), side = C.side, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  if (!C.fired) {
    const v = aimView(), k = ease(C.t / .8);
    return { pos: mix(C.cam0.pos, v.pos, k), look: mix(C.cam0.look, v.look, k), fov: lerp(C.cam0.fov, 56, k), k: 1, clear: null };
  }
  const S = C.start, p = slugAt(C), u = flight(C);
  const way = V3.n([A[0] - S[0], A[1] - S[1], A[2] - S[2]]);   /* the camera sits on the line of flight, so the slug stays mid-picture */
  const chase = [p[0] - way[0] * 1.2, p[1] - way[1] * 1.2 + .18, p[2] - way[2] * 1.2];
  const follow = ease((C.t - FIRE - .12) / .8), swing = ease((u - .5) / .42);
  let pos = mix(C.eye, chase, follow), look = mix(A, [p[0] + way[0] * 1.6, p[1] + way[1] * 1.6 + .02, p[2] + way[2] * 1.6], follow), fov = lerp(56, 50, follow);
  if (swing > 0) {
    /* turn round the man, a quarter circle, and back away to the edge of the road */
    const rel = [pos[0] - A[0], pos[1] - A[1], pos[2] - A[2]], a0 = Math.atan2(rel[0], rel[2]), r0 = Math.hypot(rel[0], rel[2]);
    const a = lerp(a0, side * PI / 2, swing), r = lerp(r0, 13, swing);
    const x = A[0] + Math.sin(a) * r;
    /* stay well above any bank at the roadside, and don't sink with him as he falls */
    pos = [x, lerp(pos[1], Math.max(A[1], 1.6) + 1.1 + bankY(C.b.d, x), swing), A[2] + Math.cos(a) * r];
    const fall = ease((C.t - HIT) / 1.8);
    /* until it lands, keep both the slug and the man in the picture */
    look = mix(look, C.hit ? [A[0], A[1] - .45 * fall, A[2] + .5 * fall] : mix(p, A, .5), swing); fov = lerp(fov, 56, swing);
  }
  return { pos, look, fov, k: 1, clear: swing > .15 ? C.b.d : null };
}
/* keeps the runner out of trouble while the camera is elsewhere: change lane if one is clear, else jump or duck */
function autoDodge() {
  const threats = objs.filter(o => !o.dead && (o.kind === 'obstacle' || o.kind === 'board') && o.d > -.3 && o.d < 8);
  const lanesOf = o => o.lanes || [Math.round(o.lane)], busy = l => threats.some(o => lanesOf(o).includes(l));
  if (!busy(G.lane)) return;
  const free = [-1, 0, 1].filter(l => !busy(l)).sort((a, b) => Math.abs(a - G.lane) - Math.abs(b - G.lane))[0];
  if (free !== undefined) { G.lane += Math.sign(free - G.lane); return; }
  const o = threats.filter(o => lanesOf(o).includes(G.lane)).sort((a, b) => a.d - b.d)[0];
  if (o.d > 4.5 || G.flight > 0) return;
  if (o.duck || o.kind === 'board' || (o.bird && !o.swoop)) G.slide = .5; else if (G.y <= riseAt(0, G.x) + .01) G.vy = 8;
}
/* real time drives the shot; returns how fast the world runs meanwhile */
function updateCine(dt) {
  const C = G.cine; if (!C) return 1;
  C.t += dt;
  if (C.t >= FIRE && !C.fired) fireSlug(C);
  /* the revolver kicks in real time, however slowly the world is going */
  if (C.t < FIRE + .34) G.anim = C.fired ? { w: 'gun', t: Math.min(.4, (C.t - FIRE) * 1.3) } : null;
  if (C.slug && C.fired) {
    if (C.t < HIT) moveSlug(C);
    else {   /* impact */
      scene.remove(C.slug); C.slug = null; C.hit = true; const A = chestOf(C.b); Sound.play('hurt');
      for (let i = 0; i < 14; i++) effect(fleck(pick(['#ffd23f', '#fff1c0', '#ff8a1e'])), A[0], A[1], A[2] + .15, rand(-2.5, 2.5), rand(-1.5, 2.5), rand(-1, 2), rand(.1, .3), -1);
    }
  }
  if (C.t >= CINE) { G.cine = null; G.safe = 1.5; if (C.b.bag) dropBag(C.b); if (C.focus && G.focus > 0) setFocus(true); return 1; }
  autoDodge();
  return C.t < HIT ? .05 : C.t < CINE - .8 ? .2 : lerp(.2, 1, (C.t - (CINE - .8)) / .8);
}
function cineHUD() {
  const on = !!(G.cine || G.roar) && G.mode !== 'menu' && G.mode !== 'over';
  if ($('cine').hidden !== !on) { $('cine').hidden = !on; $('hud').classList.toggle('cine', on); }
  if (on && G.roar) return set('cinetext', `${BEASTS[G.roar.B.type][0]} attacks!`);
  if (on) set('cinetext', !G.cine.hit ? '' : G.cine.b.archer ? 'Apache leader down!' : 'Gang leader down!');
}
