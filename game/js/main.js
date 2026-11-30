// main.js — bootstrap, game loop, input and the day/night clock.
// Emberfall Isle: survive 5 days on a seeded island and light a signal fire
// to escape. One full day lasts 150 seconds; nights bring shadewolves.

const DAY_LENGTH = 150; // seconds per full day/night cycle
const WIN_DAY = 5;

const game = {
  state: 'title', // title | playing | paused | over | win
  seed: 1,
  rng: null,
  world: null,
  player: null,
  creatures: [],
  day: 1,
  timeOfDay: 0.08, // 0..1 within the current day
  elapsed: 0,      // total seconds played
  darkness: 0,     // 0 = full day, ~0.72 = deep night
  log: [],
  stats: { gathered: 0, crafted: 0, kills: 0 },
  keys: {},
  nightSpawned: false,
  boarsSpawned: false,
  won: false
};

function newGame(seed) {
  game.seed = seed;
  game.rng = makeRng(seed);
  game.world = generateWorld(seed);
  game.player = createPlayer();
  game.creatures = [];
  game.day = 1;
  game.timeOfDay = 0.08;
  game.elapsed = 0;
  game.darkness = 0;
  game.log = [];
  game.stats = { gathered: 0, crafted: 0, kills: 0 };
  game.nightSpawned = false;
  game.boarsSpawned = false;
  game.won = false;
  game.state = 'playing';
  spawnDayBoars(game);
  addLog(game, 'Washed up on Emberfall Isle. Gather wood and stone before dark.');
  addLog(game, 'Berries feed you. The pond slakes thirst. Fire keeps the wolves off.');
  showScreen(null);
  toggleCraftPanel(game, false);
  updateHUD(game);
}

function endGame(g, won, text) {
  if (g.state === 'over' || g.state === 'win') return;
  g.state = won ? 'win' : 'over';
  g.won = won;
  toggleCraftPanel(g, false);
  showEndScreen(g, won, text);
  SoundFX.play(won ? 'win' : 'lose');
}

function dayPhase(t) {
  if (t < 0.62) return 'day';
  if (t < 0.7) return 'dusk';
  if (t < 0.97) return 'night';
  return 'dawn';
}

function darknessFor(t) {
  if (t < 0.62) return 0;
  if (t < 0.7) return (t - 0.62) / 0.08 * 0.72;
  if (t < 0.97) return 0.72;
  return 0.72 * (1 - (t - 0.97) / 0.03);
}

function updateClock(game, dt) {
  const prevPhase = dayPhase(game.timeOfDay);
  game.elapsed += dt;
  game.timeOfDay += dt / DAY_LENGTH;
  if (game.timeOfDay >= 1) {
    game.timeOfDay -= 1;
    game.day++;
    game.nightSpawned = false;
    game.boarsSpawned = false;
    if (game.day > WIN_DAY) {
      endGame(game, true, 'You survived all 5 days on Emberfall Isle. At dawn, a fishing boat spotted your camp.');
      return;
    }
    addLog(game, 'Dawn of day ' + game.day + '. You survived another night.');
    SoundFX.play('dawn');
  }
  const phase = dayPhase(game.timeOfDay);
  if (phase !== prevPhase) {
    if (phase === 'night' && !game.nightSpawned) {
      game.nightSpawned = true;
      const n = spawnNightPack(game);
      addLog(game, 'Night falls. ' + n + ' shadewolves prowl the dark...');
      SoundFX.play('night');
      SoundFX.play('growl');
    }
    if (phase === 'dawn' && !game.boarsSpawned) {
      game.boarsSpawned = true;
      spawnDayBoars(game);
    }
  }
  game.darkness = darknessFor(game.timeOfDay);
}

function update(game, dt) {
  if (game.state !== 'playing') return;
  updateClock(game, dt);
  if (game.state !== 'playing') return;
  updateWorld(game.world, dt, game.day);
  updatePlayer(game, dt, game.keys);
  updateCreatures(game, dt);
  updateHUD(game);
}

function loop(timestamp) {
  requestAnimationFrame(loop);
  const now = timestamp / 1000;
  if (game._last === undefined) game._last = now;
  let dt = Math.min(0.05, now - game._last);
  game._last = now;
  update(game, dt);
  drawGame(game, document.getElementById('game').getContext('2d'));
}

// --- input ---------------------------------------------------------------

function bindInput() {
  window.addEventListener('keydown', function (e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (game.state === 'title' && (k === 'enter' || k === ' ')) { startFromTitle(); return; }
    if (k === 'p' || k === 'escape') {
      if (game.state === 'playing') { game.state = 'paused'; showScreen('pause'); }
      else if (game.state === 'paused') { game.state = 'playing'; showScreen(null); }
      return;
    }
    if (game.state !== 'playing') return;
    game.keys[k] = true;
    if (k === 'e') {
      if (!lightSignalFire(game)) gatherNearest(game);
    }
    if (k === 'c') toggleCraftPanel(game);
    if (k === 'q') eatBerry(game);
    if (k === 'f') eatMeat(game);
    if (k === 'm') {
      const muted = SoundFX.toggleMute();
      addLog(game, muted ? 'Sound muted.' : 'Sound on.');
    }
    if (['1', '2', '3', '4', '5'].includes(k)) {
      const recipe = RECIPES.find(function (r) { return r.key === k; });
      if (recipe) { craftRecipe(game, recipe.id); renderRecipes(game); }
    }
  });
  window.addEventListener('keyup', function (e) { game.keys[e.key.toLowerCase()] = false; });

  const canvas = document.getElementById('game');
  canvas.addEventListener('click', function (e) {
    if (game.state !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const camX = clamp(game.player.x - 640, 0, WORLD_W * TILE - 1280);
    const camY = clamp(game.player.y - 360, 0, WORLD_H * TILE - 720);
    game.player.facing = Math.atan2(my - 360, mx - 640);
    gatherNearest(game);
    void camX; void camY;
  });

  document.getElementById('btn-start').addEventListener('click', startFromTitle);
  document.getElementById('btn-resume').addEventListener('click', function () { game.state = 'playing'; showScreen(null); });
  document.getElementById('btn-retry').addEventListener('click', function () { newGame(game.seed); });
  document.getElementById('btn-again').addEventListener('click', function () { newGame(game.seed); });
}

function startFromTitle() {
  SoundFX.unlock();
  newGame(game.seed);
}

// --- boot ----------------------------------------------------------------

function boot() {
  const params = new URLSearchParams(window.location.search);
  const seedParam = params.get('seed');
  const seed = seedParam ? parseInt(seedParam, 10) || 1 : 1;
  game.rng = makeRng(seed);
  game.world = generateWorld(seed);
  game.player = createPlayer();
  game.seed = seed;
  bindInput();
  const staged = applyShotParam(game);
  if (!staged) {
    showScreen('title');
    spawnDayBoars(game);
  }
  updateHUD(game);
  requestAnimationFrame(loop);
  // Test hook: play-test scripts drive the game through window.__ember.
  window.__ember = game;
}

document.addEventListener('DOMContentLoaded', boot);
