'use strict';
/* Dune Dash: game rules (GDD sections 2 to 8, 11 and 12). The runner stays at the origin and the world scrolls towards the camera. */
const STREETS = [['Railroad Avenue', 0, 'valley'], ['Canyon Road', 10000, 'river'], ['Creek Street', 21000, 'pond'], ['Cottonwood Road', 32000, 'train'], ['Boot Hill Road', 43000, 'plain'], ['Apache Territory', 54000, 'apache'], ['Dead Man’s Alley', 65000, null]];
/* the GDD gives Apache Territory the skeleton valley as its exit crossing */
const LOOP = 76000;
const CROSSNAME = { valley: 'Railroad gorge', river: 'Canyon river', pond: 'Creek', train: 'Train crossing', plain: 'Boot Hill ravine', apache: 'Dead Man’s valley' };
const AMMO = { gun: 6, whip: 5, grenade: 2, molotov: 3 };
const BEASTS = { lion: ['Mountain lion', 5], bear: ['Grizzly bear', 6], wolf: ['Wolf', 4], buffalo: ['Wild water buffalo', 6] };
const CRITTERS = { snake: { h: .3, sound: 'snake' }, rabbit: { h: .3, sound: 'rabbit' }, prairie: { h: .3, sound: 'prairie' }, dog: { h: .3, sound: 'dog' }, longhorn: { h: .8, sound: 'longhorn' }, sheep: { h: .6, sound: 'sheep' }, donkey: { h: .95, sound: 'neigh' }, elk: { h: 1.05 }, cow: { h: .95, sound: 'longhorn' }, pig: { h: .6 } };
const TOWN_CRITTERS = ['snake', 'rabbit', 'prairie', 'dog', 'longhorn', 'sheep'];

let renderer, scene, camera, hemi, sun, lamp, roadMesh, ground = [], skyBodies = {}, stars;
const CHARS = ['cowgirl', 'cowboy', 'apacheWoman', 'apacheMan'];
const modelOf = n => n.startsWith('apache') ? n + ':bare' : n;   /* the villagers keep their spears, the runner does not */
let who = store.get('who', 'cowboy'), best = store.get('best', 0), dayNight = store.get('daynight', true);
const G = { mode: 'menu' };
let player, mount, horse, bike, shadow, pack, flames = [], heldWeapon = {}, previews = [];
let objs = [], scenery = [], parts = [], shots = [], bandits = [];
const keys = {};

/* ---------- scene setup ---------- */
function initScene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xbfe0f2, 50, 140);
  camera = new THREE.PerspectiveCamera(78, 1, .1, 600);
  hemi = new THREE.HemisphereLight(0xffffff, 0x8a6a4a, .75); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff2dd, .7); sun.position.set(-4, 9, 5); scene.add(sun);
  lamp = new THREE.PointLight(0xffc27a, 0, 14); lamp.position.set(0, 3, 1); scene.add(lamp);
  /* dirt road and the sand beside it: textured sheets re-laid every frame to follow the curves and open the crossing gaps */
  const aniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  const surface = (img, cols, rows) => {
    const tex = new THREE.CanvasTexture(img); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
    const n = cols * rows * 6, geo = new THREE.BufferGeometry(), nrm = new Float32Array(n * 3); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex })); m.frustumCulled = false; m.userData = { cols, rows }; scene.add(m); return m;
  };
  roadMesh = surface(DIRT.road, 4, 110);
  ground = [surface(DIRT.sand, GROUND_X.length - 1, 52), surface(DIRT.sand, GROUND_X.length - 1, 52)];
  skyBodies.sun = prop('sunm', b => b.ball(0, 0, 0, 9, 9, 9, '#ffe9a0', 14, 10, true), 'sky');
  skyBodies.moon = prop('moonm', b => { b.ball(0, 0, 0, 7, 7, 7, '#eef0ff', 14, 10, true); for (const [x, y, r] of [[-2, 2, 1.6], [2.4, -1, 1.2], [-.5, -3, 1], [1.5, 3, .8]]) b.ball(x, y, 6.2, r, r, 1, '#c3c8e0', 8, 5); }, 'sky');
  stars = prop('stars', b => { for (let i = 0; i < 160; i++) { const x = (i * 73 % 401) - 200, y = 12 + (i * 37 % 97), s = .35 + (i % 3) * .2; b.tri([x - s, y, -260], [x + s, y, -260], [x, y + s * 1.7, -260], '#ffffff'); } }, 'sky');
  scene.add(skyBodies.sun, skyBodies.moon, stars);
  shadow = shadowMesh(); scene.add(shadow);
}

/* ---------- the runner ---------- */
function setCharacter(name) {
  if (!CHARS.includes(name)) name = 'cowboy';
  who = name; store.set('who', name);
  for (const k of CHARS) $('p-' + k).setAttribute('aria-pressed', k === name);
  if (player) scene.remove(mount);
  player = new Actor(modelOf(name)); horse = horse || new Actor('horse'); bike = bike || bikeMesh(); pack = pack || rocketPack();
  mount = new THREE.Group(); mount.add(player.mesh, horse.mesh, bike); horse.mesh.visible = bike.visible = false; scene.add(mount);
  for (const k in AMMO) { const m = pickupMesh(k); m.visible = false; m.position.set(0, -.07, .02); if (k === 'gun') m.scale.set(1.15, 1.15, 1.15); player.by.RightHand.add(m); heldWeapon[k] = m; }
  player.by.Spine.add(pack); pack.position.set(0, .22, -.2); pack.visible = false;
  flames = [-.13, .13].map(x => { const f = flame(); f.position.set(x, -.38, 0); pack.add(f); return f; });
  fpBuild(name);
}
/* ---------- world objects ---------- */
const curveX = d => G.bend * Math.pow(clamp(d, 0, 140) / 60, 2) * 14;
function add(kind, type, lane, d, mesh, extra = {}) { const o = { kind, type, lane, d, y: 0, mesh, ...extra }; o.prev = d; scene.add(mesh); objs.push(o); return o; }
function remove(o) { o.dead = true; scene.remove(o.mesh); if (o.type === 'bridge' && o.mesh.traverse) o.mesh.traverse(m => { if (m.geometry && m.geometry.own) m.geometry.dispose(); }); }
function clearAll() { for (const a of [objs, scenery, parts, shots, bandits]) { for (const o of a) scene.remove(o.mesh); a.length = 0; } }
/* how far the ground is raised at this distance ahead of the runner */
const riseAt = (d, x) => G.cross && !G.cross.landed && !G.cross.jumping && !G.cross.falling && Math.abs(x / LANE - G.cross.lane) <= .7 ? riseHeight(G.cross.d - d) : 0;
const inGap = (d, m = 12) => G.cross && d > G.cross.d - m && d < G.cross.d + G.cross.len + m;
function freeLane(d) { const used = new Set(objs.filter(o => (o.kind === 'obstacle' || o.kind === 'board') && Math.abs(o.d - d) < 6).map(o => o.lane)); for (const o of objs) if (o.lanes && Math.abs(o.d - d) < 6) o.lanes.forEach(l => used.add(l)); const f = [-1, 0, 1].filter(l => !used.has(l)); return f.length ? pick(f) : 0; }
function addPickup(type, lane, d, y = .8) {
  let m;
  if (type === 'bike') m = group(bikeMesh());
  else if (type === 'horse') { const h = new Actor('horselite'); poseHorse(h, 'idle', 1); h.mesh.rotation.y = PI; m = group(h.mesh); }
  else m = group(pickupMesh(type));
  if (type === 'milk' || type === 'coffee') m.children[0].scale.set(1.15, 1.15, 1.15);
  if (AMMO[type]) { const w = m.children[0], k = type === 'whip' ? 1.7 : 2.2; w.scale.set(k, k, k); if (type === 'gun') { w.rotation.order = 'YXZ'; w.rotation.x = -PI / 2; } const hl = halo(); hl.position.y = -.45; hl.scale.set(.7, .7, .7); m.add(hl); }
  return add('pickup', type, lane, d, m, { y: type === 'bike' || type === 'horse' ? 0 : y });
}
function coinRow(lane, d, n = 6, y = .8) { for (let i = 0; i < n; i++) if (!inGap(d + i * 1.8, 0)) addPickup('coin', lane, d + i * 1.8, y); }

const exhaustMesh = () => prop('exhaust', b => b.ball(0, 0, 0, .06, .06, .06, '#8d8a86', 5, 4), 'smoke');
/* what a ride leaves on the ground: a tyre line, or a pair of hoof prints */
const markMesh = ride => prop('mark' + ride, b => { if (ride === 'bike') b.box(0, 0, 0, .14, .01, 1.1, '#7a4a2a'); else { b.box(-.18, 0, 0, .16, .01, .2, '#7a4a2a'); b.box(.18, 0, .35, .16, .01, .2, '#7a4a2a'); } }, 'smoke');

