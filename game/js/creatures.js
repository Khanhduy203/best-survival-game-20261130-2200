// creatures.js — hostile wildlife for Emberfall Isle.
// Shadewolves hunt at night in packs and chase the player; thornboars roam by
// day, charge when approached, and drop meat when beaten. Both are blocked
// by walls and by water.

const CREATURE_TYPES = {
  wolf: { name: 'Shadewolf', hp: 20, speed: 118, damage: 9, range: 26, color: '#2b2f45', eye: '#ff5340', score: 1 },
  boar: { name: 'Thornboar', hp: 30, speed: 82, damage: 6, range: 30, color: '#5a3a28', eye: '#ffd97a', score: 1 }
};

function spawnCreature(world, type, rng, nearX, nearY) {
  let x, y, tries = 0;
  do {
    if (nearX !== undefined && rng.chance(0.7)) {
      const a = rng.range(0, Math.PI * 2), r = rng.range(260, 420);
      x = nearX + Math.cos(a) * r; y = nearY + Math.sin(a) * r;
    } else {
      const edge = rng.int(0, 3);
      if (edge === 0) { x = rng.range(100, WORLD_W * TILE - 100); y = 100; }
      else if (edge === 1) { x = rng.range(100, WORLD_W * TILE - 100); y = WORLD_H * TILE - 100; }
      else if (edge === 2) { x = 100; y = rng.range(100, WORLD_H * TILE - 100); }
      else { x = WORLD_W * TILE - 100; y = rng.range(100, WORLD_H * TILE - 100); }
    }
    tries++;
  } while (!isWalkable(world, x, y) && tries < 20);
  const base = CREATURE_TYPES[type];
  return {
    type: type, name: base.name, x: x, y: y,
    hp: base.hp, maxHp: base.hp, speed: base.speed,
    damage: base.damage, range: base.range,
    color: base.color, eye: base.eye,
    attackCooldown: 0, hitFlash: 0, wanderAngle: rng.range(0, Math.PI * 2),
    chargeCooldown: 0, state: 'wander', targetX: x, targetY: y
  };
}

function spawnNightPack(game) {
  const count = Math.min(1 + game.day, 5);
  for (let i = 0; i < count; i++) {
    game.creatures.push(spawnCreature(game.world, 'wolf', game.rng, game.player.x, game.player.y));
  }
  return count;
}

function spawnDayBoars(game) {
  let count = 0;
  while (game.creatures.filter(function (c) { return c.type === 'boar'; }).length < 3 && count < 2) {
    game.creatures.push(spawnCreature(game.world, 'boar', game.rng));
    count++;
  }
  return count;
}

function updateCreatures(game, dt) {
  const p = game.player;
  for (let i = game.creatures.length - 1; i >= 0; i--) {
    const c = game.creatures[i];
    c.attackCooldown = Math.max(0, c.attackCooldown - dt);
    c.hitFlash = Math.max(0, c.hitFlash - dt);
    c.chargeCooldown = Math.max(0, c.chargeCooldown - dt);
    const d = distance(c.x, c.y, p.x, p.y);
    const isNight = game.darkness > 0.45;

    let moveX = 0, moveY = 0, speed = c.speed;
    if (c.type === 'wolf') {
      if (d < 560 || isNight) { // wolves hunt at night and when close by day
        moveX = (p.x - c.x) / (d || 1); moveY = (p.y - c.y) / (d || 1);
        c.state = 'hunt';
      } else {
        c.wanderAngle += (Math.random() - 0.5) * dt * 2;
        moveX = Math.cos(c.wanderAngle); moveY = Math.sin(c.wanderAngle);
        speed *= 0.35; c.state = 'wander';
      }
    } else { // boar
      if (d < 150) {
        moveX = (p.x - c.x) / (d || 1); moveY = (p.y - c.y) / (d || 1);
        if (c.chargeCooldown <= 0) { speed *= 1.9; c.chargeCooldown = 4; SoundFX.play('boar'); }
        c.state = 'charge';
      } else if (d < 300) {
        moveX = (p.x - c.x) / (d || 1); moveY = (p.y - c.y) / (d || 1);
        speed *= 0.5; c.state = 'stalk';
      } else {
        c.wanderAngle += (Math.random() - 0.5) * dt * 1.5;
        moveX = Math.cos(c.wanderAngle); moveY = Math.sin(c.wanderAngle);
        speed *= 0.3; c.state = 'wander';
      }
    }

    const nx = c.x + moveX * speed * dt;
    const ny = c.y + moveY * speed * dt;
    if (isWalkable(game.world, nx, c.y)) c.x = nx;
    if (isWalkable(game.world, c.x, ny)) c.y = ny;
    c.x = clamp(c.x, 40, WORLD_W * TILE - 40);
    c.y = clamp(c.y, 40, WORLD_H * TILE - 40);

    if (d < c.range + 14 && c.attackCooldown <= 0 && game.state === 'playing') {
      c.attackCooldown = 1.1;
      damagePlayer(game, c.damage, c.name);
    }
    if (c.hp <= 0) {
      game.creatures.splice(i, 1);
      game.stats.kills++;
      if (c.type === 'boar') {
        p.inv.meat += 2;
        addLog(game, 'You beat the thornboar! +2 meat.');
      } else {
        addLog(game, 'Shadewolf driven off!');
      }
      SoundFX.play('hit');
    }
  }
}

function damagePlayer(game, amount, source) {
  const p = game.player;
  if (game.state !== 'playing') return;
  p.health -= amount;
  p.hurtFlash = 0.35;
  addLog(game, source + ' hits you for ' + amount + '!');
  SoundFX.play('hurt');
  if (p.health <= 0) {
    p.health = 0;
    endGame(game, false, 'Slain by a ' + source.toLowerCase() + ' on day ' + game.day + '.');
  }
}
