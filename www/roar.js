'use strict';
/* The first time each wild animal turns and charges, the camera goes up the road to meet it while it smashes
   through something standing in its way, then draws back to wherever the runner was watching from. */
const ROAR_IN = 1.5, ROAR_OUT = 1.3, ROAR = 4.8;   /* seconds of real time */
const ROAR_PREY = { lion: 'barrel', wolf: 'fence', bear: 'wagon', buffalo: 'wagon' };
/* 0: the usual view, 1: up at the animal */
const roarW = () => G.roar ? ease(G.roar.t / ROAR_IN) * (1 - ease((G.roar.t - (ROAR - ROAR_OUT)) / ROAR_OUT)) : 0;

function startRoar(B) {
  B.shown = true;
  const od = B.d - 9, x = B.lane * LANE, type = !deadNear(od) ? ROAR_PREY[B.type] : B.type === 'lion' || B.type === 'wolf' ? 'bigskull' : 'skeleton';
  for (const o of [...objs]) if (o.kind === 'bullet' || ((o.kind === 'obstacle' || o.kind === 'pickup') && Math.abs(o.d - od) < 12 && (o.lanes || [Math.round(o.lane)]).includes(B.lane))) remove(o);
  for (const s of shots) scene.remove(s.mesh); shots.length = 0;
  const prey = add('obstacle', type, B.lane, od, obstacleMesh(type), { h: OBST[type].h, long: OBST[type].long });
  prey.mesh.position.set(x + curveX(od), 0, -od);
  G.roar = { t: 0, B, prey, x, side: B.lane ? -Math.sign(B.lane) : pick([-1, 1]), at: od, smashed: false, bits: [] };
  G.anim = null; B.x = x; Sound.play(B.type);
}
function smashPrey(R) {
  const o = R.prey, x = R.x + curveX(o.d), z = -o.d; R.smashed = true;
  burst(x, 1, z, '#c89a66', 16, 7); remove(o);
  Sound.play('smash'); Sound.play('crash'); Sound.play(R.B.type);
  /* planks and splinters thrown up and out, turning over as they fall */
  for (let i = 0; i < 18; i++) {
    const m = tprop('splinter' + i % 3, b => b.use('plankv').box(0, 0, 0, [.14, .5, .22][i % 3], .09, [.55, .12, .22][i % 3], ['#9a6a3c', '#7a4a2a', '#b08050'][i % 3]));
    m.position.set(x + rand(-.5, .5), rand(.3, 1.2), z + rand(-.4, .4)); scene.add(m);
    R.bits.push({ mesh: m, v: [rand(-4, 4), rand(2, 6.5), rand(-1, 6)], spin: [rand(-9, 9), rand(-9, 9)] });
  }
  for (let i = 0; i < 12; i++) effect(puff(), x + rand(-.8, .8), rand(.1, .6), z + rand(-.5, .5), rand(-2, 2), rand(.3, 1.6), rand(-1, 2), rand(.6, 1.1), 2.5);
}
function endRoar() {
  const R = G.roar; if (!R) return;
  for (const p of R.bits) scene.remove(p.mesh);
  if (!R.smashed) remove(R.prey);
  G.roar = null;
}
/* real time drives the shot; returns how fast the world runs meanwhile */
function updateRoar(dt, step) {
  const R = G.roar; if (!R) return 1;
  R.t += dt;
  const B = R.B, g = B.mesh.children[0];
  if (!R.smashed) R.at = R.prey.d; else R.at -= step;
  /* gathers speed into the thing and goes straight on through */
  const p = clamp((R.t - 1.15) / 2.1, 0, 1), gap = lerp(9, -3.5, p * p * .45 + p * .55);
  B.d = R.at + gap; B.ph += dt * 11; animalStep(g, B.ph); g.rotation.y = 0; g.position.y = Math.abs(Math.sin(B.ph)) * .14;
  B.mesh.position.set(R.x + curveX(B.d), 0, -B.d);
  if (!R.smashed && gap <= 1.7) smashPrey(R);
  if (B.d < 100 && Math.random() < dt * 22) effect(puff('#d6b384'), R.x + rand(-.5, .5), .1, -B.d - .6, rand(-.5, .5), rand(.2, .9), -1, .6, 2);
  for (const q of R.bits) {
    q.v[1] -= 14 * dt * .7; const m = q.mesh.position;
    m.set(m.x + q.v[0] * dt * .7, Math.max(.06, m.y + q.v[1] * dt * .7), m.z + q.v[2] * dt * .7 + step);
    if (m.y > .07) { q.mesh.rotation.x += q.spin[0] * dt * .6; q.mesh.rotation.z += q.spin[1] * dt * .6; } else q.v = [0, 0, 0];
  }
  autoDodge();
  if (R.t >= ROAR) { endRoar(); G.safe = Math.max(G.safe, 1.2); return 1; }
  return R.t < ROAR - ROAR_OUT ? .1 : lerp(.1, 1, (R.t - (ROAR - ROAR_OUT)) / ROAR_OUT);
}
/* a flight down the road from the runner's view to the animal, lifting a little on the way, and the same way back */
function roarCamera(base) {
  const R = G.roar; if (!R) return null;
  const w = roarW(), B = R.B, aside = ease((w - .35) / .65), lift = Math.sin(PI * w);
  const hit = R.smashed ? Math.max(0, 1 - (B.d - R.at + 3.5) / 5) : 0, shake = R.smashed ? Math.sin(R.t * 55) * .09 * Math.max(0, 1 - hit * 1.6) : 0;
  const z = lerp(base.pos[2], -(R.at - 6.5), w), lz = lerp(base.look[2], -(R.at + clamp(B.d - R.at, -2, 9) * .45), w);
  /* it keeps to the road, bends and all, and only draws to one side as it gets close */
  const pos = [lerp(base.pos[0], R.x + R.side * 4, aside) + curveX(-z) * w, lerp(base.pos[1], 2.8 + shake, w) + lift * 1.5, z];
  const look = [lerp(base.look[0], R.x - R.side * .1, w) + lerp(0, curveX(-lz), w), lerp(base.look[1], .95 - shake, w), lz];
  return { pos, look, fov: lerp(base.fov, 52, w) };
}