/* ---------- spawning ---------- */
const bridgeNear = (d, m) => objs.some(o => o.kind === 'bridge' && Math.abs(o.d - d) < 17 + m);
const bigNear = (d, m) => objs.some(o => (o.kind === 'bridge' || o.kind === 'arch' || o.kind === 'board') && Math.abs(o.d - d) < (o.kind === 'bridge' ? 17 : 1) + m) || inGap(d, m);
function spawnRow(d) {
  const onBridge = bridgeNear(d, 3);
  if (G.boss && G.boss.state === 'charge') return;
  if (bandits.filter(b => !b.dying).length >= 3) return;
  if (!onBridge && !G.cross && deadNear(d)) return deadRow(d);
  const types = onBoot() ? BOOT_TYPES : ['fence', 'fence', 'beam', 'beam', 'wagon', 'wagon', 'hoodcart', 'hoodcart', 'barrel', 'barrel', 'rock', 'tree', 'keg', 'firewood', 'tnt'].concat(onBridge ? [] : ['cactus', 'cactus', 'cactus', 'gap', 'gap']);
  if (onBoot() && !G.cross && Math.random() < .12) { swoop(d, lanes0(), 'vulture'); return; }
  /* beside the creek the road is littered with fishing gear, mostly things to jump */
  const creek = !onBridge && !G.cross && !onBoot() && (G.streetIndex === 2 || creekSide(d));
  const lanes = [-1, 0, 1].sort(() => Math.random() - .5), n = Math.random() < (G.score < 1500 ? .25 : .5) || (creek && Math.random() < .35) ? 2 : 1;
  /* the village road has its own things in the way, and no town signs */
  const tribe = !G.cross && tribeNear(d);
  if (onCanyonRoad() && !G.cross && Math.random() < .09) { swoop(d, lanes.slice(0, 1)); if (Math.random() < .5) coinRow(lanes[2], d - 3.6, 5); return; }
  if (!onBridge && !G.cross && G.score > 1200 && Math.random() < .13) { fullRow(d, creek); return; }
  if (!onBridge && !G.cross && !tribe && Math.random() < .15) { boardRow(d); return; }
  if (!onBridge && G.dist > G.nextCritter) { G.nextCritter = G.dist + rand(280, 600); critter(d); return; }
  if (!onBridge && !G.cross && Math.random() < .24 && poleAt(G.dist + d) && voidSide(d, 6) !== poleAt(G.dist + d)) { polefall(d, poleAt(G.dist + d)); return; }
  if (tribe && !onBridge && Math.random() < .2) { polefall(d, poleAt(G.dist + d) || pick([-1, 1])); return; }
  if (creek && Math.random() < .12) { const l = pick([-1, 0]); add('obstacle', 'rowboat', l, d, boatAcross(), { h: OBST.rowboat.h, lanes: [l, l + 1] }); if (Math.random() < .5) coinRow(l ? 1 : -1, d - 3.6, 5); return; }
  const gear = ['netbarrel', 'netbarrel', 'wetrock', 'wetrock', 'rods', 'rods', 'fishcart', 'fishcart', 'driftwood'];
  for (let i = 0; i < n; i++) { const t = pick(tribe ? APACHE_TYPES : creek && Math.random() < .72 ? gear : types); add('obstacle', t, lanes[i], d, snowed(obstacleMesh(t)), { y: tribe && t === 'gap' ? .035 : 0, h: OBST[t].h, duck: OBST[t].duck, long: OBST[t].long }); }
  if (Math.random() < .55) coinRow(lanes[n], d - 3.6, 5);
}
/* all three lanes at once: every lane can still be passed, by jumping it or sliding under it */
function fullRow(d, creek) {
  const tribe = tribeNear(d), dead = deadNear(d), jumps = dead ? DEAD_JUMPS : tribe ? APACHE_JUMPS : onBoot() ? BOOT_JUMPS : creek ? ['netbarrel', 'fishcart', 'rods', 'wetrock', 'driftwood'] : ['fence', 'barrel', 'keg', 'firewood', 'tnt'];
  const plan = pick([['j', 'j', 'j'], ['s', 's', 's'], ['s', 's', 'j'], ['j', 'j', 's']]).slice().sort(() => Math.random() - .5);
  plan.forEach((kind, i) => {
    const lane = i - 1, t = kind === 'j' ? pick(jumps) : dead ? 'wreck' : tribe ? 'rack' : 'beam';
    add('obstacle', t, lane, d, snowed(obstacleMesh(t, lane)), { h: OBST[t].h, duck: OBST[t].duck });
  });
}
/* boards on posts at the edge of the road, reaching over the outer lanes: low ones to jump, high ones to slide under */
function boardRow(d) {
  const sides = Math.random() < .3 ? [-1, 1] : [pick([-1, 1])];
  for (const lane of sides) { const t = pick(['signlow', 'signhigh']); add('obstacle', t, lane, d, obstacleMesh(t, lane), { h: OBST[t].h, duck: OBST[t].duck }); }
  if (Math.random() < .6) coinRow(sides.length === 2 ? 0 : pick([0, -sides[0]]), d - 3.6, 5);
}
/* a snapped telegraph pole: broken low down it shuts two lanes (jump), half way up one (slide).
   Most are already lying there; now and then one is still standing and comes down as the runner arrives. */
function polefall(d, side = pick([-1, 1]), low = Math.random() < .5, live = Math.random() < .2) {
  const lanes = low ? [side, 0] : [side];
  const m = (tribeNear(d) ? breakTree : breakPole)(side, low);
  if (!live) { m.userData.pole.t = 1; posePole(m, 1); }
  add('obstacle', 'fallpole', side, d, m, { h: low ? .5 : 0, duck: !low, long: .4, lanes, side });
  if (Math.random() < .55) coinRow(low ? -side : pick([0, -side]), d - 3.6, 5);
}
function updatePole(o, t) {
  const u = o.mesh.userData.pole; if (u.t >= 1 || o.d > clamp(G.speed * 1.9, 30, 48)) return;
  if (!u.t) Sound.play('smash');
  u.t = Math.min(1, u.t + t / .75); posePole(o.mesh, u.t);
  if (u.t === 1) { Sound.play('thud'); if (u.low) for (let i = 0; i < 12; i++) effect(puff(), curveX(o.d) + u.side * (POLE_X - Math.random() * u.len), .15, -o.d, rand(-1, 1), rand(.5, 1.6), rand(-.5, .5), .8, 2); }
}
/* eagles and vultures skimming the road at head height: only a slide gets under them */
const lanes0 = () => [pick([-1, 0, 1])];
function swoop(d, lanes, k = 'eagle') {
  for (const lane of lanes) { const m = bird(k); m.scale.set(1.8, 1.8, 1.8); add('obstacle', 'flyer', lane, d, m, { y: 1.3, bird: true, swoop: true, sound: k, speed: 3 }); }
}
/* the boat covers its own lane and the next one */
function boatAcross() { const g = new THREE.Group(), m = creekMesh('rowboat'); m.position.x = LANE / 2; g.add(m); return g; }
function critter(d) {
  const tribe = tribeNear(d);
  if (Math.random() < .3) { const k = pick(['hawk', 'eagle']), lane = pick([-1, 0, 1]), m = bird(k); add('obstacle', 'flyer', lane, d, m, { y: 1.45, bird: true, sound: k, speed: 4 }); return; }
  const k = pick(tribe ? FOREST_CRITTERS : TOWN_CRITTERS), dir = voidSide(d, 5) || pick([-1, 1]); let m;
  m = group(ANIMAL[k]());
  m.children[0].rotation.y = dir * PI / 2;
  const small = CRITTERS[k].h <= .3, target = pick([-1, 0, 1]);
  add('obstacle', k, -dir * 3, d, m, { h: CRITTERS[k].h, crossing: { dir, target, small } });
}
function updateSpawns(dt, step) {
  canyonPlan();
  const sp = Math.max(13, .9 * G.speed);
  if ((G.next -= step) <= 0) { G.next = sp; const d = 75; if (!bigNear(d, 8) && !G.cross) spawnRow(d); else if (G.cross && !inGap(d, 6)) coinRow(pick([-1, 0, 1]), d, 6); else if (bridgeNear(d, 0)) spawnRow(d); }
  if ((G.tFocus -= step) <= 0) { G.tFocus = rand(30, 60); if (!inGap(82)) addPickup(pick(['coffee', 'milk', 'egg']), freeLane(82), 82); }
  if ((G.tDiamond -= step) <= 0) { G.tDiamond = rand(330, 620); if (!inGap(90)) addPickup('diamond', freeLane(90), 90); }
  if ((G.tWeapon -= step) <= 0) { G.tWeapon = rand(150, 300); if (!inGap(86)) addPickup(pick(Object.keys(AMMO)), freeLane(86), 86); }
  if ((G.tRide -= step) <= 0) { G.tRide = rand(260, 480); if (!G.cross && G.flight <= 0) addPickup(pick(['bike', 'horse']), freeLane(88), 88); }
  if (G.tRocket !== null && (G.tRocket -= step) <= 0) { G.tRocket = null; if (!G.cross) addPickup('rocket', freeLane(80), 80, .9); }
  overpassPlan();
  /* bridges every 15 to 40 seconds */
  if ((G.tBridge -= dt) <= 0) { G.tBridge = creekOpen() ? rand(13, 22) : rand(15, 40); const d = 165; if (!G.cross && G.streetIndex !== 1 && !onBoot() && !deadNear(d) && !objs.some(o => o.kind === 'bridge') && !overRail(d, 45) && !(G.rail && G.rail.from + RAILLEN > 0) && !objs.some(o => (o.kind === 'arch' || o.kind === 'board' || o.kind === 'critter') && Math.abs(o.d - d) < 40) && !crossSoon(500)) { const s = !tribeNear(d) && Math.random() < .5 ? 1 : 0; const bm = bridge(s, roadMesh.material.map, ground[0].material.map, creekBridge(G.dist + d)); add('bridge', 'bridge', 0, d, bm); for (const o of [...objs]) if ((o.type === 'cactus' || o.type === 'gap') && Math.abs(o.d - d) < 22) remove(o); for (const s2 of scenery) if (Math.abs(s2.d - d) < 24) s2.mesh.visible = false; } }
  if ((G.tBoard -= step) <= 0) { G.tBoard = rand(450, 900); const d = 100; if (!bigNear(d, 25) && !overRail(d, 25) && !tribeNear(d) && !deadNear(d)) add('board', 'board', pick([-1, 0, 1]), d, obstacleMesh('board'), { h: 0 }); }
  /* welcome arches */
  const owed = STREETS[(G.nextArch.i + 6) % 7][2] && G.crossDone !== G.nextArch.score;
  if (G.score >= G.nextArch.score - 60 && !G.cross && !owed && G.nextArch.ready) {
    const s = STREETS[G.nextArch.i]; if (!bridgeNear(70, 10) && !overRail(70, 14)) { const am = arch(s[0], G.arches % 2); am.scale.x = .84; add('arch', 'arch', 0, 70, am, { name: s[0], index: G.nextArch.i }); G.arches++; G.nextArch.ready = false;
      /* the creek starts at its own arch and is gone by the next; the railway gives way to it */
      if (s[0] === 'Creek Street') { creekStart(G.dist + 73); G.tBridge = Math.min(G.tBridge, rand(6, 9)); if (G.rail) G.rail.from = Math.min(G.rail.from, 66 - RAILLEN); }
      else creekEnd(G.dist + 68);
      if (s[0] === 'Apache Territory') { G.tribe = { a: G.dist + 73, b: Infinity }; if (G.rail) G.rail.from = Math.min(G.rail.from, 66 - RAILLEN); rezone(73); }
      else if (tribeNear(68)) { G.tribe = { a: G.tribe ? G.tribe.a : -Infinity, b: G.dist + 68 }; rezone(68); }
      if (s[0] === 'Dead Man’s Alley') { G.deadLand = { a: G.dist + 73, b: Infinity }; if (G.rail) G.rail.from = Math.min(G.rail.from, 66 - RAILLEN); for (const o of [...objs]) if (o.kind === 'overpass' && o.d > 73) remove(o); rezone(73); }
      else if (deadNear(68)) { G.deadLand = { a: deadZone().a, b: G.dist + 68 }; rezone(68); }
      if (s[0] === 'Boot Hill Road' && G.rail) G.rail.from = Math.min(G.rail.from, 66 - RAILLEN);
      if (s[0] === 'Canyon Road') { if (G.rail) G.rail.from = Math.min(G.rail.from, 66 - RAILLEN); } else canyonCut(G.dist + 68); }
  }
  /* railway beside the road */
  if (!G.rail && (G.tRail -= dt) <= 0 && !CREEK.length && !CANYON.length && G.streetIndex !== 1 && G.streetIndex !== 2 && !onBoot() && !tribeNear(140) && !deadNear(140) && !G.cross && !crossSoon(650) && !objs.some(o => o.kind === 'bridge')) { G.tRail = rand(15, 30); startRail(); }
}
function crossSoon(margin) { const i = G.nextArch.i; const at = G.nextArch.score; return STREETS[(i + 6) % 7][2] && G.score > at - 300 - margin; }

