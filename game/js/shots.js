// shots.js — deterministic staged states for screenshots.
// ?shot=start  day 1 morning, fresh survivor near trees and berries.
// ?shot=play   day 2 midday, stocked inventory, a built campfire, a wolf near.
// ?shot=end    night of day 3, three shadewolves closing in, low health.
// &seed=N picks the island (default 1). Staged states never touch the title
// screen, so a screenshot always shows the game itself.

function applyShotParam(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const p = game.player;
  game.state = 'playing';
  showScreen(null);
  if (shot === 'start') {
    game.day = 1;
    game.timeOfDay = 0.12;
    p.x = WORLD_W * TILE / 2; p.y = WORLD_H * TILE / 2;
    p.inv = { wood: 2, stone: 1, berry: 1, meat: 0 };
    game.world.campfires.push({ x: p.x + 60, y: p.y + 90, lit: true });
    addLog(game, 'Washed up on Emberfall Isle. Gather wood and stone before dark.');
  } else if (shot === 'play') {
    game.day = 2;
    game.timeOfDay = 0.3;
    p.inv = { wood: 14, stone: 9, berry: 6, meat: 2 };
    p.hasAxe = true;
    p.health = 82; p.hunger = 74; p.thirst = 68;
    game.world.campfires.push({ x: p.x + 70, y: p.y + 80, lit: true });
    game.world.walls.push({ x: Math.floor((p.x + 90) / TILE), y: Math.floor((p.y - 60) / TILE) });
    game.creatures.push(spawnCreature(game.world, 'wolf', game.rng, p.x + 120, p.y - 40));
    game.creatures.push(spawnCreature(game.world, 'boar', game.rng, p.x - 260, p.y + 120));
    addLog(game, 'Day 2: campfire built, axe crafted. Something moves in the pines...');
  } else if (shot === 'end') {
    game.day = 3;
    game.timeOfDay = 0.85;
    game.darkness = 0.72;
    p.inv = { wood: 6, stone: 4, berry: 2, meat: 1 };
    p.hasAxe = true;
    p.health = 34; p.hunger = 41; p.thirst = 38;
    game.world.campfires.push({ x: p.x + 60, y: p.y + 70, lit: true });
    game.world.signalFire = { x: p.x - 150, y: p.y + 100, lit: false };
    for (let i = 0; i < 3; i++) {
      game.creatures.push(spawnCreature(game.world, 'wolf', game.rng, p.x, p.y));
    }
    // Fan the pack out around the survivor so each wolf reads on screen
    // instead of stacking on top of the player while they close in.
    const packSpots = [[190, -70], [-210, 50], [110, 160]];
    game.creatures.forEach(function (c, i) {
      c.x = p.x + packSpots[i][0];
      c.y = p.y + packSpots[i][1];
    });
    addLog(game, 'Night 3: the shadewolves hunt in packs. Hold the firelight!');
  }
  game.elapsed = game.timeOfDay * 150;
  updateHUD(game);
  return true;
}
