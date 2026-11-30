// player.js — the survivor: movement, gathering, crafting and eating.
// Gathering spends nothing but time; crafting spends resources to answer a
// danger (fire heals, walls block, the signal fire wins).

const RECIPES = [
  { id: 'campfire', key: '1', name: '🔥 Campfire', cost: { wood: 5, stone: 3 }, desc: 'Heals nearby, lights the night, cooks meat' },
  { id: 'axe', key: '2', name: '🪓 Wooden Axe', cost: { wood: 3, stone: 2 }, desc: 'Chop faster, hit harder (one per survivor)' },
  { id: 'wall', key: '3', name: '🧱 Log Wall', cost: { wood: 2 }, desc: 'Blocks wolves. Place it between you and them' },
  { id: 'stew', key: '4', name: '🍲 Berry Stew', cost: { berry: 3 }, desc: 'Cooked meal: +45 hunger (needs a campfire nearby)' },
  { id: 'signal', key: '5', name: '📡 Signal Fire', cost: { wood: 10, stone: 5 }, desc: 'Light it and a passing ship rescues you — WIN' }
];

function createPlayer() {
  return {
    x: WORLD_W * TILE / 2, y: WORLD_H * TILE / 2,
    speed: 185, radius: 14,
    health: 100, hunger: 100, thirst: 100,
    inv: { wood: 0, stone: 0, berry: 0, meat: 0 },
    hasAxe: false,
    facing: 0, moving: false,
    attackCooldown: 0, gatherCooldown: 0, hurtFlash: 0,
    swing: 0
  };
}

function canAfford(inv, cost) {
  for (const k in cost) if ((inv[k] || 0) < cost[k]) return false;
  return true;
}

function payCost(inv, cost) {
  for (const k in cost) inv[k] -= cost[k];
}

function craftRecipe(game, recipeId) {
  const p = game.player;
  const recipe = RECIPES.find(function (r) { return r.id === recipeId; });
  if (!recipe || game.state !== 'playing') return false;
  if (!canAfford(p.inv, recipe.cost)) {
    addLog(game, 'Not enough resources for ' + recipe.name + '.');
    return false;
  }
  if (recipeId === 'axe') {
    if (p.hasAxe) { addLog(game, 'You already carry an axe.'); return false; }
    payCost(p.inv, recipe.cost);
    p.hasAxe = true;
    addLog(game, 'Crafted a wooden axe! Chopping is faster now.');
  } else if (recipeId === 'campfire') {
    payCost(p.inv, recipe.cost);
    game.world.campfires.push({ x: p.x, y: p.y + 30, lit: true });
    addLog(game, 'Campfire built! Rest near it to heal.');
    SoundFX.play('fire');
  } else if (recipeId === 'wall') {
    payCost(p.inv, recipe.cost);
    const wx = Math.floor((p.x + Math.cos(p.facing) * 44) / TILE);
    const wy = Math.floor((p.y + Math.sin(p.facing) * 44) / TILE);
    if (tileAt(game.world, wx * TILE + 18, wy * TILE + 18).type === 'grass' && !game.world.walls.some(function (w) { return w.x === wx && w.y === wy; })) {
      game.world.walls.push({ x: wx, y: wy });
      addLog(game, 'Log wall raised.');
    } else {
      p.inv.wood += 2; // refund: no room for a wall here
      addLog(game, 'No room for a wall there — wood refunded.');
      return false;
    }
  } else if (recipeId === 'stew') {
    const nearFire = game.world.campfires.some(function (f) { return distance(p.x, p.y, f.x, f.y) < 120; });
    if (!nearFire) { addLog(game, 'Berry stew needs a campfire nearby.'); return false; }
    payCost(p.inv, recipe.cost);
    p.hunger = clamp(p.hunger + 45, 0, 100);
    addLog(game, 'Berry stew! +45 hunger.');
    SoundFX.play('eat');
  } else if (recipeId === 'signal') {
    if (game.world.signalFire) { addLog(game, 'The signal fire already stands. Light it!'); return false; }
    payCost(p.inv, recipe.cost);
    game.world.signalFire = { x: p.x, y: p.y + 40, lit: false };
    addLog(game, 'Signal fire built! Press E beside it to light it and escape.');
    SoundFX.play('craft');
  }
  game.stats.crafted++;
  if (recipeId !== 'campfire' && recipeId !== 'signal') SoundFX.play('craft');
  return true;
}