/* ---------- scenery ---------- */
/* fences come in stretches: about one 40 m block in three on each side */
function fenced(side, w) { const h = Math.sin(Math.floor(w / 40) * 127.1 + side * 311.7) * 43758.5453; return h - Math.floor(h) < .34; }
function sceneryItem(side, d, slot) {
  let m, x = 7, spin = false; const r = Math.random();
  const mining = onCanyonRoad() && (slot === 'mid' || slot === 'far');
  const tribe = tribeNear(d);
  const own = slot !== 'pole' && (deadNear(d) ? deadItem(side, slot, d) : !tribe && !mining && streetItem(side, slot, d));
  if (own) { m = own.m; x = own.x; if (own.turn !== undefined) m.rotation.y = own.turn; }
  else if (slot === 'wood') ({ m, x } = woodItem(side, d));
  else if (slot === 'pole') { m = tribe ? standingTree() : linePole(); x = POLE_X; }
  else if (tribe) { const v = villageItem(side, slot, d); m = v.m; x = v.x; if (v.turn !== undefined) m.rotation.y = v.turn; }
  else if (mining && (slot === 'mid' ? r < .94 : r < .85)) ({ m, x } = slot === 'mid' ? canyonBuilding(side) : canyonDistant());
  else if (slot === 'near') { m = !onCanyonRoad() && fenced(side, (G.dist || 0) + d) ? boundary() : verge(); x = 3.5; }
  else if (slot === 'far') { m = r < .7 ? nature() : poster(who); x = r < .7 ? rand(15, 32) : 4.8; }
  else if (creekSide(d, 6) === side) { m = grove(); x = 17 + rand(0, 3); }
  else if (r < .08) { m = grove(); x = 7.8; }
  else if (r < .46) { m = shop(Math.random() * SHOPS.length | 0); m.rotation.y = -side * PI / 2; x = 7.6; }
  else if (r < .66) { m = pick(PLACES)(); m.rotation.y = -side * PI / 2 * .8; x = 8.4; spin = m.userData.spin; }
  else if (r < .77) { m = pick(FARMS)(); x = 7.8; }
  else if (r < .87) { m = pen(); x = 8; }
  else if (r < .95) { m = roadCart(); x = 4.9; m.rotation.y = rand(-.5, .5); }
  else { m = poster(who); x = 4.9; m.rotation.y = -side * .5; }
  const item = { mesh: m, side, x: side * x, d, slot, spin, over: x > 15, keep: slot === 'wood' && !tribe && !!own };
  placeScenery(item); if (inGap(d) || bridgeNear(d, 4)) m.visible = false; scene.add(m); return item;
}
/* put a piece of scenery on the curve; fences also turn to follow it */
function placeScenery(s) {
  const aside = G.rail && G.rail.side === s.side && s.slot !== 'near' && s.d > G.rail.from - 8 && s.d < G.rail.from + RAILLEN + 8;
  s.mesh.position.set(s.x + curveX(s.d) + (aside ? s.side * 5.5 : 0), s.slot === 'near' || s.slot === 'pole' ? 0 : bankY(s.d, s.x), -s.d);
  if (s.slot === 'near') { const dx = curveX(s.d + 5) - curveX(s.d - 5); s.mesh.rotation.y = -Math.atan2(dx, 10); s.mesh.scale.z = Math.hypot(10, dx) / 10; s.mesh.rotation.order = 'YXZ'; s.mesh.rotation.x = Math.atan2(hillY(s.d + 5) - hillY(s.d - 5), 10); }
  if (s.slot === 'pole') { const dx = curveX(s.d + POLE_GAP) - curveX(s.d); s.mesh.rotation.y = -Math.atan2(dx, POLE_GAP); s.mesh.scale.z = Math.hypot(POLE_GAP, dx) / POLE_GAP; s.mesh.rotation.order = 'YXZ'; s.mesh.rotation.x = Math.atan2(hillY(s.d + POLE_GAP) - hillY(s.d), POLE_GAP); }
}

/* ---------- the railway and its trains ---------- */
const RAILLEN = 450;
/* lays a mesh on the track between two distances along the road */
function onTrack(mesh, side, d, len, y, turn) {
  const x0 = curveX(d - len / 2), x1 = curveX(d + len / 2);
  mesh.position.set(side * RAILX + (x0 + x1) / 2, y, -d); mesh.rotation.y = turn - Math.atan2(x1 - x0, len);
  return Math.hypot(len, x1 - x0) / len;
}
function startRail() {
  const side = G.railSide = -G.railSide, pieces = [], cars = [locoMesh(), ...WAGONS.map((w, i) => carMesh(i))];
  for (let i = 0; i < 50; i++) pieces.push(railPiece());
  for (const m of [...pieces, ...cars]) { m.visible = false; scene.add(m); }
  G.rail = { side, pieces, cars, from: 110, train: null, wait: 0, in: false, out: false };
}
function endRail() { if (G.rail) { scene.remove(...G.rail.pieces, ...G.rail.cars); G.rail = null; } }
function updateRail(step) {
  const R = G.rail; if (!R) return;
  R.from -= step;
  const to = R.from + RAILLEN, first = Math.max(Math.ceil((R.from + 2) / 4) * 4, -16), shift = ((R.from % 4) + 4) % 4;
  R.pieces.forEach((m, i) => { const d = -16 + shift + i * 4; m.visible = d >= R.from && d <= to && !inGap(d, 20); if (m.visible) m.scale.z = onTrack(m, R.side, d, 4, .02, 0); });
  /* trains come towards the runner, one after another, for as long as the track lasts */
  if (R.train === null) { if ((R.wait -= G.dt) <= 0 && to > 130 && R.from < -10) {   /* the line must be complete first, or a train would vanish where it starts */ R.train = 135; R.in = R.out = false; } }
  else R.train -= step + (G.mode === 'play' ? 11 * G.dt : 0);
  R.cars.forEach((m, i) => { if (R.train === null) return void (m.visible = false); const d = R.train + i * 4.15 + (i ? .35 : 0); m.visible = d > -16 && d < 175 && d >= R.from && d <= to && !inGap(d, 20); if (m.visible) onTrack(m, R.side, d, 3.6, .1, -PI / 2); });
  if (R.train !== null) {
    /* one whistle as the train comes into view, one as it leaves */
    const seen = R.cars.some(m => m.visible), tail = R.train + (R.cars.length - 1) * 4.15 + .35;
    if (seen && !R.in) { R.in = true; Sound.play('horn'); }
    else if (R.in && !R.out && (tail < 3 || !seen)) { R.out = true; Sound.play('horn2'); }
    if (R.cars[0].visible && Math.random() < G.dt * 14) { const p = R.cars[0].position; effect(puff('#d9d5cc'), p.x, 3.4, p.z + 1.2, 0, 1.6, 0, 1.8, 3); }
    if (R.train + 26 < -14) { R.train = null; R.wait = rand(5, 8); }
  }
  if (to < -16 || crossSoon(0)) endRail();
}

