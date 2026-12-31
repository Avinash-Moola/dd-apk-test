'use strict';
/* The buddy: called with the button, rides up on a horse or motorcycle, takes the runner on behind and does the driving
   (lane changes, jumps, ducks, the raised lane at a crossing) while the runner is free to shoot. */
const BUDDY_TIME = 15, BUDDY_REST = 30, BUDDY_ARRIVE = 1.2;
const BUDDY_OF = { cowboy: 'cowgirl', cowgirl: 'cowboy', apacheMan: 'apacheWoman', apacheWoman: 'apacheMan' };
const BUDDY_NAME = { cowboy: 'cowboy', cowgirl: 'cowgirl', apacheMan: 'Apache man', apacheWoman: 'Apache woman' };
let buddyRig = null, buddyCrew = {};
const driving = () => !!G.buddy && G.buddy.phase === 'drive';

function buddyParts(name) {
  if (!buddyRig) { buddyRig = { g: new THREE.Group(), horse: new Actor('horse'), bike: bikeMesh(), shadow: shadowMesh() }; buddyRig.g.add(buddyRig.horse.mesh, buddyRig.bike); buddyRig.shadow.scale.set(.5, 1, 1.3); }
  return buddyCrew[name] || (buddyCrew[name] = new Actor(modelOf(name)));
}
function callBuddy() {
  const C = G.cross;
  if (G.mode !== 'play' || G.cine || G.roar || G.buddy || G.buddyCool > 0 || G.ride || G.flight > 0 || (C && !C.landed && (C.jumping || C.falling || C.d < 60))) return;
  const name = BUDDY_OF[who], type = who.startsWith('apache') ? 'horse' : pick(['horse', 'bike']), actor = buddyParts(name);
  const side = G.lane !== 0 ? -G.lane : pick([-1, 1]);
  G.buddy = { phase: 'in', t: 0, name, type, actor, d: -7, x: G.x + side * LANE, side, y: 0, ph: 0 };
  buddyRig.horse.mesh.visible = type === 'horse'; buddyRig.bike.visible = type === 'bike';
  if (type === 'bike') buddyRig.bike.children[0].geometry = bikeBody(buddyRig.bike.userData.hue);
  actor.cur = {}; buddyRig.g.add(actor.mesh); buddyRig.g.rotation.set(0, PI, 0); buddyRig.g.position.set(G.buddy.x, 0, 7);
  scene.add(buddyRig.g, buddyRig.shadow); Sound.play(type === 'horse' ? 'neigh' : 'rev');
}
/* the driver alone on his own mount, arriving or riding off */
function poseBuddyRig(B, t) {
  let seat = MOTO.seat;
  if (B.type === 'horse') seat = poseHorse(buddyRig.horse, B.y > .25 ? 'jump' : 'run', B.ph += t * 15, 0);
  else buddyRig.bike.userData.wheels.forEach(w => w.rotation.x += t * G.speed / .32);
  B.actor.apply(B.actor.smooth(B.type === 'horse' ? humanPose('saddle', B.ph, G.time) : motoPose(B.actor), .5), seat);
  buddyRig.g.position.set(B.x + curveX(B.d), B.y, -B.d); buddyRig.shadow.position.set(B.x + curveX(B.d), .045, -B.d);
  if (B.y < .05 && Math.random() < t * 20) effect(puff('#e3c08a'), B.x + rand(-.3, .3), .15, -B.d + .8, 0, rand(.2, .8), 0, .5, 2);
}
function boardBuddy() {
  const B = G.buddy; B.phase = 'drive';
  scene.remove(buddyRig.g, buddyRig.shadow);
  G.ride = null; startRide(B.type); G.rideT = BUDDY_TIME;
  if (B.type === 'bike') { const hue = buddyRig.bike.userData.hue; bike.children[0].geometry = bikeBody(hue); bike.userData.hue = hue; }
  mount.add(B.actor.mesh);
  if (!G.weapon) giveWeapon('gun');
}
/* time is up (or the ride is lost): the runner steps off and the buddy carries on up the road */
function buddyLeave() {
  const B = G.buddy; if (!B || B.phase === 'out') return;
  if (B.phase === 'in') return;   /* still on the way: the runner losing their own mount does not turn them back */
  Object.assign(B, { phase: 'out', t: 0, d: 0, x: G.x, y: G.y, side: G.lane !== 0 ? -G.lane : pick([-1, 1]) });
  buddyRig.horse.mesh.visible = B.type === 'horse'; buddyRig.bike.visible = B.type === 'bike';
  buddyRig.g.add(B.actor.mesh); scene.add(buddyRig.g, buddyRig.shadow);
  G.buddyCool = BUDDY_REST;
}
function endBuddy(rest) {
  if (!G.buddy) return;
  const m = G.buddy.actor.mesh; if (m.parent) m.parent.remove(m);
  if (buddyRig) scene.remove(buddyRig.g, buddyRig.shadow);
  G.buddy = null; if (rest) G.buddyCool = BUDDY_REST;
}