function gatherNearest(game) {
  const p = game.player;
  if (p.gatherCooldown > 0) return;
  const res = nearestResource(game.world, p.x, p.y, 62);
  // Attack a creature first if one is in range and closer than any resource.
  let creature = null, cd = 62;
  for (const c of game.creatures) {
    const d = distance(p.x, p.y, c.x, c.y);
    if (d < cd) { cd = d; creature = c; }
  }
  p.swing = 0.25;
  if (creature && (!res || cd < res.d + 10)) {
    p.attackCooldown = 0.45;
    p.gatherCooldown = 0.35;
    const dmg = p.hasAxe ? 18 : 10;
    creature.hp -= dmg;
    creature.hitFlash = 0.2;
    creature.x += Math.cos(angleTo(p.x, p.y, creature.x, creature.y)) * 14;
    creature.y += Math.sin(angleTo(p.x, p.y, creature.x, creature.y)) * 14;
    addLog(game, 'You hit the ' + creature.name + ' for ' + dmg + '!');
    SoundFX.play('hit');
    return;
  }
  if (!res) return;
  p.gatherCooldown = p.hasAxe ? 0.22 : 0.35;
  if (res.kind === 'tree') {
    res.obj.hits--;
    p.inv.wood++;
    game.stats.gathered++;
    addLog(game, 'Chopped wood. (' + p.inv.wood + ' wood)');
    SoundFX.play('chop');
    if (res.obj.hits <= 0) {
      game.world.trees.splice(game.world.trees.indexOf(res.obj), 1);
      addLog(game, 'The pine falls. Timber!');
    }
  } else if (res.kind === 'rock') {
    res.obj.hits--;
    p.inv.stone++;
    game.stats.gathered++;
    addLog(game, 'Mined stone. (' + p.inv.stone + ' stone)');
    SoundFX.play('chop');
    if (res.obj.hits <= 0) game.world.rocks.splice(game.world.rocks.indexOf(res.obj), 1);
  } else if (res.kind === 'bush') {
    res.obj.berries--;
    p.inv.berry++;
    game.stats.gathered++;
    addLog(game, 'Picked a berry. (' + p.inv.berry + ' berries)');
    SoundFX.play('pickup');
  } else if (res.kind === 'water') {
    p.thirst = clamp(p.thirst + 40, 0, 100);
    addLog(game, 'You drink from the pond. +40 thirst.');
    SoundFX.play('drink');
  }
}

function lightSignalFire(game) {
  const p = game.player;
  const sf = game.world.signalFire;
  if (!sf || sf.lit) return false;
  if (distance(p.x, p.y, sf.x, sf.y) > 70) return false;
  sf.lit = true;
  SoundFX.play('fire');
  addLog(game, 'The signal fire roars! Smoke climbs into the sky...');
  endGame(game, true, 'A passing ship saw your smoke on day ' + game.day + ' and took you home.');
  return true;
}

function eatBerry(game) {
  const p = game.player;
  if (p.inv.berry <= 0) { addLog(game, 'No berries. Pick some from the bushes.'); return; }
  p.inv.berry--;
  p.hunger = clamp(p.hunger + 25, 0, 100);
  addLog(game, 'Ate a berry. +25 hunger.');
  SoundFX.play('eat');
}

function eatMeat(game) {
  const p = game.player;
  if (p.inv.meat <= 0) { addLog(game, 'No meat. Thornboars drop it.'); return; }
  const nearFire = game.world.campfires.some(function (f) { return distance(p.x, p.y, f.x, f.y) < 120; });
  p.inv.meat--;
  if (nearFire) { p.hunger = clamp(p.hunger + 35, 0, 100); addLog(game, 'Cooked meat by the fire. +35 hunger.'); }
  else { p.hunger = clamp(p.hunger + 10, 0, 100); addLog(game, 'Raw meat. +10 hunger — cook it at a fire for more.'); }
  SoundFX.play('eat');
}

function updatePlayer(game, dt, keys) {
  const p = game.player;
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.gatherCooldown = Math.max(0, p.gatherCooldown - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.swing = Math.max(0, p.swing - dt);

  let mx = 0, my = 0;
  if (keys['arrowup'] || keys['w']) my -= 1;
  if (keys['arrowdown'] || keys['s']) my += 1;
  if (keys['arrowleft'] || keys['a']) mx -= 1;
  if (keys['arrowright'] || keys['d']) mx += 1;
  p.moving = (mx !== 0 || my !== 0);
  if (p.moving) {
    const len = Math.sqrt(mx * mx + my * my);
    mx /= len; my /= len;
    p.facing = Math.atan2(my, mx);
    const nx = p.x + mx * p.speed * dt;
    const ny = p.y + my * p.speed * dt;
    if (isWalkable(game.world, nx, p.y)) p.x = nx;
    if (isWalkable(game.world, p.x, ny)) p.y = ny;
    p.x = clamp(p.x, 30, WORLD_W * TILE - 30);
    p.y = clamp(p.y, 30, WORLD_H * TILE - 30);
  }

  // Survival drains: hunger and thirst fall steadily, faster at night.
  const nightFactor = game.darkness > 0.45 ? 1.5 : 1;
  p.hunger -= dt * 0.55 * nightFactor;
  p.thirst -= dt * 0.7 * nightFactor;
  if (p.hunger <= 0) { p.hunger = 0; p.health -= dt * 2.5; addLog(game, 'Starving! Eat something!'); }
  if (p.thirst <= 0) { p.thirst = 0; p.health -= dt * 3; addLog(game, 'Parched! Find the pond!'); }
  if (p.health <= 0) { p.health = 0; endGame(game, false, 'Hunger and thirst wore you down on day ' + game.day + '.'); return; }

  // Campfire warmth: slow healing while close to a lit fire.
  const nearFire = game.world.campfires.some(function (f) { return distance(p.x, p.y, f.x, f.y) < 110; });
  if (nearFire && p.health < 100 && p.hunger > 20) p.health = clamp(p.health + dt * 3, 0, 100);
  else if (p.hunger > 60 && p.thirst > 60 && p.health < 100) p.health = clamp(p.health + dt * 0.8, 0, 100);
}