function buildScenery() {
  creekClear(); canyonClear();
  for (const s of scenery) scene.remove(s.mesh); scenery.length = 0;
  for (const side of [-1, 1]) { for (let d = -10; d < 130; d += POLE_GAP) scenery.push(sceneryItem(side, d + (side > 0 ? 0 : 12), 'pole')); for (let d = -10; d < 130; d += 10) scenery.push(sceneryItem(side, d + 5, 'near')); for (let d = -6; d < 130; d += 9.5) scenery.push(sceneryItem(side, d, 'mid')); for (let d = 0; d < 130; d += 17) scenery.push(sceneryItem(side, d + rand(0, 6), 'far')); for (let d = -8; d < 139; d += 7) scenery.push(sceneryItem(side, d, 'wood')); }
  G.mesas = []; for (let i = 0; i < 6; i++) { const m = mesa(i % 3); m.position.set((i % 2 ? 1 : -1) * rand(35, 95), -1, -rand(150, 220)); m.scale.set(.8, .8, .8); scene.add(m); m.userData.noHill = true; G.mesas.push(m); scenery.push({ mesh: m, fixed: true }); }
  G.vultures = [0, 1, 2].map(i => { const v = bird('vulture'); scene.add(v); scenery.push({ mesh: v, fixed: true }); return v; });
}
function updateScenery(step, time) {
  for (let i = 0; i < scenery.length; i++) {
    const s = scenery[i]; if (s.fixed) continue;
    s.d -= step;
    if (s.d < -14) { const span = s.slot === 'pole' ? 6 * POLE_GAP : s.slot === 'near' ? 140 : s.slot === 'mid' ? 142.5 : s.slot === 'wood' ? 147 : 136; scene.remove(s.mesh); scenery[i] = sceneryItem(s.side, s.d + span, s.slot); continue; }
    placeScenery(s);
    if (s.slot === 'pole') {   /* the standing pole and its wires make way for a broken one, a bridge or a chasm */
      const broken = (from, to) => objs.some(o => o.type === 'fallpole' && o.side === s.side && o.d > from && o.d < to);
      s.wanted = !deadNear(s.d) && poleAt((G.dist || 0) + s.d) === s.side;
      s.mesh.userData.wires.visible = poleAt((G.dist || 0) + s.d + POLE_GAP) === s.side && !broken(s.d - 6, s.d + POLE_GAP + 6) && !inGap(s.d + POLE_GAP) && !bridgeNear(s.d + POLE_GAP, 4);
      s.wanted = s.wanted && !broken(s.d - 6, s.d + 6) && voidSide(s.d, 6) !== s.side;
      s.mesh.userData.wires.visible = s.mesh.userData.wires.visible && voidSide(s.d + POLE_GAP, 6) !== s.side;
    }
    s.mesh.visible = !inGap(s.d) && !bridgeNear(s.d, 4) && !overRail(s.d, s.slot === 'far' ? 10 : 6) && (s.slot !== 'pole' || s.wanted) && !(s.slot === 'wood' && trackAt(s.d, s.side));
    if (s.keep && voidSide(s.d, 6) === s.side) s.mesh.visible = false;
    creekScenery(s); canyonScenery(s);
    if (s.spin) s.spin.rotation.z = time * 1.5;
  }
  const show = !deadNear(60) && (onCanyonRoad() || onBoot() || (G.time % 110) < 40); for (const m of G.mesas) m.visible = show;
  G.vultures.forEach((v, i) => { const a = time * .35 + i * 2.1; v.position.set(Math.cos(a) * (8 + i * 3), 14 + i * 2, -55 + Math.sin(a) * 9); v.rotation.y = -a; flap(v, time * .4 + i); v.visible = !deadNear(40); });
  updateRail(step);
  updateStreets(step, time);
}

/* ---------- effects ---------- */
function effect(mesh, x, y, z, vx = 0, vy = 0, vz = 0, life = .6, grow = 1.5, scroll = true) { if (parts.length > 160) return; mesh.position.set(x, y, z); scene.add(mesh); const part = { mesh, vx, vy, vz, life, max: life, grow, scroll }; parts.push(part); return part; }
function burst(x, y, z, col = '#ffc629', n = 8, v = 4) { for (let i = 0; i < n; i++) effect(spark(col), x, y, z, rand(-v, v), rand(0, v), rand(-v, v), rand(.25, .6), -1); }
function explode(lane, d) { const x = lane * LANE + curveX(d); burst(x, 1, -d, '#ffc629', 16, 9); burst(x, .8, -d, '#ff6a1e', 14, 6); for (let i = 0; i < 8; i++) effect(puff('#5a4a40'), x + rand(-1, 1), rand(.3, 1.6), -d + rand(-1, 1), 0, rand(.5, 2), 0, rand(.8, 1.4), 3); Sound.play('boom'); }
function updateEffects(dt, step) {
  for (const p of parts) { p.life -= dt; const m = p.mesh; if (p.g) { p.vy -= p.g * dt; m.rotation.x += p.spin * dt; m.rotation.z += p.spin * .7 * dt; if (m.position.y < p.floor && p.vy < 0) { m.position.y = p.floor; p.vy *= -.35; p.spin *= .5; } } m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt + (p.scroll ? step : 0); const k = 1 + (1 - p.life / p.max) * p.grow; m.scale.set(Math.max(.05, k), Math.max(.05, k), Math.max(.05, k)); if (p.life <= 0) scene.remove(m); }
  parts = parts.filter(p => p.life > 0);
}

/* boots ploughing the dirt: rising dust, plus grit and pebbles that fall and bounce (hung behind the slider so they stay in view) */
const chip = col => prop('chip' + col, b => b.ball(0, 0, 0, .08, .055, .068, col, 4, 3));
const grit = col => prop('grit' + col, b => b.ball(0, 0, 0, .07, .055, .07, col, 5, 4), 'smoke');
function slideDust(t, floor) {
  G.dustDue = (G.dustDue || 0) + t * 60; G.chipDue = (G.chipDue || 0) + t * 34;
  for (; G.dustDue >= 1; G.dustDue--) {   /* kicked out to both sides, so the slider is not hidden in it */
    const side = pick([-1, 1]);
    effect(grit(pick(['#f0d9ac', '#dfc08e', '#cda676'])), G.x + side * rand(.25, .55), floor + rand(.04, .14), rand(-.8, .3), side * rand(.3, 1.5), rand(.4, 1.3), rand(1, 3), rand(.3, .6), rand(1.6, 2.8), false);
  }
  for (; G.chipDue >= 1; G.chipDue--) {
    const p = effect(chip(pick(['#4f3322', '#6e4a30', '#8d6844', '#7a5134'])), G.x + rand(-.5, .5), floor + .06, rand(-.8, .1), rand(-3, 3), rand(2, 5), rand(2.5, 6.5), rand(.4, .75), -.3, false);
    if (p) { p.g = 14; p.floor = floor + .03; p.spin = rand(-14, 14); p.mesh.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); }
  }
}

/* ---------- the companion dog ---------- */
/* Called with the button: runs just behind in a lane next to the runner, crosses to other lanes for coins and diamonds
   (any lane while the runner is in the air), steps round or leaps whatever is in its way, and cannot be hurt. */