/* ---------- the driving ---------- */
/* what lies ahead: lane position, distance, half length and how to get past it */
function buddyHazards() {
  const list = [];
  for (const o of objs) {
    if (o.dead || (o.kind !== 'obstacle' && o.kind !== 'board' && o.kind !== 'bullet')) continue;
    const how = o.kind === 'board' || o.duck || o.bird ? 'duck' : o.h > 1.2 ? 'wall' : 'jump';
    const xs = o.lanes ? o.lanes.map(l => l * LANE) : [o.crossing ? o.mesh.position.x - curveX(o.d) : o.lane * LANE];
    for (const x of xs) list.push({ x, d: o.d, half: o.long || .4, how });
  }
  const B = G.boss; if (B && !B.dying && B.state === 'charge' && B.d < 45) list.push({ x: B.x, d: B.d, half: 1.8, how: 'wall' });
  return list;
}
function driveBuddy(v) {
  const C = G.cross, list = buddyHazards(), ahead = v * .9 + 6;
  if (C && (C.jumping || C.falling)) return;
  let best = G.lane, top = -1e9;
  for (const l of [-1, 0, 1]) {
    let s = l === G.lane ? .5 : -Math.abs(l - G.lane) * .2;
    /* at a crossing only the raised lane will do */
    if (C && !C.landed && C.d < 130) s += l === C.lane ? 1000 : 0;
    for (const h of list) { const rel = h.d; if (Math.abs(h.x - l * LANE) < 1 && rel > -h.half - .5 && rel < ahead) s -= h.how === 'wall' ? 100 - rel : h.how === 'jump' ? 2 : 1; }
    for (const o of objs) if (!o.dead && o.kind === 'pickup' && o.lane === l && o.d > 2 && o.d < 20 && o.type !== 'horse' && o.type !== 'bike' && o.type !== 'rocket') s += .06;
    if (s > top) { top = s; best = l; }
  }
  if (best !== G.lane) { G.lane = best; Sound.play('lane'); }
  const floor = riseAt(0, G.x), near = h => Math.abs(h.x - G.x) < 1.1 && h.d > -h.half && h.d - h.half < v * .24 + .6;
  if (list.some(h => h.how === 'duck' && near(h))) { G.slide = Math.max(G.slide, .35); if (G.y > floor + .01) G.vy = -14; }
  else if (G.y <= floor + .001 && G.vy <= 0 && list.some(h => h.how !== 'duck' && near(h))) { G.vy = 9; G.slide = 0; Sound.play('jump'); }
}
function updateBuddy(t, step) {
  if (G.buddyCool > 0) G.buddyCool = Math.max(0, G.buddyCool - t);
  const B = G.buddy; if (!B) return;
  B.t += t;
  if (B.phase === 'in') {
    if (G.flight > 0) return endBuddy(true);
    const p = clamp(B.t / BUDDY_ARRIVE, 0, 1);
    B.d = -7 * Math.pow(1 - p, 2); B.x = G.x + B.side * LANE * (1 - ease((p - .5) / .5));
    poseBuddyRig(B, t); if (p >= 1) boardBuddy();
  } else if (B.phase === 'drive') driveBuddy(step / Math.max(t, 1e-4));
  else {
    B.d += (6 + B.t * 22) * t; B.x += (clamp(B.x + B.side * LANE, -LANE, LANE) - B.x) * Math.min(1, t * 2); B.y = Math.max(0, B.y - 6 * t);
    poseBuddyRig(B, t); if (B.d > 65) endBuddy(false);
  }
}
/* both riders on the one mount: moves the driver into the saddle and returns where the runner sits behind */
function buddySeat(out, root, duck) {
  const B = G.buddy, moto = B.type === 'bike';
  const lead = moto ? MOTO.seat : [root[0], root[1], root[2] + .22];
  B.actor.apply(B.actor.smooth(moto ? motoPose(B.actor, duck) : humanPose(duck ? 'duck' : 'saddle', G.ph, G.time), .5), lead);
  B.actor.mesh.visible = !cineHides();
  /* the passenger sits astride, holding on, or with the weapon hand raised */
  const ride = humanPose(duck ? 'duck' : 'saddle', G.ph + 1, G.time);
  for (const k in ride) out[k] = ride[k];
  if (!duck) for (const [s, x] of SIDES) { out[s + 'UpperArm'] = [-.85, 0, x * .3]; out[s + 'LowerArm'] = [-.8, -x * .35, 0]; out[s + 'Hand'] = [0, 0, 0]; }
  if (G.weapon) { out.RightUpperArm = [-1.3, 0, -.5]; out.RightLowerArm = [-.35, 0, 0]; }
  return moto ? [0, MOTO.seat[1] + .07, MOTO.seat[2] - .48] : [root[0], root[1] + .04, root[2] - .4];
}
/* whom the passenger shoots at: the nearest rider or beast ahead, since steering is not theirs */
function buddyAim(own) {
  if (!driving()) return own;
  const foes = gangAlive().filter(b => b.d > 1 && b.d < 90);
  const B = G.boss; if (B && !B.dying && B.state !== 'gone' && B.d > 1 && B.d < 90) foes.push(B);
  if (!foes.length) return own;
  foes.sort((a, b) => a.d - b.d);
  return clamp(Math.round(foes[0].x / LANE), -1, 1);
}
function buddyHUD() {
  const btn = $('buddybtn'), name = BUDDY_OF[who], B = G.buddy;
  if (btn.dataset.who !== name) { btn.dataset.who = name; const label = `Call your ${BUDDY_NAME[name]} buddy (Q)`; btn.title = label; btn.setAttribute('aria-label', label); }
  const ready = !B && !(G.buddyCool > 0), on = !!B && B.phase !== 'out';
  btn.style.setProperty('--p', Math.round((on ? (B.phase === 'in' ? 1 : G.rideT / BUDDY_TIME) : ready ? 1 : 1 - G.buddyCool / BUDDY_REST) * 100) + '%');
  /* on a horse, motorcycle or rocket of your own there is nobody to call */
  const off = !on && (!!G.ride || G.flight > 0);
  btn.className = on ? 'on' : off ? 'off' : ready ? 'ready' : 'rest'; btn.disabled = off;
}
