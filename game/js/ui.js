// ui.js — HUD, crafting panel, message log and screens for Emberfall Isle.

function $(id) { return document.getElementById(id); }

function updateHUD(game) {
  const p = game.player;
  $('fill-health').style.width = clamp(p.health, 0, 100) + '%';
  $('fill-hunger').style.width = clamp(p.hunger, 0, 100) + '%';
  $('fill-thirst').style.width = clamp(p.thirst, 0, 100) + '%';
  $('num-health').textContent = Math.ceil(p.health);
  $('num-hunger').textContent = Math.ceil(p.hunger);
  $('num-thirst').textContent = Math.ceil(p.thirst);
  $('day-label').textContent = 'DAY ' + game.day + ' / 5';
  const phase = game.timeOfDay < 0.62 ? '☀ Day' : game.timeOfDay < 0.7 ? '🌇 Dusk' : game.timeOfDay < 0.97 ? '🌙 Night' : '🌅 Dawn';
  $('clock-label').textContent = phase + (game.world.signalFire && game.world.signalFire.lit ? ' · RESCUE COMING' : '');
  const chips = [
    ['🌲', 'Wood', p.inv.wood],
    ['⛏', 'Stone', p.inv.stone],
    ['🫐', 'Berry', p.inv.berry],
    ['🍖', 'Meat', p.inv.meat]
  ];
  $('inventory').innerHTML = chips.map(function (c) {
    return '<div class="inv-chip">' + c[0] + ' ' + c[2] + '<small>' + c[1] + '</small></div>';
  }).join('') + (p.hasAxe ? '<div class="inv-chip">🪓 1<small>Axe</small></div>' : '');
}

function renderRecipes(game) {
  const p = game.player;
  $('recipes').innerHTML = RECIPES.map(function (r) {
    const ok = canAfford(p.inv, r.cost) && !(r.id === 'axe' && p.hasAxe) && !(r.id === 'signal' && game.world.signalFire);
    const cost = Object.keys(r.cost).map(function (k) { return r.cost[k] + ' ' + k; }).join(' + ');
    return '<div class="recipe"><div><b>[' + r.key + '] ' + r.name + '</b> — ' + r.desc + '<br><span class="cost">' + cost + '</span></div>' +
      '<div class="' + (ok ? 'craftable' : 'locked') + '">' + (ok ? 'READY' : 'NEED MORE') + '</div></div>';
  }).join('');
}

function toggleCraftPanel(game, show) {
  const panel = $('craft-panel');
  if (show === undefined) show = panel.classList.contains('hidden');
  if (show) { renderRecipes(game); panel.classList.remove('hidden'); }
  else panel.classList.add('hidden');
  return !panel.classList.contains('hidden');
}

function addLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 4) game.log.pop();
  $('log').innerHTML = game.log.map(function (m) { return '<div>› ' + m + '</div>'; }).join('');
}

function showScreen(name) {
  ['title', 'pause', 'over', 'win'].forEach(function (n) {
    $('screen-' + n).classList.toggle('hidden', n !== name);
  });
  if (!name) ['title', 'pause', 'over', 'win'].forEach(function (n) { $('screen-' + n).classList.add('hidden'); });
}

function showEndScreen(game, won, text) {
  if (won) {
    $('win-text').textContent = text + ' You gathered ' + game.stats.gathered + ' resources, crafted ' + game.stats.crafted + ' things and beat ' + game.stats.kills + ' creatures.';
    showScreen('win');
  } else {
    $('over-text').textContent = text + ' You gathered ' + game.stats.gathered + ' resources, crafted ' + game.stats.crafted + ' things and beat ' + game.stats.kills + ' creatures.';
    showScreen('over');
  }
}