const DOG_TIME = 15, DOG_REST = 20, DOG_BACK = -1.05, DOG_BACK_RIDE = -1.6, DOG_BACK_LINE = -2.9, DOG_SIZE = .68;   /* distances are negative: behind the runner */
let hound = null;
function callDog() {
  if (G.mode !== 'play' || G.dog || G.dogCool > 0) return;
  if (!hound) { hound = group(ANIMAL.doberman(), shadowMesh()); hound.children[0].rotation.y = PI; hound.children[0].scale.set(DOG_SIZE, DOG_SIZE, DOG_SIZE); hound.children[1].scale.set(.3 * DOG_SIZE, 1, .6 * DOG_SIZE); }
  const side = G.lane !== 0 ? 0 : pick([-1, 1]);
  G.dog = { left: DOG_TIME, d: -5.5, x: side * LANE, y: 0, air: false, lane: side, side: side || 1, user: G.lane, ph: 0, leaving: false };
  hound.position.set(G.dog.x + curveX(G.dog.d), 0, -G.dog.d); scene.add(hound); Sound.play('dog');
}
function endDog() { if (hound) scene.remove(hound); G.dog = null; }
/* everything the dog must not run into: [x, distance, half length, height] */
function dogBlockers() {
  const list = [];
  for (const o of objs) {
    if (o.dead || (o.kind !== 'obstacle') || o.duck || o.bird) continue;   /* it runs under rails, boards and birds */
    const h = o.type === 'wagon' ? 2 : o.type === 'rock' ? 1.3 : o.type === 'cactus' ? .95 : o.type === 'gap' ? .3 : o.crossing ? (o.h || .3) + .2 : .65;
    if (o.lanes) { for (const l of o.lanes) list.push([l * LANE, o.d, .85, .65]); continue; }
    list.push([o.crossing ? o.mesh.position.x - curveX(o.d) : o.lane * LANE, o.d, (o.long || .4) + .45, h]);
  }
  for (const b of bandits) if (!b.dying) list.push([b.x, b.d, 1.3, 2.3]);
  if (G.boss && !G.boss.dying) list.push([G.boss.x, G.boss.d, 1.8, 2.2]);
  return list;
}
function updateDog(t, step) {
  if (G.dogCool > 0) G.dogCool = Math.max(0, G.dogCool - t);
  const D = G.dog; if (!D) return;
  const v = step / Math.max(t, 1e-4), flying = G.flight > 0, C = G.cross, block = dogBlockers();
  if (!D.leaving && (D.left -= t) <= 0) { D.left = 0; D.leaving = true; G.dogCool = DOG_REST; }
  /* at a crossing it drops in line, fully behind the runner: up the same bank, over the same arc, a moment later */
  const line = !!C && !C.falling && C.d < 30 && (D.d - C.d) / C.jump < 1;
  D.d += ((D.leaving && !line ? -8 : line ? DOG_BACK_LINE : G.ride ? DOG_BACK_RIDE : DOG_BACK) - D.d) * Math.min(1, t * (line ? 5 : D.leaving ? 1.6 : 3.5));
  if (D.leaving && D.d < -6) return endDog();
  /* when the runner moves into the dog's lane, the two swap sides */
  if (G.lane !== D.user) { D.side = D.user || D.side; D.user = G.lane; }
  const heel = G.lane !== 0 ? 0 : D.side || 1;
  let best = D.lane, top = -1e9;
  for (const l of [-1, 0, 1]) {
    if (!flying && l === G.lane) continue;
    let s = (l === heel ? 1.2 : 0) + (l === D.lane ? .6 : 0);
    for (const [x, d, half, h] of block) { const rel = d - D.d; if (Math.abs(x - l * LANE) < .9 && rel > -half && rel < 7 + v * .2 + half) s -= h > 1 ? 100 : 3; }
    for (const o of objs) {
      if (o.dead || o.kind !== 'pickup' || (o.type !== 'coin' && o.type !== 'diamond') || o.lane !== l || o.y > 2 || l === G.lane) continue;   /* the runner gets to their own lane first */
      const rel = o.d - D.d; if (rel > -.3 && rel < 16) s += (o.type === 'diamond' ? 4 : 1) * (1 - rel / 18);
    }
    if (s > top) { top = s; best = l; }
  }
  D.lane = best; if (best !== 0 && best !== G.lane) D.side = best;
  /* drawn in a touch from the next lane, to stay on a narrow screen */
  const near = Math.abs(D.lane - G.lane) === 1 ? (D.lane - G.lane) * .18 : 0;
  D.x += ((line ? G.x : D.lane * LANE - near) - D.x) * Math.min(1, t * (line ? 9 : 14));
  /* leap whatever is under its path */
  let need = 0;
  for (const [x, d, half, h] of block) { const rel = d - D.d; if (Math.abs(x - D.x) < .85 && rel > -half && rel < half + v * .14) need = Math.max(need, h); }
  /* p: how far through the jump the dog's own spot is (0 or less: still on the near side) */
  const p = line ? (D.d - C.d) / C.jump : -1;
  D.air = p > 0;
  if (D.air) D.y = RISE_H * (1 - p) + Math.sin(PI * p) * C.peak;
  else if (line) D.y = 0;
  else D.y += (need - D.y) * Math.min(1, t * (need > D.y ? 20 : 10));
  /* coins and diamonds only */
  if (!D.leaving && D.d > -2.6) for (const o of objs) {
    if (o.dead || o.kind !== 'pickup' || (o.type !== 'coin' && o.type !== 'diamond') || o.y > 2) continue;
    if (o.prev < D.d - .5 || o.d > D.d + .4 || Math.abs(o.lane * LANE - D.x) > .8) continue;
    if (o.type === 'coin') { G.coins++; G.score += 10; Sound.play('coin'); } else { G.diamonds++; G.score += 100; Sound.play('chime'); }
    burst(o.mesh.position.x, o.mesh.position.y, o.mesh.position.z, o.type === 'coin' ? '#ffe680' : '#8ff6ff', 5, 3); remove(o);
  }
  dogPose(D, t, v, line ? (D.air ? 0 : riseHeight(C.d - D.d)) : riseAt(D.d, D.x));
}
/* a gallop: forelegs together, hind legs together half a stride later, stretched out while leaping */
function dogPose(D, t, v, ground) {
  D.ph += t * (10 + v * .2);
  const g = hound.children[0], u = g.userData, air = D.y > .15;
  u.legs.forEach((l, i) => {
    const front = l.userData.front, a = D.ph + (front ? 0 : PI * .85) + (i % 2) * .45;
    l.rotation.x = air ? (front ? -1.05 : .95) : Math.sin(a) * .8;
    l.userData.low.rotation.x = air ? (front ? .9 : -.35) : Math.max(0, -Math.cos(a)) * (front ? 1.2 : -.8);
  });
  u.head.rotation.x = Math.sin(D.ph + 1) * .07; u.tail.rotation.y = Math.sin(D.ph * .7) * .3;
  g.position.y = D.y + (air ? 0 : Math.abs(Math.sin(D.ph * .5)) * .07);
  g.rotation.set(air ? 0 : Math.sin(D.ph) * .06, PI, 0, 'YXZ');
  hound.position.set(D.x + curveX(D.d), ground, -D.d);
  hound.children[1].position.y = .045; hound.children[1].visible = D.y < 1;
  if (D.y < .1 && Math.random() < t * 14) effect(puff('#d6b384'), D.x + rand(-.15, .15), ground + .06, -D.d + .45, rand(-.3, .3), rand(.2, .6), rand(1, 2.5), .3, .5, false);
}

/* ---------- rides, flight, focus, weapons ---------- */
function startRide(type) {
  if (G.flight > 0) return;
  if (G.ride === type) { G.rideT = 12; return; }
  G.ride = type; G.rideT = 12; G.slide = 0; horse.cur = {}; player.cur = {}; Sound.play(type === 'horse' ? 'neigh' : 'rev');
}
function endRide() { G.ride = null; G.rideT = 0; player.cur = {}; buddyLeave(); }
function startFlight() { endRide(); G.flight = 9; G.slide = 0; G.vy = 0; player.cur = {}; Sound.play('launch'); for (let i = 0; i < 9; i++) coinRow(pick([-1, 0, 1]), 30 + i * 16, 6, 4);
  /* vultures and eagles share the sky */
  for (const d of [75, 135]) { const k = 'eagle'; add('obstacle', 'flyer', pick([-1, 0, 1]), d, bird(k), { y: 1.45, bird: true, sound: k, speed: 4 }); } }
function endFlight() { G.flight = 0; G.safe = 1.5; G.vy = 0; player.cur = {}; }
function setFocus(on) { G.focusOn = on; player.cur = {}; if (on) Sound.play('chime'); }
function giveWeapon(type, ammo) { G.weapon = type; G.ammo = ammo || AMMO[type]; G.bossAmmo = ammo || 0; }
function fire() {
  if (G.mode !== 'play' || G.cine || G.roar || !G.weapon || G.ammo <= 0 || G.fireCool > 0 || (G.cross && G.cross.jumping) || G.flight > 0) return;
  const w = G.weapon, lane = buddyAim(Math.round(G.x / LANE)); G.ammo--; G.fireCool = w === 'gun' ? .2 : .4; G.anim = { w, t: 0 };
  if (w === 'gun') {
    /* the shot that will finish the leader gets its own camera, if nothing stands in its way */
    const L = gangAlive().find(b => b.leader && b.hp <= 1 && Math.abs(b.x / LANE - lane) < .65 && b.d > 1 && b.d < 90);
    if (L && !objs.some(o => destroyable(o) && !o.dead && Math.abs(o.lane - lane) < .6 && o.d > 0 && o.d < L.d)) { if (G.ammo <= 0) G.weapon = null; return startCine(L); }
    Sound.play('gun');
    const m = prop('bullet', b => b.tube([0, 0, .3], [0, 0, -.3], .06, '#fff1a0', .03), 'glow'); scene.add(m); shots.push({ mesh: m, type: 'bullet', lane, x0: G.x, d: 1, y: (G.ride ? 1.9 : 1.2) + G.y }); }
  else if (w === 'whip') { Sound.play('whip'); for (let i = 0; i < 10; i++) effect(spark('#c89a66'), G.x + (i - 5) * .35, 1.1, -3 - Math.sin(i / 3) * 3, 0, 0, 0, .25, -1, false); whipHit(); }
  else { Sound.play('throw'); const m = pickupMesh(w); scene.add(m); shots.push({ mesh: m, type: w, lane, d: 1, t: 0, y: 1.5 }); }
  if (G.ammo <= 0) { G.weapon = null; }
}
const destroyable = o => o.kind === 'obstacle' && o.type !== 'gap';
function destroy(o) { if (o.type === 'tnt') explode(o.lane, o.d); else burst(o.mesh.position.x, o.y + .6, o.mesh.position.z, '#c89a66', 9, 4); remove(o); }
function whipHit() {
  const l = G.x / LANE;
  for (const o of [...objs]) if (o.kind === 'obstacle' && (o.type === 'cactus' || o.crossing || o.bird) && Math.abs(o.lane - l) <= 1.3 && o.d > 0 && o.d < (o.type === 'cactus' ? 14 : 12)) destroy(o);
  for (const b of bandits) if (!b.dying && Math.abs(b.x / LANE - l) <= 1.3 && b.d < 20) hitBandit(b, 'whip');
  const B = G.boss; if (B && B.state !== 'gone' && !B.dying && Math.abs(B.x / LANE - l) <= 1.3 && B.d > 0 && B.d < 12) hurtBeast(1);
}
function updateShots(dt, step) {
  for (const s of shots) {
    if (s.type === 'bullet') {
      const prev = s.d; s.d += 55 * dt;
      const hit = objs.find(o => destroyable(o) && !o.dead && Math.abs(o.lane - s.lane) < .6 && o.d >= prev - 1 && o.d <= s.d + 1);
      const b = bandits.find(o => !o.dying && Math.abs(o.x / LANE - s.lane) < .65 && o.d >= prev - 1.5 && o.d <= s.d + 1.5);
      const B = G.boss;
      if (B && !B.dying && B.state !== 'gone' && Math.abs(B.x / LANE - s.lane) < .7 && B.d >= prev - 2 && B.d <= s.d + 2) { hurtBeast(1); s.done = true; }
      else if (b) { hitBandit(b, 'gun'); s.done = true; }
      else if (hit) { destroy(hit); s.done = true; }
      if (s.d > 90) s.done = true;
      s.mesh.position.set(lerp(s.x0, s.lane * LANE, clamp(s.d / 9, 0, 1)) + curveX(s.d), s.y, -s.d);
    } else {
      s.t += dt; const k = Math.min(1, s.t / .45); s.d = 1 + 14 * k; s.mesh.position.set(s.lane * LANE + curveX(s.d), 1.5 * (1 - k) + Math.sin(PI * k) * 3, -s.d); s.mesh.rotation.x += dt * 12;
      if (k >= 1) { s.done = true; blast(s.lane, s.d, s.type); }
    }
    if (s.done) scene.remove(s.mesh);
  }
  shots = shots.filter(s => !s.done);
  if (G.fireT > 0) { G.fireT -= dt; G.fireD -= step; if (Math.random() < dt * 40) effect(spark(pick(['#ff8a1e', '#ffc629', '#ff4a1e'])), rand(-2.5, 2.5) + curveX(G.fireD), .1, -G.fireD + rand(-2, 2), 0, rand(1, 3), 0, .5, -1); }
}
function blast(lane, d, type) {
  explode(lane, d);
  for (const o of [...objs]) if (destroyable(o) && Math.abs(o.d - d) < 35) destroy(o);
  let n = 0; for (const b of bandits) if (!b.dying && Math.abs(b.d - d) < 35 && n < 2) { hitBandit(b, type); n++; }
  const B = G.boss; if (B && !B.dying && B.state !== 'gone' && B.d > -3 && Math.abs(B.d - d) < (type === 'grenade' ? 55 : 45)) hurtBeast(type === 'grenade' ? 2 : 1.5);
  if (type === 'molotov') { Sound.play('smash'); G.fireT = 1.6; G.fireD = d; }
}

