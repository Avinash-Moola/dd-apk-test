'use strict';
/* Rendering: runner animation, camera, road, sky and HUD (GDD sections 2.4, 9.2, 9.4 and 11). */
/* sky top, horizon, light colour, sun strength, ambient strength, body x, body y, is night */
const PHASES = [
  ['Sunrise', '#5a8fd0', '#ffc49a', '#ffd0a0', .6, .62, -48, 14, 0],
  ['Morning', '#5cb2ee', '#cdeafb', '#fff4dd', .75, .72, -28, 38, 0],
  ['Afternoon', '#2f86dd', '#aedbf7', '#ffffff', .82, .76, 0, 56, 0],
  ['Evening', '#6f8fc8', '#ffd27a', '#ffbf70', .7, .66, 30, 30, 0],
  ['Sunset', '#7a4a86', '#ff7a45', '#ff9455', .55, .55, 46, 11, 0],
  ['Midnight', '#07102a', '#22335c', '#8fa8ff', .28, .42, 24, 34, 1]];
const tmpA = {}, tmpB = {};
let skyCache = '', fogCol, camPos = { x: 0, y: 4.8, z: 6.2 }, camLook = { x: 0, y: 1.2, z: -8 }, camFov = 78, sideBlend = 0;
const mixHex = (a, b, t) => { const x = hex(a), y = hex(b); return x.map((v, i) => lerp(v, y[i], t)); };
function updateSky() {
  let i = 2, j = 2, t = 0;
  if (dayNight && G.mode !== 'menu') {
    const nx = G.nextArch.score, blend = nx > 1500 ? clamp((G.score - (nx - 1500)) / 1500, 0, 1) : 0;
    const p = G.startPhase + (G.loops * 7 + G.streetIndex + blend) * 5 / 6;
    i = Math.floor(p) % 6; j = (i + 1) % 6; t = p % 1;
    G.phaseName = PHASES[(t < .5 ? i : j)][0];
  } else G.phaseName = '';
  const A = PHASES[i], B = PHASES[j], top = mixHex(A[1], B[1], t), hor = mixHex(A[2], B[2], t), light = mixHex(A[3], B[3], t);
  const dusk = duskSky(top, hor, light);
  const css = c => `rgb(${c.map(v => v * 255 | 0).join(',')})`, key = css(top) + css(hor);
  if (key !== skyCache) { skyCache = key; $('view').style.background = `linear-gradient(${css(top)} 0%, ${css(hor)} 46%, ${css(hor)} 100%)`; }
  scene.fog.color.setRGB(...hor);
  sun.color.setRGB(...light); sun.intensity = lerp(A[4], B[4], t); hemi.intensity = lerp(A[5], B[5], t);
  const night = lerp(A[8], B[8], t);
  lamp.intensity = night * 1.1; stars.visible = night > .4 && dayNight && G.mode !== 'menu';
  const cycle = dayNight && G.mode !== 'menu', body = night > .5 ? skyBodies.moon : skyBodies.sun;
  skyBodies.sun.visible = skyBodies.moon.visible = false; body.visible = cycle;
  const phone = Math.min(1, camera.aspect * 1.6);
  body.position.set(lerp(A[6], B[6], t) * phone, lerp(A[7], B[7], t), -230);
  duskSun(dusk);
}
/* lays a textured sheet between two distances along the road; `tile` is the length of one repeat */
function laySurface(m, from, to, half, y, tile, width, ease) {
  const { cols, rows } = m.userData, P = m.geometry.attributes.position.array, U = m.geometry.attributes.uv.array;
  const phase = ((G.dist || 0) % tile + tile) % tile;
  let o = 0, t = 0;
  for (let i = 0; i < rows; i++) {
    const d0 = from + (to - from) * Math.pow(i / rows, ease), d1 = from + (to - from) * Math.pow((i + 1) / rows, ease);
    const c0 = curveX(d0), c1 = curveX(d1), v0 = (phase + d0) / tile, v1 = (phase + d1) / tile;
    for (let j = 0; j < cols; j++) {
      const a = -half + 2 * half * j / cols, b = -half + 2 * half * (j + 1) / cols, ua = (a + width / 2) / width, ub = (b + width / 2) / width;
      for (const [x, d, u, v] of [[c0 + a, d0, ua, v0], [c0 + b, d0, ub, v0], [c1 + b, d1, ub, v1], [c0 + a, d0, ua, v0], [c1 + b, d1, ub, v1], [c1 + a, d1, ua, v1]]) { P[o++] = x; P[o++] = y; P[o++] = -d; U[t++] = u; U[t++] = v; }
    }
  }
  m.geometry.attributes.position.needsUpdate = m.geometry.attributes.uv.needsUpdate = true;
}
function updateRoad() {
  const C = G.cross, br = objs.find(o => o.kind === 'bridge' && !o.dead);
  /* road and sand are split at a crossing or a river so the gap is really open */
  const gap = C && C.variant !== 'train' ? [C.d, C.d + C.len] : br && br.d + RIVER > -30 ? [Math.max(-30, br.d - RIVER), br.d + RIVER] : null;
  laySurface(roadMesh, -14, 173, 6, .015, 24, 12, 1);
  if (gap) cutRoad(gap[0], gap[1]);
  layGround(ground[0], -30, gap ? gap[0] : 330, gap ? 1 : 1.5);
  ground[1].visible = !!gap;
  if (gap) layGround(ground[1], gap[1], gap[1] + 320, 1.5);
  shapeRoad();
  hideRoadInDesert();
  updateDunes();
  updateCreek();
  updateCanyon();
  updateForest();
  updateFolk();
}
/* the road stops at the edge of a drop or a river, and follows the hills */
function shapeRoad() {
  const P = roadMesh.geometry.attributes.position.array;
  for (let i = 0; i < P.length; i += 3) {
    const d = -P[i + 2], side = voidSide(d);
    if (side) { const c = curveX(d), x = (P[i] - c) * side, e = edgeAt(d); if (x > e - .12) P[i] = c + side * (e - .12); }
    P[i + 1] += hillY(d);
  }
  roadMesh.geometry.attributes.position.needsUpdate = true;
}
/* collapses or trims the road rows that lie over a gap */
function cutRoad(from, to) {
  const { cols, rows } = roadMesh.userData, P = roadMesh.geometry.attributes.position.array, U = roadMesh.geometry.attributes.uv.array;
  for (let k = 0; k < cols * rows * 6; k++) {
    const d = -P[k * 3 + 2];
    if (d > from && d < to) { const e = d - from < to - d ? from : to, shift = curveX(e) - curveX(d); P[k * 3] += shift; P[k * 3 + 2] = -e; U[k * 2 + 1] += (e - d) / 24; }
  }
  /* a row that spans the whole gap would bridge it, so flatten it */
  for (let k = 0; k < cols * rows * 6; k += 6) { let lo = 1e9, hi = -1e9; for (let i = 0; i < 6; i++) { const d = -P[(k + i) * 3 + 2]; lo = Math.min(lo, d); hi = Math.max(hi, d); } if (lo <= from + 1e-3 && hi >= to - 1e-3) for (let i = 1; i < 6; i++) for (let a = 0; a < 3; a++) P[(k + i) * 3 + a] = P[k * 3 + a]; }
}
function animatePlayer(dt) {
  const C = G.cross, focus = fpOn();
  horse.mesh.visible = G.ride === 'horse'; bike.visible = G.ride === 'bike'; pack.visible = G.flight > 0 && !focus;
  player.mesh.visible = !focus && !cineHides() && !(G.safe > 0 && G.safe < 3.1 && !(C && C.jumping) && G.mode === 'play' && !G.ride && (performance.now() / 90 | 0) % 2);
  const t = G.mode === 'paused' ? 0 : dt * G.timescale, k = Math.min(1, t * 18);
  let yaw = 0, mode = 'run', root = null, r;
  if (G.mode === 'dying' || G.mode === 'over') mode = 'down';
  if (C && C.falling) mode = C.variant === 'train' ? 'down' : 'fall';
  if (G.ride === 'horse') {
    const hm = G.y > .25 && !(C && !C.landed && !C.jumping) ? 'jump' : 'run';
    root = poseHorse(horse, hm, G.ph, G.vy); FP.seat = root;
    mode = G.slide > 0 ? 'duck' : 'saddle';
  } else if (G.ride === 'bike') {
    bike.userData.wheels.forEach(w => w.rotation.x += t * G.speed / .32);
    mode = G.slide > 0 ? 'bikeduck' : 'bike'; root = MOTO.seat;
  } else if (G.flight > 0) mode = 'fly';
  else if (mode === 'run') { if (G.y > .12) mode = 'jump'; else if (G.slide > 0) { mode = 'slide'; yaw = -.85; } }
  r = mode === 'bike' || mode === 'bikeduck' ? motoPose(player, mode === 'bikeduck') : mode === 'run' ? runPose(G.ph / TAU) : mode === 'slide' ? slidePose(player) : humanPose(mode, G.ph, G.time);
  player.blend = mode === 'run' ? Math.min(1, (player.blend || 0) + t * 5) : 0;
  const rr = player.smooth(r, mode === 'slide' ? Math.min(1, t * 22) : Math.max(k, player.blend ** 3));
  /* weapon arm: gun raised with recoil, whip swing, throwing arm */
  const out = { ...rr }, A = G.anim;
  if (G.weapon && G.ride === null && G.flight <= 0 && mode === 'run') { out.RightUpperArm = [G.weapon === 'gun' ? -1.25 : -.55, 0, -.18]; out.RightLowerArm = [G.weapon === 'gun' ? -.3 : -1.1, 0, 0]; }
  if (A && G.flight <= 0) {
    const p = A.t / .4;
    if (A.w === 'gun') { out.RightUpperArm = [-1.62 - .35 * Math.max(0, 1 - p * 3), 0, -.08]; out.RightLowerArm = [-.05, 0, 0]; out.RightHand = [0, 0, 0]; }
    else { out.RightUpperArm = [lerp(-3, -.6, Math.min(1, p * 1.6)), 0, lerp(-.6, .1, p)]; out.RightLowerArm = [lerp(-1.6, -.1, p), 0, 0]; }
  }
  if (driving() && root) root = buddySeat(out, root, G.slide > 0);
  if (root) player.apply(out, [root[0], root[1], root[2]]);
  else if (mode === 'run') { const h = runHeight(player, G.ph / TAU); player.solve(out, [0, 0, 0]); const floor = -player.lowest(); player.apply(out, [0, Math.max(floor, lerp(floor, h, player.blend)), 0]); }
  else if (mode === 'fly') player.apply(out, [0, .9, 0]);
  else player.ground(out);
  for (const w in heldWeapon) heldWeapon[w].visible = (A ? A.w === w : G.weapon === w) && G.flight <= 0;
  flames.forEach(f => { f.scale.y = .8 + Math.random() * .6; });
  player.yaw = (player.yaw || 0) + (yaw - (player.yaw || 0)) * Math.min(1, t * 14);
  const lean = -(G.lane * LANE - G.x) * .1;
  horse.mesh.position.set(0, 0, 0); mount.position.set(G.x, G.y, C && C.falling ? -(C.fz || 0) : 0);
  /* barrel roll: turn about the flying body's own middle, not the point on the ground below it */
  G.roll += (G.rollTo - G.roll) * Math.min(1, t * 7.5);
  mount.rotation.set(0, PI, 0); mount.rotation.z = G.roll - lean;
  if (G.roll) { const h = .95; mount.position.x -= h * Math.sin(G.roll); mount.position.y += h * (1 - Math.cos(G.roll)); } player.mesh.rotation.y = player.yaw;
  if (C && C.jumping && G.ride) mount.rotation.x = -.25 * Math.cos(PI * clamp((C.from - C.d) / C.jump, 0, 1));
  shadow.visible = G.flight <= 0 ? true : true; shadow.visible = !(C && (C.jumping || C.falling)) && !focus;
  /* ride up the rise nose first */
  const climb = riseAt(.5, G.x) - riseAt(-.5, G.x);
  if (G.ride && climb > 0) mount.rotation.x = -Math.atan(climb);
  shadow.position.set(G.x, .045 + riseAt(0, G.x), 0); const s = clamp(1 - G.y * .15, .4, 1); shadow.scale.set(.5 * s, 1, (G.ride ? 1.3 : .5) * s);
}
function updateCamera(dt) {
  const portrait = camera.aspect < 1, C = G.cross;
  const px = G.x * .55, riding = !!G.ride;
  let pos = [px, riding ? 4 : 3.1, riding ? 6 : 4.7], look = [px + curveX(30) * .12, 1.15, -4], k = Math.min(1, dt * 10);
  let fov = 2 * Math.atan(Math.tan(.5) / Math.min(1, camera.aspect / .75)) * 180 / PI;
  if (C && (C.jumping || C.falling || C.trail)) {
    const zc = -(C.d + C.len / 2); C.cam = C.cam === undefined ? zc : C.cam;
    const center = C.falling ? 1.5 - C.len / 2 : -Math.max(6, Math.min(30, C.d + C.len / 2));
    pos = [C.side * 21, 8, center + 14]; look = [0, C.falling ? Math.min(0, G.y * .6) : 1.5, center]; fov = 95; k = Math.min(1, dt * 3.5);
    /* a fall is watched from out over the gap, so the near rim never hides it */
    if (C.falling) { pos = [C.side * 15, 7, center + 2.5]; look = [0, Math.min(0, G.y * .8), center]; }
  } else if (C && C.landed && C.d > -60) k = Math.min(1, dt * 3);
  if (G.flight > 0 && !(C && C.jumping)) { pos = [px, 5.6, 6]; look[1] = 2.6; }
  let roll = 0;
  if (fpOn() || (G.roar && G.focusOn)) { const e = fpCamera(); pos = e.pos; look = e.look; roll = e.roll; k = Math.min(1, dt * 16); fov += Math.min(5, Math.max(0, G.speed - 12) * .25); }
  if (G.mode === 'menu') { pos = [0, 1.9, -7.4]; look = [0, .12, 0]; fov = portrait ? 44 : 36; k = 1; }
  const up = roarCamera({ pos, look, fov });
  if (up) { pos = up.pos; look = up.look; fov = up.fov; k = 1; roll = 0;
    /* nothing else in the way of the animal */
    if (roarW() > .3) for (const o of objs) if (o !== G.roar.prey && o.kind !== 'pickup' && Math.abs(o.lane * LANE - G.roar.x - G.roar.side * 1.5) < 2 && Math.abs(o.d - G.roar.at) < 9) o.mesh.visible = false;
    /* nor pass through the camera on its way there */
    for (const o of objs) if (o.kind === 'obstacle' && o !== G.roar.prey && Math.abs(-o.d - pos[2]) < 3 && pos[1] < 3.6) o.mesh.visible = false; }
  const shot = cineCamera();
  if (shot) { pos = shot.pos; look = shot.look; fov = shot.fov; roll = 0; k = shot.k;
    /* nothing may stand between the camera and the fall */
    if (shot.clear !== null) { for (const o of objs) if (o.kind !== 'pickup' && Math.abs(o.d - shot.clear) < 6) o.mesh.visible = false;
      for (const s of scenery) if (Math.abs(s.d - shot.clear + 2) < 12 && s.x * G.cine.side > 0 && Math.abs(s.x) < 20) s.mesh.visible = false; } }
  for (const [i, a] of ['x', 'y', 'z'].entries()) { camPos[a] += (pos[i] - camPos[a]) * (a === 'x' || sideBlend || shot || up || fpOn() || G.mode === 'menu' || (C && (C.jumping || C.falling || C.trail)) ? k : Math.min(1, dt * 3)); camLook[a] += (look[i] - camLook[a]) * k; }
  if (fpOn() && Math.abs(pos[0] - camPos.x) < .9) camPos.x = pos[0];   /* no sideways lag, so the handlebar stays in the hands */
  camFov += (fov - camFov) * k;
  camera.position.set(camPos.x, camPos.y, camPos.z); camera.lookAt(camLook.x, camLook.y, camLook.z); if (roll && camera.rotateZ) camera.rotateZ(roll);
  if (Math.abs(camera.fov - camFov) > .05) { camera.fov = camFov; camera.updateProjectionMatrix(); }
  fpUpdate(dt);
}
const hud = {};
function set(id, v) { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } }
function updateHUD() {
  set('score', Math.floor(G.score).toLocaleString()); set('coins', '● ' + G.coins); set('diamonds', '◆ ' + G.diamonds);
  set('street', G.street + (G.phaseName ? ' · ' + G.phaseName : ''));
  const bar = (id, on, frac, label) => { $(id).hidden = !on; if (!on) return; $(id).firstElementChild.style.width = clamp(frac, 0, 1) * 100 + '%'; const s = $(id).lastElementChild; if (s.textContent !== label) s.textContent = label; };
  bar('focusbar', G.focus > 0 || G.focusOn, G.focus / 100, G.focusOn ? 'FOCUS!' : G.focus >= 100 ? 'DOUBLE TAP!' : 'FOCUS');
  bar('ridebar', G.flight > 0 || !!G.ride, G.flight > 0 ? G.flight / 9 : G.rideT / 12, G.flight > 0 ? 'ROCKET' : G.ride === 'bike' ? 'MOTORCYCLE' : 'HORSE');
  if (driving()) bar('ridebar', true, G.rideT / BUDDY_TIME, 'BUDDY');
  buddyHUD();
  const alive = gangAlive().length, C = G.cross, chief = gangAlive().find(b => b.leader);
  let banner = '';
  if (C && !C.landed && !C.jumping && !C.falling) banner = `${CROSSNAME[C.variant]} ahead! Grab a motorcycle or horse and take the raised lane`;
  else if (chief) banner = `The leader is left: ${chief.hp} more ${chief.hp > 1 ? 'hits' : 'hit'}`;
  else if (alive) banner = `${G.gang === 'apache' ? 'Apache riders' : 'Bandits'}! Shoot them: ${alive} left`;
  set('banner', banner); $('banner').hidden = !banner;
  const B = G.boss, showB = B && !B.dying && B.state !== 'run' && B.d > -10 && B.d < 140;   /* only while it faces the runner */
  $('boss').hidden = !showB && !chief; if (showB || chief) { set('bossname', showB ? BEASTS[B.type][0] : G.gang === 'apache' ? 'Apache leader' : 'Gang leader'); $('bossfill').style.width = (showB ? B.hp / B.max : chief.hp / 3) * 100 + '%'; }
  cineHUD();
  const dog = $('dogbtn'), D = G.dog && !G.dog.leaving ? G.dog : null, ready = !G.dog && !(G.dogCool > 0);
  dog.style.setProperty('--p', Math.round((D ? D.left / DOG_TIME : ready ? 1 : 1 - G.dogCool / DOG_REST) * 100) + '%');
  dog.className = D ? 'on' : ready ? 'ready' : 'rest';
  $('weapon').hidden = !G.weapon; if (G.weapon) { const w = $('weapon'); if (w.dataset.w !== G.weapon) w.dataset.w = G.weapon; set('ammo', String(G.ammo)); const label = `Use ${G.weapon}, ${G.ammo} left`; if (w.title !== label) { w.title = label; w.setAttribute('aria-label', label); } }
}

