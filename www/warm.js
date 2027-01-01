'use strict';
/* Everything is made behind the loading screen. A model, a sign's picture or a shader that is first made
   while the game is running holds that frame up, which shows as a drop in the frame rate. */
/* each entry is a way of asking for something; asking several times with spread-out luck turns up every variant */
function warmList() {
  const sides = [-1, 1], n = k => [...Array(k).keys()], list = [];
  const add = (...f) => list.push(...f);
  SHOPS.forEach((s, i) => add(() => shop(i)));
  [...PLACES, ...FARMS, ...Object.values(HOMES), ...Object.values(RUINS), ...Object.values(RELICS)].forEach(f => add(() => f()));
  NATURE.forEach((make, i) => add(() => tprop('nature' + i, make)));
  add(grove, pen, verge, boundary, roadCart, () => poster(who), linePole, standingTree, cottonwood, miningCamp, lumberYard, coffin, bigSkull, hornSkull, buffSkull, skeleton, coil, wreckBike);
  for (const side of sides) {
    for (const low of [true, false]) add(() => breakPole(side, low), () => breakTree(side, low));
    add(() => cottonVerge(side), () => bootVerge(side), () => woodItem(side, 50), () => forestVerge(side, 50));
    for (const k of [1, 2, 3]) add(() => leanTree(side, k));
    for (const slot of ['mid', 'far']) add(() => villageItem(side, slot, 50));
    for (const which of ['near', 'far']) for (const v of n(5)) add(() => creekShore(which, side, v));
    for (const kind of ['canyon', 'creek', 'apache']) add(() => overpass(kind, side, 0, side));
    add(() => rockfallMesh('column', side, side), () => rockfallMesh('boulder', side, 0));
  }
  for (const [name] of STREETS) for (const style of [0, 1]) add(() => arch(name, style));
  for (const i of n(3)) add(() => mesa(i), () => butte(i), () => spire(i % 2), () => farCrag(i % 2), () => fluffCloud(i), () => sandPiece(i), () => litterPiece('c', i), () => litterPiece('b', i));
  for (const i of n(6)) add(() => scrub(i));
  for (const i of n(4)) add(() => growth(i));
  for (const k of ['eagle', 'hawk', 'vulture']) add(() => bird(k));
  for (const k in ANIMAL) add(() => ANIMAL[k]());
  for (const k of new Set([...Object.keys(OBST), ...Object.keys(EXTRA_OBST)])) for (const lane of [-1, 0, 1]) if (EXTRA_OBST[k] || CREEK_OBST[k] || k === 'beam' || k === 'board' || PROPS['o_' + k]) add(() => obstacleMesh(k, lane));
  for (const t of ['coin', 'diamond', 'coffee', 'milk', 'egg', 'rocket', ...Object.keys(AMMO)]) add(() => pickupMesh(t));
  add(halo, rocketPack, flame, shadowMesh, track, railPiece, trainMesh, () => bikeMesh(), arrowMesh, quiverMesh, leaderMark, () => bowMesh(true), () => bowMesh(false), bagMesh, stoneHouse, exhaustMesh, () => markMesh('bike'), () => markMesh('horse'), () => fleck('#ffd23f'));
  for (const c of ['#e8d2a8', '#d9d5cc', '#d6b384', '#e3c08a', '#cfcac0', '#dba56e', '#d9a06a', '#c8704a', '#5a4a40', '#8ff6ff', '#c89a66', '#ff6a1e', '#ffc629', '#ffe680', '#ff3a1e', '#a8dcf0']) add(() => puff(c), () => spark(c));
  for (const i of n(3)) add(() => tprop('splinter' + i, b => b.use('plankv').box(0, 0, 0, [.14, .5, .22][i], .09, [.55, .12, .22][i], ['#9a6a3c', '#7a4a2a', '#b08050'][i])));
  for (const steel of [0, 1]) add(() => bridge(steel, roadMesh.material.map, ground[0].material.map, 0));
  for (const name in RAW) add(() => new Actor(name).mesh);
  for (const [model, dye] of APACHE_GANG) add(() => new Actor(model + ':' + dye).mesh);
  for (const hue of n(BIKE_PAINT.length)) add(() => bikeMesh(hue));
  for (const v of n(4)) add(() => tprop('ap_tipi' + v, b => tipiModel(b, v)));
  add(firePit, spit, well, hideRack);
  add(() => villagers(true), () => villagers(false), herd);
  for (const kind of Object.keys(CROSSNAME)) add(() => kind === 'train' ? null : gorge(kind));
  return list;
}
const WARM = { done: 0, failed: [] };
async function warmUp(say) {
  const list = warmList(), made = new Map(), real = Math.random, tribe = G.tribe;
  const pause = () => new Promise(ok => setTimeout(ok, 0));
  let last = performance.now();
  const breathe = async part => { if (performance.now() - last > 80) { say(part); await pause(); last = performance.now(); } };
  const keep = x => { const m = x && (x.m || x); if (m && m.traverse) m.traverse(o => { if (o.isMesh) made.set(o.geometry.uuid + o.material.uuid, o); }); };
  for (let i = 0; i < list.length; i++) {
    for (let k = 0; k < 14; k++) {
      let calls = 0;
      Math.random = () => calls++ ? (k * .381966 + calls * .618034) % 1 : (k + .5) / 14;
      G.tribe = { a: -1e9, b: 1e9 };
      try { keep(list[i]()); } catch (e) { WARM.failed.push(i + ': ' + e.message); break; } finally { Math.random = real; G.tribe = tribe; }
    }
    await breathe(.7 * i / list.length);
  }
  /* the pictures on the hanging boards and posters */
  const sizes = [[1.42, .68], [1.84, .52], [1.44, .74], [1.45, 1.7]], kinds = Object.keys(ADS);
  for (const [w, h] of sizes) {
    for (const kind of kinds) for (const [street] of kind === 'street' ? STREETS : [['']]) { keep(new THREE.Mesh(signGeo(w, h), adMat(kind, kind === 'street' ? street.toUpperCase() : ADS[kind][0], w, h))); await breathe(.75); }
  }
  /* the ground that is laid as the runner goes */
  if (!canyonParts) canyonParts = canyonMeshes();
  if (!creekParts) creekParts = creekMeshes();
  if (!FOREST) forestInit();
  if (!DUNES) duneInit();
  const sheets = [canyonParts.mesh, ...creekParts.all, FOREST.floor, FOREST.mud, DUNES.mesh];
  /* one quiet drawing of each hands it to the graphics chip and builds its shader */
  const all = [...made.values()];
  for (let i = 0; i < all.length; i += 40) {
    const stage = new THREE.Group();
    for (const o of all.slice(i, i + 40)) { o.frustumCulled = false; o.visible = true; o.position.set(0, 0, 0); o.scale.set(.01, .01, .01); stage.add(o); }
    stage.position.set(0, 1, -8); scene.add(stage);
    const shown = sheets.map(m => m.visible);
    for (const m of sheets) m.visible = true;
    renderer.render(scene, camera);
    scene.remove(stage); sheets.forEach((m, j) => { m.visible = shown[j]; });
    say(.75 + .25 * i / all.length); await pause();
  }
  WARM.done = all.length;
}