/* ---------- animal attacks ---------- */
function startBeast() {
  const t = pick(Object.keys(BEASTS)), m = group(ANIMAL[t]()), dir = pick([-1, 1]);
  m.children[0].scale.set(1.3, 1.3, 1.3);
  scene.add(m); G.boss = { type: t, mesh: m, hp: BEASTS[t][1], max: BEASTS[t][1], round: 1, state: 'run', d: -12, x: dir * 2.4, side: dir, lane: 0, ph: 0, dying: 0, voice: 1 };
  Sound.play(t);
}
function hurtBeast(n) {
  const B = G.boss; if (!B || B.dying) return; B.hp = Math.max(0, B.hp - n); Sound.play('hurt'); burst(B.mesh.position.x, 1.3, B.mesh.position.z, '#e8d2a8', 8, 3);
  if (B.hp <= 0) { B.dying = .001; G.kills[B.type] = (G.kills[B.type] || 0) + 1; G.score += 250; }
  else B.lane = pick([-1, 0, 1].filter(l => l !== B.lane));
}
function updateBeast(dt, step) {
  const B = G.boss;
  if (!B) {
    if (G.beastAt !== null && G.score >= G.beastAt && !G.cross && !bandits.length && G.flight <= 0) { G.beastAt = null; startBeast(); }
    return;
  }
  if (G.roar) return;   /* the camera has it: see roar.js */
  if (B.state === 'charge' && !B.shown && !B.dying && B.d <= 72 && B.d > 55 && !G.cine && !G.cross && G.flight <= 0 && !bandits.length && !objs.some(o => (o.kind === 'bridge' || o.kind === 'arch' || o.kind === 'board' || o.kind === 'overpass') && o.d > B.d - 30 && o.d < B.d + 6)) return startRoar(B);
  const g = B.mesh.children[0]; B.ph += dt * 14;
  if (B.dying) {
    B.dying += dt; B.d -= step * .8; g.rotation.z = Math.min(PI / 2, B.dying * 5); B.mesh.position.set(B.x + curveX(B.d), Math.min(.45, B.dying * 2), -B.d);
    if (B.dying > 1.5 || B.d < -8) { scene.remove(B.mesh); G.boss = null; } return;
  }
  Sound.loop('beast', B.d > -5 && B.d < 110, B.type === 'bear' || B.type === 'buffalo' ? .42 : 2.6, () => Sound.play(B.type === 'bear' || B.type === 'buffalo' ? 'step' : B.type), dt);
  animalStep(g, B.ph); g.position.y = Math.abs(Math.sin(B.ph)) * .12;
  if (B.state === 'run') {
    B.d += 24 * dt; if (B.voice && B.d > 0) { B.voice = 0; Sound.play(B.type); }
    g.rotation.y = PI; B.x = B.side * 2.4;
    if (B.d >= 120) { B.state = 'turn'; B.t = 0; B.lane = Math.round(G.x / LANE); Sound.play(B.type);
      [['gun', 8], ['grenade', 3], ['molotov', 4]].forEach(([w, n], i) => { const p = addPickup(w, [-1, 0, 1][(i + (Math.random() * 3 | 0)) % 3], 26 + i * 15); p.ammo = n; }); }
  } else if (B.state === 'turn') {
    B.t += dt; B.d -= step; g.rotation.y = PI * (1 - Math.min(1, B.t / .5)); B.x += (B.lane * LANE - B.x) * Math.min(1, dt * 5);
    if (B.t > .6) B.state = 'charge';
  } else if (B.state === 'charge') {
    const prev = B.d; B.d -= step + (4 + G.loops) * dt; g.rotation.y = 0; B.x += (B.lane * LANE - B.x) * Math.min(1, dt * 4);
    for (const o of [...objs]) if (destroyable(o) && Math.abs(o.lane * LANE - B.x) < .85 && Math.abs(o.d - B.d) < 2) destroy(o);
    if (prev > -2.6 && B.d <= 2.6 && Math.abs(B.x - G.x) < .7 * LANE && !B.hit) { if (G.y < 2.2 && G.flight <= 0) { B.hit = true; damage('animal'); } }
    if (B.d < -12) {
      if (B.round >= 3) { scene.remove(B.mesh); G.boss = null; return; }
      B.round++; B.state = 'run'; B.hit = false; B.voice = 1; B.side = -B.side;
    }
  }
  B.mesh.position.set(B.x + curveX(B.d), 0, -B.d);
}

/* ---------- crossings ---------- */
function startCrossing(variant) {
  const d = Math.max(170, G.speed * 6.5), lane = pick([-1, 0, 1]), g = new THREE.Group();
  const train = variant === 'train';
  G.cross = { variant, d, lane, mesh: g, jumping: false, offer: 0, len: train ? 28 : GAP, jump: train ? 34 : GAP + 1.7 };   /* land just past the far rim */
  if (variant === 'train') {
    const dirs = [1, -1, pick([1, -1])].sort(() => Math.random() - .5);
    dirs.forEach((dir, i) => { const z = -5.5 - i * 8.5, tk = track(); tk.position.set(0, .02, z); const tr = trainMesh(); tr.rotation.y = dir > 0 ? 0 : PI; tr.position.set(dir * rand(-6, 4), .1, z); g.add(tk, tr); (G.cross.trains || (G.cross.trains = [])).push({ tr, dir }); });
  } else {
    g.add(gorge(variant));
    /* how far a fall goes: to the floor, or into the water */
    G.cross.depth = GORGES[variant].deep - (variant === 'river' ? .8 : variant === 'pond' ? .2 : -.1); G.cross.floor = -GORGES[variant].deep;
  }
  g.add(riseMesh(G.dist + d, roadMesh.material, lane), dangerLip()); scene.add(g);
  for (const o of [...objs]) if (o.kind !== 'pickup' || inGap(o.d)) remove(o);
  creekEnd(G.dist + d - 22);
  if (G.boss) { scene.remove(G.boss.mesh); G.boss = null; }
  if (!G.ride) addPickup(pick(['bike', 'horse']), pick([-1, 0, 1]), 55);
  Sound.play('chime');
}
function updateCrossing(dt, step) {
  const C = G.cross;
  if (!C) {
    const nx = G.nextArch, prevStreet = STREETS[(nx.i + 6) % 7];
    if (prevStreet[2] && G.score >= nx.score - 300 && G.crossDone !== nx.score && nx.ready && !bandits.length && G.flight <= 0 && !objs.some(o => o.kind === 'bridge' || o.kind === 'arch') && !G.rail && !(G.boss && G.boss.state !== 'run')) startCrossing(prevStreet[2]);
    return;
  }
  C.d -= step; C.mesh.position.z = -C.d;
  if (C.trains) {
    if (!C.hornIn && C.d < 110) { C.hornIn = true; Sound.play('horn'); }
    if (!C.hornOut && C.d < -30) { C.hornOut = true; Sound.play('horn2'); }
  }
  if (C.trains && !C.falling) for (const t of C.trains) { t.tr.position.x += t.dir * 7 * dt; if (t.tr.position.x * t.dir > 34) t.tr.position.x = -34 * t.dir; }
  if (!C.jumping && !C.falling && !C.landed) {
    C.offer -= step;
    if (!G.ride && C.d > 75 && C.offer <= 0 && !objs.some(o => (o.type === 'bike' || o.type === 'horse') && o.d > 0)) { C.offer = 55; addPickup(pick(['bike', 'horse']), pick([-1, 0, 1]), Math.min(60, C.d - 20)); }
    /* steer onto the raised lane: ride up it */
    const onRise = Math.abs(G.x / LANE - C.lane) <= .7;
    if (C.d <= 0) {
      if (G.cheat || G.flight > 0 || (G.ride && onRise)) {
        C.jumping = true; C.from = C.d; C.t = 0; C.speed = G.speed; C.side = pick([-1, 1]); C.flying = G.flight > 0; C.y0 = C.flying ? 4 : RISE_H; G.slide = 0; G.focusOn = false; G.safe = 9; C.peak = C.variant === 'train' ? 9 : 6.5;
        if (G.cheat) { G.x = C.lane * LANE; G.lane = C.lane; if (!G.ride && !C.flying) startRide('horse'); }
        Sound.play('launch');
      } else { C.falling = true; C.t = 0; C.side = pick([-1, 1]); C.vy = 0; C.hit = 0; endRide(); G.focusOn = false; G.flight = 0; C.d = -1.5; C.mesh.position.z = 1.5; Sound.play(C.variant === 'train' ? 'crash' : 'fall'); }
    }
  }
  if (C.landed && C.d < -90) { scene.remove(C.mesh); G.cross = null; }
}

