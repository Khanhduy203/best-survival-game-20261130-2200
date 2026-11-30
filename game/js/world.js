// world.js — island generation and world state for Emberfall Isle.
// One seeded island: grass, pine forest, rock outcrops, berry bushes and a
// freshwater pond, ringed by sand and sea. Resources are objects with hit
// points so chopping/mining/picking reads instantly.

const TILE = 36;
const WORLD_W = 64;
const WORLD_H = 40;

function generateWorld(seed) {
  const rng = makeRng(seed);
  const tiles = [];
  for (let y = 0; y < WORLD_H; y++) {
    const row = [];
    for (let x = 0; x < WORLD_W; x++) {
      let t = 'grass';
      if (x < 2 || y < 2 || x >= WORLD_W - 2 || y >= WORLD_H - 2) t = 'sand';
      if (x < 1 || y < 1 || x >= WORLD_W - 1 || y >= WORLD_H - 1) t = 'sea';
      row.push({ type: t, shade: rng.next() });
    }
    tiles.push(row);
  }

  // Freshwater pond, upper-left quadrant.
  const pond = { cx: 15, cy: 9, rx: 7, ry: 5 };
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      const dx = (x - pond.cx) / pond.rx, dy = (y - pond.cy) / pond.ry;
      if (dx * dx + dy * dy < 1 && tiles[y][x].type === 'grass') tiles[y][x].type = 'water';
    }
  }

  const trees = [];
  const rocks = [];
  const bushes = [];
  function farFromSpawn(x, y) { return distance(x, y, WORLD_W / 2, WORLD_H / 2) > 5; }
  function scatter(count, place) {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 40) {
      const x = rng.int(3, WORLD_W - 4), y = rng.int(3, WORLD_H - 4);
      if (tiles[y][x].type !== 'grass' || !farFromSpawn(x, y)) continue;
      if (trees.some(function (t) { return t.x === x && t.y === y; })) continue;
      if (rocks.some(function (r) { return r.x === x && r.y === y; })) continue;
      if (bushes.some(function (b) { return b.x === x && b.y === y; })) continue;
      place(x, y);
      placed++;
    }
  }
  scatter(70, function (x, y) { trees.push({ x: x, y: y, hits: 3, sway: rng.next() * 6.28 }); });
  scatter(34, function (x, y) { rocks.push({ x: x, y: y, hits: 2, size: rng.range(0.7, 1.15) }); });
  scatter(26, function (x, y) { bushes.push({ x: x, y: y, berries: 3, regrow: 0 }); });

  return {
    seed: seed,
    tiles: tiles,
    pond: pond,
    trees: trees,
    rocks: rocks,
    bushes: bushes,
    campfires: [],
    walls: [],
    signalFire: null,
    rain: []
  };
}

function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return { type: 'sea', shade: 0 };
  return world.tiles[ty][tx];
}

function isWalkable(world, px, py) {
  const t = tileAt(world, px, py).type;
  if (t === 'sea' || t === 'water') return false;
  for (const w of world.walls) {
    if (Math.abs(w.x * TILE + TILE / 2 - px) < TILE * 0.6 && Math.abs(w.y * TILE + TILE / 2 - py) < TILE * 0.6) return false;
  }
  return true;
}

function nearestResource(world, px, py, range) {
  let best = null, bestD = range;
  function consider(kind, obj, ox, oy) {
    const d = distance(px, py, ox, oy);
    if (d < bestD) { bestD = d; best = { kind: kind, obj: obj, x: ox, y: oy, d: d }; }
  }
  for (const t of world.trees) consider('tree', t, t.x * TILE + TILE / 2, t.y * TILE + TILE / 2);
  for (const r of world.rocks) consider('rock', r, r.x * TILE + TILE / 2, r.y * TILE + TILE / 2);
  for (const b of world.bushes) if (b.berries > 0) consider('bush', b, b.x * TILE + TILE / 2, b.y * TILE + TILE / 2);
  const pond = world.pond;
  const pcx = pond.cx * TILE + TILE / 2, pcy = pond.cy * TILE + TILE / 2;
  if (distance(px, py, pcx, pcy) < pond.rx * TILE + range) {
    const d = distance(px, py, pcx, pcy) - pond.rx * TILE * 0.8;
    if (d < bestD) { bestD = d; best = { kind: 'water', obj: pond, x: pcx, y: pcy, d: Math.max(0, d) }; }
  }
  return best;
}

function updateWorld(world, dt, day) {
  // Berry bushes regrow one berry per day.
  for (const b of world.bushes) {
    if (b.berries < 3 && b.regrow <= day) { b.berries++; b.regrow = day + 1; }
  }
  // Rain comes and goes; it is cosmetic and waters nothing.
  if (world.rain.length < 40 && Math.random() < dt * 0.06) {
    world.rain.push({ x: Math.random() * 1280, y: -10, speed: 420 + Math.random() * 120 });
  }
  for (let i = world.rain.length - 1; i >= 0; i--) {
    const drop = world.rain[i];
    drop.y += drop.speed * dt; drop.x -= drop.speed * dt * 0.25;
    if (drop.y > 730) world.rain.splice(i, 1);
  }
}