/* ---------- screens and controls ---------- */
function showScreen(id) {
  for (const s of ['menu', 'pause', 'over']) $(s).hidden = s !== id;
  $('hud').hidden = id === 'menu';
  if (id) { const b = $(id).querySelector('.primary:not([hidden])'); b && b.focus({ preventScroll: true }); } else if (document.activeElement) document.activeElement.blur();
}
function play() { Sound.start(); reset(); G.test = false; const [s, l, e] = $('level').value.split(',').map(Number); startAt(s, l, !!e); G.mode = 'play'; previews.forEach(p => scene.remove(p.mesh)); mount.visible = true; showScreen(null); }
function toMenu() {
  reset(); G.mode = 'menu'; mount.visible = false; showScreen('menu');
  previews.forEach(p => scene.remove(p.mesh));
  previews = CHARS.map((n, i) => { const a = new Actor(modelOf(n)); a.name = n; a.mesh.position.set([1.05, .36, -.36, -1.05][i], 0, 0); a.mesh.rotation.y = PI + [.24, .08, -.08, -.24][i]; scene.add(a.mesh); return a; });
}
function pauseGame() { if (G.mode === 'play') { G.mode = 'paused'; Sound.pause(true); showScreen('pause'); } else if (G.mode === 'paused') { G.mode = 'play'; Sound.pause(false); showScreen(null); } }
/* give up this run from the pause screen and go back to the main menu; a best score still counts */
function quitRun() {
  if (G.mode !== 'paused') return;
  const score = Math.floor(G.score); if (!G.test && score > best) { best = score; store.set('best', best); }
  Sound.pause(false); toMenu();
}
function toggles() {
  for (const el of document.querySelectorAll('[data-toggle]')) {
    const k = el.dataset.toggle, on = k === 'music' ? Sound.music : k === 'sfx' ? Sound.sfx : dayNight;
    el.textContent = `${k === 'music' ? 'Music' : k === 'sfx' ? 'Sound' : 'Day & night'}: ${on ? 'on' : 'off'}`; el.setAttribute('aria-pressed', on);
  }
}
function bind() {
  for (const k of CHARS) $('p-' + k).onclick = () => setCharacter(k);
  $('start').onclick = $('again').onclick = play; $('cont').onclick = doContinue; $('tomenu').onclick = toMenu; $('resume').onclick = $('pausebtn').onclick = pauseGame; $('quit').onclick = quitRun;
  $('weapon').onclick = fire;
  for (const [loop, name] of [[0, 'First loop'], [1, 'Second loop (faster)']]) {
    const group = document.createElement('optgroup'); group.label = name;
    STREETS.forEach((s, i) => { group.append(new Option(i || loop ? s[0] : s[0] + ' (normal start)', `${i},${loop},0`)); if (s[2]) group.append(new Option(`${s[0]}, end jump`, `${i},${loop},1`)); });
    $('level').append(group);
  }
  $('dogbtn').onpointerdown = e => { e.preventDefault(); callDog(); $('dogbtn').blur(); };
  $('buddybtn').onpointerdown = e => { e.preventDefault(); callBuddy(); $('buddybtn').blur(); };
  $('cheat').onclick = () => { G.cheat = !G.cheat; $('cheat').setAttribute('aria-pressed', G.cheat); $('cheat').blur(); };
  $('focusdev').onclick = () => { if (G.mode !== 'play') return; G.focus = 100; setFocus(!G.focusOn); $('focusdev').blur(); };
  for (const el of document.querySelectorAll('[data-toggle]')) el.onclick = () => {
    const k = el.dataset.toggle; Sound.start();
    if (k === 'music') { Sound.music = !Sound.music; store.set('music', Sound.music); } else if (k === 'sfx') { Sound.sfx = !Sound.sfx; store.set('sfx', Sound.sfx); } else { dayNight = !dayNight; store.set('daynight', dayNight); }
    Sound.gains(); toggles();
  };
  const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') return pauseGame();
    if (G.mode !== 'play') return;
    if (e.code === 'KeyE') return callDog();
    if (e.code === 'KeyQ') return callBuddy();
    if (e.code === 'KeyF' || e.code === 'KeyX') return e.repeat || fire();
    if (KEY[e.code]) { e.preventDefault(); if (!e.repeat) input(KEY[e.code]); }
  });
  let st = null; const c = $('c');
  c.addEventListener('pointerdown', e => { st = { x: e.clientX, y: e.clientY, used: false }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!st || st.used) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return; st.used = true; input(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down')); });
  c.addEventListener('pointerup', () => { if (st && !st.used) tap(); st = null; });
  c.addEventListener('pointercancel', () => st = null);
  const away = () => { if (G.mode === 'play') pauseGame(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });
  addEventListener('blur', away);
}
function resize() {
  const w = $('view').clientWidth, h = $('view').clientHeight;
  if (w && h && (w !== resize.w || h !== resize.h)) { resize.w = w; resize.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
function frame(dt) {
  resize();
  const before = G.dist;
  update(dt); Sound.tick(G.mode === 'play');
  const on = G.mode === 'play' && Sound.sfx, low = G.y < .05;
  if (Sound.ac) { Sound.hold('wind', on); /* your own motorcycle, or else the bandits' */
    const mine = G.ride === 'bike', theirs = !mine && bandits.some(b => b.bike && !b.dying);
    Sound.hold('engine', on && (mine || theirs), theirs ? 1 : (.85 + G.speed / 260) * (low ? 1 : 1.12), theirs ? .55 : 1); Sound.hold('rocket', on && G.flight > 0);
    /* the running noise of a train swells as it gets nearer */
    const R = G.rail, C = G.cross;
    let near = R && R.train !== null && R.cars.some(m => m.visible) ? clamp(1.1 - Math.abs(R.train + 8) / 110, 0, 1) : 0;
    if (C && C.trains) near = Math.max(near, clamp(1.1 - Math.abs(C.d + 14) / 100, 0, 1));
    for (const o of objs) if (o.kind === 'overpass' && o.mesh.userData.over.train) near = Math.max(near, clamp(1.1 - Math.abs(o.d) / 100, 0, 1));
    Sound.hold('train', on && near > .03, .9 + G.speed / 200, near);
  }
  const step = G.dist - before;
  updateSky(); updateRoad();
  if (G.mode !== 'paused') updateScenery(step, performance.now() / 1000);
  if (G.mode === 'menu') {
    shadow.visible = false;
    for (const a of previews) { const sel = a.name === who; a.ground(a.smooth(humanPose('idle', 0, performance.now() / 1000 + (sel ? 0 : 2)), .2)); a.mesh.position.z = sel ? -.45 : 0; const s = sel ? 1.02 : .86; a.mesh.scale.set(s, s, s); }
    for (const s of scenery) if (!s.fixed && Math.abs(s.x) < 8 && s.d < 14) s.mesh.visible = false;
  } else animatePlayer(dt);
  updateCamera(dt); updateHUD();
  hillRender();
}
/* a steady pace matters more than the last bit of sharpness: when frames come slowly, fewer pixels are drawn */
function keepPace() {
  const top = Math.min(devicePixelRatio || 1, 2), floor = Math.min(top, 1);
  let ratio = top, slow = 0, fast = 0, ceiling = top;
  const set = r => { ratio = r; renderer.setPixelRatio(r); resize.w = 0; resize(); };
  return fps => {
    if (G.mode !== 'play' || G.cine || G.roar || document.hidden) { slow = fast = 0; return; }
    slow = fps < 50 ? slow + 1 : 0; fast = fps > 57 ? fast + 1 : 0;
    if (slow >= 2 && ratio > floor) { ceiling = Math.max(floor, ratio - .25); set(ceiling); slow = 0; }
    else if (fast >= 40 && ratio < ceiling) { set(Math.min(ceiling, ratio + .25)); fast = 0; }
  };
}
async function boot() {
  try {
    if (!window.THREE) throw new Error('The 3D library did not load. Check your connection and reload.');
    RAW = await (await fetch('models.json')).json();
    PROPS = await (await fetch('props.json')).json();
    for (const n of ['road', 'sand', 'atlas', 'water']) DIRT[n] = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('The road could not be loaded.')); i.src = n + '.jpg'; });
    await Promise.race([document.fonts.load('40px "Lilita One"').catch(() => {}), new Promise(ok => setTimeout(ok, 2500))]);   /* signs are painted with it */
    initScene(); setCharacter(who); toMenu(); bind(); toggles();
    await warmUp(p => { $('loading').textContent = `Saddling up… ${Math.min(99, p * 100 | 0)}%`; });
    $('loading').hidden = true;
    let last = performance.now();
    let frames = 0, since = last;
    const sharp = keepPace();
    const loop = now => { frames++; if (now - since >= 500) { const fps = frames * 1000 / (now - since); $('fps').textContent = Math.round(fps) + ' FPS'; sharp(fps); frames = 0; since = now; }
      const dt = Math.min(.033, Math.max(0, (now - last) / 1000)); last = now; frame(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  } catch (e) { $('loading').textContent = e.message || 'The game could not start.'; console.error(e); }
}
boot();