/* ---------- damage, death, continue ---------- */
const immune = () => G.roar || driving() || G.cine || G.cheat || G.safe > 0 || G.flight > 0 || (G.cross && G.cross.jumping);
function damage(cause) {
  if (immune()) return false;
  burst(G.x, 1.2, 0, '#e8d2a8', 10, 4);
  if (G.ride) { endRide(); G.safe = 1.2; G.vy = 4; Sound.play('crash'); return true; }
  die(cause); return true;
}
function die(cause) { G.mode = 'dying'; G.deadT = 0; G.cause = cause; Sound.play('crash'); }
function gameOver() {
  G.mode = 'over';
  const score = Math.floor(G.score), record = !G.test && score > best; if (record) { best = score; store.set('best', best); }
  const killed = Object.entries(G.kills).map(([k, n]) => `${BEASTS[k][0]} ×${n}`).join(', ');
  $('result').innerHTML = `<b class="big">${score.toLocaleString()}</b><span>● ${G.coins} coins · ◆ ${G.diamonds} diamonds</span><span>Best ${best.toLocaleString()}${record ? ' · new!' : ''}</span>${killed ? `<span>Animals killed: ${killed}</span>` : ''}`;
  const cost = G.continues + 1; $('cont').hidden = G.diamonds < cost; $('cont').textContent = `Continue (◆ ${cost})`;
  showScreen('over');
}
function doContinue() {
  const cost = G.continues + 1; if (G.mode !== 'over' || G.diamonds < cost) return;
  G.diamonds -= cost; G.continues++; G.mode = 'play'; G.safe = 3; G.y = 0; G.vy = 0; G.slide = 0; G.focusOn = false; player.cur = {}; showScreen(null);
  const C = G.cross;
  if (C && C.falling) {
    C.falling = false; C.d = 105; C.offer = 60; C.mesh.position.z = -105; G.x = 0; G.lane = 0; mount.position.y = 0;
    for (const o of [...objs]) remove(o);
    addPickup('bike', -1, 35); addPickup('horse', 1, 35);
  } else for (const o of [...objs]) if ((o.kind === 'obstacle' || o.kind === 'bullet' || o.kind === 'board') && o.d < 35) remove(o);
  if (G.boss) G.boss.hit = false, G.boss.d = Math.max(G.boss.d, 40);
}

/* ---------- run state ---------- */
function reset() {
  clearAll(); endRoar(); endDog(); G.dogCool = 0; endBuddy(false); G.buddyCool = 0; if (G.cross) scene.remove(G.cross.mesh); endRail(); if (G.boss) scene.remove(G.boss.mesh);
  Object.assign(G, { lane: 0, x: 0, y: 0, vy: 0, slide: 0, safe: 0, score: 0, dist: 0, coins: 0, diamonds: 0, continues: 0, speed: 12, ph: 0, ride: null, rideT: 0, flight: 0, roll: 0, rollTo: 0, focus: 0, focusOn: false, weapon: null, ammo: 0, fireCool: 0, anim: null, fireT: 0, kills: {}, cross: null, rail: null, boss: null,
    next: 30, tFocus: 25, tDiamond: 240, tWeapon: 110, tRide: 170, tRocket: null, tBridge: rand(12, 25), tBoard: rand(300, 600), tRail: 2, railSide: 1, nextCritter: 260, nextWave: 3000, waveOn: false, arches: 0, street: 'Railroad Avenue', streetIndex: 0, loops: 0, crossDone: -1, tribe: null, deadLand: null, overSeen: -1, overDue: 0, overCount: 0, overDir: 1, beastAt: 1500 + Math.random() * 1500,
    nextArch: { i: 0, score: 100, ready: true }, startPhase: Math.random() * 6 | 0, time: 0, bend: 0, dt: 0, timescale: 1, deadT: 0, boundKind: [0, 1], cheat: G.cheat || false, cine: null, tribeWave: null, gang: 'bandit', roar: null });
  horse.cur = {}; player.cur = {}; mount.position.set(0, 0, 0); mount.rotation.set(0, 0, 0);
  buildScenery();
}
function passArch(o) {
  G.streetIndex = o.index; G.street = o.name; G.boundKind = [o.index % 4, (o.index + 1) % 4];
  const loop = G.loops, next = (o.index + 1) % 7;
  G.nextArch = { i: next, score: next ? loop * LOOP + STREETS[next][1] : (loop + 1) * LOOP, ready: true };
  const from = o.index ? loop * LOOP + STREETS[o.index][1] : G.score, len = G.nextArch.score - from;
  G.beastAt = G.score + Math.max(o.index || loop ? 0 : 1200, len * rand(.25, .65));
}
function updateStreet() {
  /* after the last street the sequence loops and the speed jumps */
  if (G.nextArch.i === 0 && G.nextArch.score > 100 && G.score >= G.nextArch.score - 60 && G.loopedAt !== G.nextArch.score) { G.loopedAt = G.nextArch.score; G.loops++; G.speed += 3; }
}
/* the first time round the pace creeps up from street to street (26 to 34); each further loop starts faster */
const speedCap = () => Math.min(60, G.loops === 0 ? 26 + 8 * clamp(G.score / LOOP, 0, 1) : 34 + 4 * G.loops + 6 * clamp(G.score / LOOP - G.loops, 0, 1)) + (G.flight > 0 ? 8 : 0);
/* testing only: begin at any street, or just short of the jump that ends it */
function startAt(street, loop = 0, atEnd = false) {
  const base = loop * LOOP, i = atEnd ? (street + 1) % 7 : street;
  const at = atEnd ? (i ? base + STREETS[i][1] : base + LOOP) : base + STREETS[street][1];
  const score = atEnd ? at - 900 : at;
  if (!score) return;                                  /* the ordinary start */
  G.test = true; G.loops = loop; G.loopedAt = loop ? base : undefined;
  G.streetIndex = street; G.street = STREETS[street][0]; G.boundKind = [street % 4, (street + 1) % 4];
  G.score = G.dist = score;
  G.nextArch = atEnd ? { i, score: at, ready: true } : { i: street, score: at + 100, ready: true };
  G.crossDone = atEnd ? -1 : at + 100;
  G.speed = speedCap() - 2; G.safe = 3;
  G.nextWave = score + 2500; G.beastAt = score + 1200; G.nextCritter = score + 260;
  buildScenery();
  if (street === 2) creekStart(G.dist + (atEnd ? 0 : 40));
}

/* ---------- input ---------- */
function input(k) {
  if (G.mode !== 'play' || G.cine || G.roar || (G.cross && (G.cross.jumping || G.cross.falling))) return;
  if (k === 'left' || k === 'right') { const l = clamp(G.lane + (k === 'left' ? -1 : 1), -1, 1); if (l !== G.lane) { G.lane = l; if (G.flight <= 0) Sound.play('lane'); } }
  if (driving()) return;   /* the buddy has the reins */
  if (G.flight > 0) {   /* every sideways swipe in the air is a barrel roll that way */
    if (k === 'left' || k === 'right') { G.rollTo += k === 'left' ? -TAU : TAU; Sound.play('lane'); }
    return;
  }
  if (k === 'up' && G.y <= .001) { G.vy = G.ride ? 9 : 8; G.slide = 0; Sound.play('jump'); if (G.ride === 'bike') Sound.play('blip'); }
  if (k === 'down') { if (G.y > .001) G.vy = -14; G.slide = .7; Sound.play('slide'); }
}
let lastTap = 0, tapTimer = null;
function tap() {
  if (G.mode !== 'play' || G.cine || G.roar) return;
  const now = performance.now(), canFocus = G.focus >= 100 || G.focusOn;
  if (canFocus && now - lastTap < 300) { clearTimeout(tapTimer); tapTimer = null; lastTap = 0; setFocus(!G.focusOn); return; }
  lastTap = now;
  if (canFocus) tapTimer = setTimeout(fire, 300); else fire();
}

/* ---------- main update ---------- */
function update(dt) {
  G.dt = dt;
  if (G.mode === 'dying') { G.deadT += dt; G.y = Math.max(0, G.y - 6 * dt); updateEffects(dt, 0); if (G.deadT > (G.cause === 'fall' ? .7 : 1)) gameOver(); return; }
  if (G.mode !== 'play') return;
  const C = G.cross;
  if (C) C.trail = !!(C.landed && G.dog && G.dog.air);
  let ts = C && (C.jumping || C.falling || C.trail) ? .35 : G.focusOn ? .45 : 1;
  const slow = updateCine(dt); ts = Math.min(ts, slow);
  if (G.roar) ts = Math.min(G.focusOn ? .14 : ts, updateRoar(dt, G.speed * G.timescale * dt)); G.timescale = ts;
  if (G.focusOn && !G.roar) { G.focus -= 10 * dt; if (G.focus <= 0) { G.focus = 0; setFocus(false); } }
  const t = dt * ts; G.dt = t; G.time += t;
  if (C && C.falling) return updateFall(t);
  G.speed = Math.min(speedCap(), G.speed + .25 * t);
  let v = G.speed; if (G.flight > 0) v = G.speed + 6;
  if (C && (C.jumping || C.trail)) v = C.jump / 1.47;
  const step = v * t;
  G.dist += step; G.score += step;
  const bend = C ? 0 : clamp(Math.sin(G.dist / 55) * 1.6, -1, 1) * (bridgeNear(30, 30) ? 0 : 1);
  G.bend += (bend - G.bend) * Math.min(1, t * .8);
  G.ph += t * (G.ride ? 11 + v * .12 : TAU * (1.85 + Math.min(v - 12, 24) * .018));
  G.safe = Math.max(0, G.safe - t); G.slide = Math.max(0, G.slide - t); G.fireCool -= t;
  if (G.anim && (G.anim.t += t) > .4) G.anim = null;
  updateBuddy(t, step);
  /* rider height */
  G.x += (G.lane * LANE - G.x) * Math.min(1, t * 16);
  if (C && C.jumping) {
    C.t += t; const p = clamp((C.from - C.d) / C.jump, 0, 1); G.y = C.y0 * (1 - p) + Math.sin(PI * p) * C.peak; G.vy = Math.cos(PI * p) * 7;
    if (p >= 1) { C.jumping = false; C.landed = true; C.trail = !!(G.dog && G.dog.air); G.y = 0; G.vy = 0; G.safe = 2; G.crossDone = G.nextArch.score; Sound.play('thud'); for (let i = 0; i < 12; i++) effect(puff(), G.x + rand(-1, 1), .2, rand(-1, 1), rand(-2, 2), rand(0, 1), 0, .7, 3); }
  } else if (G.flight > 0) {
    G.y += (3.2 - G.y) * Math.min(1, t * 4);
    if (!C || C.d > 40) G.flight -= t;
    if (G.flight <= 0) endFlight();
  } else {
    const floor = riseAt(0, G.x);
    if (G.y > floor || G.vy > 0) { G.vy -= 22 * t; G.y += G.vy * t; if (G.y <= floor) { G.y = floor; G.vy = 0; } } else G.y = floor;
  }
  if (G.ride && !(C && (C.jumping || (!C.landed && C.d < 200)))) { G.rideT -= t; if (G.rideT <= 0) { if (G.ride === 'horse') Sound.play('neigh'); endRide(); G.safe = Math.max(G.safe, 1); if (G.buddy) G.safe = 2.5; } }

  updateStreet(); updateSpawns(t, step); updateCrossing(t, step); updateBandits(t, step); updateBeast(t, step); updateShots(t, step);
  updateObjects(t, step); updateDog(t, step); updateEffects(t, step);
  /* ride effects */
  const grounded = G.y < .05;
  if (G.ride === 'bike' && Math.random() < t * 12) effect(exhaustMesh(), G.x + .22, G.y + .25, 1.2, rand(-.1, .2), rand(.1, .4), 1.2, .35, 1.6);
  if (G.ride && grounded && Math.random() < t * 30) effect(puff(G.ride === 'bike' ? '#cfcac0' : '#e3c08a'), G.x + rand(-.3, .3), .15, .8, 0, rand(.2, .8), 0, .5, 2);
  if (G.ride === 'horse' && grounded && Math.random() < t * 14) effect(markMesh(G.ride), G.x, .025, .5, 0, 0, 0, 1, 0);
  if (G.flight > 0 && !(C && C.jumping) && Math.random() < t * 40) effect(puff('#d9d5cc'), G.x + rand(-.2, .2), G.y + .3, 1.4, 0, 0, 2, .6, 3);
  const floor = riseAt(0, G.x);
  if (G.slide > 0 && !G.ride && G.flight <= 0 && G.y - floor < .05 && !(C && C.jumping)) slideDust(t, floor);
  /* in the saddle: the horse neighs on mounting, now and then on the way, and when its time is up */
  if (G.ride !== 'horse') { G.yee = rand(2.8, 4); G.nei = rand(5.5, 7); }
  else if (who.startsWith('cow') && !(C && !(C.landed && !C.trail) && (C.jumping || C.falling || C.trail || C.d < 30)) && (G.yee = (G.yee || 3) - t) <= 0) { G.yee = rand(7, 13); G.nei = Math.max(G.nei || 0, 2.2); Sound.play(who === 'cowgirl' ? 'yeehaw_f' : 'yeehaw'); }
  if (G.ride === 'horse' && !(C && !(C.landed && !C.trail) && (C.jumping || C.falling || C.trail || C.d < 30)) && G.rideT > 3 && (G.nei = (G.nei || 6) - t) <= 0) { G.nei = rand(6, 9); G.yee = Math.max(G.yee || 0, 2.4); Sound.play('neigh'); }
  Sound.loop('gallop', G.ride === 'horse' && grounded, .34, () => Sound.play('gallop'), t);
  /* one footfall for every half stride */
  const stride = Math.floor(G.ph / PI);
  if (!G.ride && G.flight <= 0 && grounded && G.slide <= 0 && !(C && C.jumping) && stride !== G.stride) Sound.play('foot');
  G.stride = stride;
}
function updateFall(t) {
  const C = G.cross; C.t += t;
  updateEffects(t, 0);
  if (C.variant === 'train') { if (!C.hit) { C.hit = 1; burst(G.x, 1, -2, '#e8d2a8', 14, 5); } }
  else if (!C.hit) {
    C.vy -= 24 * t; G.y += C.vy * t;
    const d = 4; C.fz = Math.min(d, (C.fz || 0) + t * 7);
    if (G.y <= -C.depth) { G.y = -C.depth; C.hit = C.t; const wet = C.variant === 'river' || C.variant === 'pond'; Sound.play(wet ? 'splash' : 'thud'); for (let i = 0; i < 18; i++) effect(wet ? spark('#a8dcf0') : puff('#c8704a'), G.x + rand(-1, 1), G.y + .3, -C.fz, rand(-3, 3), rand(1, 6), rand(-3, 3), .9, 1, false); }
  }
  if ((C.variant === 'train' && C.t > .6) || (C.hit && C.variant !== 'train' && C.t - C.hit > .25)) { G.mode = 'dying'; G.deadT = .1; G.cause = 'fall'; }
}
function updateObjects(t, step) {
  for (const o of objs) {
    if (o.dead) continue;
    o.prev = o.d; o.d -= step + (o.speed || 0) * t;
    if (o.d < -14 - (o.kind === 'bridge' ? 24 : 0)) { remove(o); continue; }
    let x = o.lane * LANE, y = o.y;
    if (o.bird) y = G.flight > 0 && o.sound !== 'hawk' ? G.y + .7 : o.y;
    if (o.crossing) {
      const c = o.crossing;
      if (o.d < 48) { if (!c.go) { c.go = true; Sound.play(CRITTERS[o.type].sound); } const target = c.small ? c.dir * 3 : c.target; if (c.dir * (target - o.lane) > 0) o.lane += c.dir * t * (c.small ? 1.6 : 2.6); else c.stopped = true; }
      const phase = c.stopped ? 0 : G.time * 14, a = o.mesh.children[0];
      if (o.horse) poseHorse(o.horse, c.stopped ? 'idle' : 'run', G.time * 11);
      else { animalStep(a, phase, c.stopped ? 0 : .7); if (!c.stopped) y = Math.abs(Math.sin(G.time * (o.type === 'rabbit' ? 9 : 12))) * (o.type === 'rabbit' ? .25 : .05); }
      x = o.lane * LANE;
    }
    if (o.bird) { flap(o.mesh, G.time); if (!o.called && o.d < 45) { o.called = true; Sound.play(o.sound); } }
    if (o.kind === 'pickup') { y = o.y + (o.y ? Math.sin(G.time * 5 + o.d * .4) * .1 : 0) + riseAt(o.d, o.lane * LANE); if (o.type === 'coin' || o.type === 'diamond') o.mesh.rotation.y = G.time * 4; else if (o.type !== 'bike' && o.type !== 'horse') { o.mesh.children[0].rotation.y = G.time * (o.type === 'milk' ? 3 : 2); if (o.type === 'milk') o.mesh.children[0].rotation.z = .5; } else if (o.type === 'bike') o.mesh.children[0].rotation.y = G.time * 1.3; }
    const u = o.mesh.userData;
    if (u.pole) updatePole(o, t);
    if (u.fall) updateRockfall(o, t);
    if (u.frame) { u.frame.position.x = -o.lane * LANE; o.mesh.rotation.y = -Math.atan2(curveX(o.d + 3) - curveX(o.d - 3), 6); if (o.duck) u.lift(G.ride ? .85 : 0); }   /* boards hang higher for riders, who still have to duck */
    o.mesh.position.set(x + curveX(o.d), y, -o.d);
    if (o.kind === 'bridge') { o.mesh.position.x = 0; u.bend(o.d, G.dist); }   /* bent vertex by vertex, like the road */
    o.mesh.visible = !(o.kind !== 'pickup' && inGap(o.d, 6));
    if (o.kind === 'overpass') { updateOverpass(o); continue; }
    /* lane-based collision: the object crosses the runner's depth */
    const half = o.long || .4;
    if (o.done || o.prev < -half || o.d > half) continue;
    const near = o.lanes ? Math.min(...o.lanes.map(l => Math.abs(l - G.x / LANE))) : Math.abs(o.lane - G.x / LANE);
    if (o.kind === 'pickup') { if (near < .6 && !(o.type === 'diamond' && o.d > .4)) collect(o); }
    else if (o.kind === 'arch') { o.done = true; passArch(o); }
    else if (o.kind === 'bullet') { if (near < .5 && G.y < .7 && damage('bullet')) remove(o); }
    else if (o.kind === 'board') { if (near < .55 && G.ride && G.slide <= 0 && damage('board')) remove(o); }
    else if (o.kind === 'obstacle' && near < .55) {
      const hit = G.flight > 0 ? o.bird && o.sound !== 'hawk' : o.bird ? G.slide <= 0 && G.y < (o.swoop ? 2.6 : 1.3) : o.duck ? !(G.slide > 0 && G.y < .35) : G.y < o.h;
      if (hit && G.flight > 0 && o.bird) { endFlight(); G.safe = 1.5; burst(G.x, 3.2, 0, '#e8d2a8', 14, 5); Sound.play('crash'); remove(o); }
      else if (hit && damage(o.type)) { o.done = true; if (o.type !== 'gap') destroy(o); }
    }
  }
  objs = objs.filter(o => !o.dead);
}
function collect(o) {
  const t = o.type;
  if (t === 'coin') { G.coins++; G.score += 10; Sound.play('coin'); }
  else if (t === 'diamond') { G.diamonds++; G.score += 100; Sound.play('chime'); }
  else if (t === 'coffee' || t === 'milk' || t === 'egg') { G.focus = Math.min(100, G.focus + 25); Sound.play('chime'); }
  else if (AMMO[t]) { giveWeapon(t, o.ammo); Sound.play('chime'); }
  else if (t === 'rocket') startFlight();
  else if (t === 'bike' || t === 'horse') { if (G.flight > 0 || (G.buddy && G.buddy.phase !== 'out')) return void remove(o); startRide(t); if (t === 'bike') { const hue = o.mesh.children[0].userData.hue; bike.children[0].geometry = bikeBody(hue); bike.userData.hue = hue; } }
  if (t !== 'horse' && t !== 'bike') burst(o.mesh.position.x, o.y + (G.flight > 0 ? 0 : G.y * .3), 0, t === 'diamond' ? '#8ff6ff' : '#ffe680', 5, 3);
  remove(o);
}
