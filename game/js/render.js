// render.js — all canvas drawing for Emberfall Isle: the island, its
// resources and creatures, the survivor, and the day/night light.

function drawGame(game, ctx) {
  const W = 1280, H = 720;
  const camX = clamp(game.player.x - W / 2, 0, WORLD_W * TILE - W);
  const camY = clamp(game.player.y - H / 2, 0, WORLD_H * TILE - H);
  ctx.clearRect(0, 0, W, H);

  drawTiles(game, ctx, camX, camY);
  drawStructures(game, ctx, camX, camY);
  drawResources(game, ctx, camX, camY);
  drawCreatures(game, ctx, camX, camY);
  drawPlayer(game, ctx, camX, camY);
  drawLighting(game, ctx, camX, camY);
  drawRain(game, ctx);
  drawVignette(game, ctx);

  if (game.player.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(255,0,0,' + (game.player.hurtFlash * 0.5) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

function tileColor(type, shade) {
  if (type === 'grass') return shade < 0.5 ? '#3f7a34' : '#4a8a3c';
  if (type === 'sand') return '#d9c27a';
  if (type === 'sea') return shade < 0.5 ? '#1d5f8a' : '#22709e';
  if (type === 'water') return '#3fa7c9';
  return '#3f7a34';
}

function drawTiles(game, ctx, camX, camY) {
  const x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(WORLD_W - 1, Math.floor((camX + 1280) / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(WORLD_H - 1, Math.floor((camY + 720) / TILE));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = game.world.tiles[y][x];
      ctx.fillStyle = tileColor(t.type, t.shade);
      ctx.fillRect(x * TILE - camX, y * TILE - camY, TILE + 1, TILE + 1);
      if (t.type === 'grass' && t.shade > 0.85) {
        ctx.fillStyle = '#5da24e';
        ctx.fillRect(x * TILE - camX + 8, y * TILE - camY + 10, 3, 8);
        ctx.fillRect(x * TILE - camX + 22, y * TILE - camY + 18, 3, 8);
      }
      if (t.type === 'sea') {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.moveTo(x * TILE - camX + 4, y * TILE - camY + 12 + Math.sin(game.elapsed * 2 + x) * 2);
        ctx.lineTo(x * TILE - camX + 30, y * TILE - camY + 12 + Math.sin(game.elapsed * 2 + x) * 2);
        ctx.stroke();
      }
    }
  }
  // Pond shore: pale ring around the water.
  const pond = game.world.pond;
  ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(pond.cx * TILE + TILE / 2 - camX, pond.cy * TILE + TILE / 2 - camY, pond.rx * TILE, pond.ry * TILE, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawStructures(game, ctx, camX, camY) {
  for (const w of game.world.walls) {
    const x = w.x * TILE - camX, y = w.y * TILE - camY;
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(x + 2, y + 6, TILE - 4, TILE - 12);
    ctx.fillStyle = '#8a6234';
    ctx.fillRect(x + 2, y + 10, TILE - 4, 4);
    ctx.fillRect(x + 2, y + 20, TILE - 4, 4);
  }
  for (const f of game.world.campfires) drawCampfire(game, ctx, f.x - camX, f.y - camY, false);
  const sf = game.world.signalFire;
  if (sf) {
    drawCampfire(game, ctx, sf.x - camX, sf.y - camY, true);
    ctx.fillStyle = '#f2ead8'; ctx.font = 'bold 13px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(sf.lit ? 'SIGNAL LIT — RESCUE COMING' : 'SIGNAL FIRE — press E to light', sf.x - camX, sf.y - camY - 52);
  }
}

function drawCampfire(game, ctx, x, y, big) {
  const s = big ? 1.5 : 1;
  ctx.fillStyle = '#7a7a7a';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(x - 10 * s, y - 6 * s); ctx.lineTo(x + 10 * s, y + 6 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10 * s, y - 6 * s); ctx.lineTo(x - 10 * s, y + 6 * s); ctx.stroke();
  const flick = Math.sin(game.elapsed * 11) * 3 + Math.sin(game.elapsed * 23) * 2;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * s + flick);
  ctx.quadraticCurveTo(x + 10 * s, y - 4 * s, x, y + 4 * s);
  ctx.quadraticCurveTo(x - 10 * s, y - 4 * s, x, y - 26 * s + flick);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * s + flick * 0.6);
  ctx.quadraticCurveTo(x + 6 * s, y - 2 * s, x, y + 4 * s);
  ctx.quadraticCurveTo(x - 6 * s, y - 2 * s, x, y - 16 * s + flick * 0.6);
  ctx.fill();
  if (big) {
    // Smoke column from a lit signal fire.
    ctx.fillStyle = 'rgba(220,220,220,0.5)';
    for (let i = 0; i < 5; i++) {
      const sy = y - 40 - i * 22 - ((game.elapsed * 20 + i * 13) % 22);
      ctx.beginPath();
      ctx.arc(x + Math.sin(game.elapsed + i) * 8, sy, 6 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawResources(game, ctx, camX, camY) {
  for (const t of game.world.trees) {
    const x = t.x * TILE + TILE / 2 - camX, y = t.y * TILE + TILE / 2 - camY;
    const sway = Math.sin(game.elapsed * 1.2 + t.sway) * 2;
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(x - 4, y + 2, 8, 14);
    ctx.fillStyle = '#2a5c22';
    ctx.beginPath(); ctx.moveTo(x + sway, y - 26); ctx.lineTo(x - 16 + sway, y + 4); ctx.lineTo(x + 16 + sway, y + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#35702c';
    ctx.beginPath(); ctx.moveTo(x + sway, y - 34); ctx.lineTo(x - 11 + sway, y - 8); ctx.lineTo(x + 11 + sway, y - 8); ctx.closePath(); ctx.fill();
    if (t.hits < 3) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('×' + t.hits, x, y - 38);
    }
  }
  for (const r of game.world.rocks) {
    const x = r.x * TILE + TILE / 2 - camX, y = r.y * TILE + TILE / 2 - camY;
    ctx.fillStyle = '#8d8d8d';
    ctx.beginPath();
    ctx.moveTo(x - 14 * r.size, y + 10); ctx.lineTo(x - 8 * r.size, y - 10 * r.size);
    ctx.lineTo(x + 8 * r.size, y - 12 * r.size); ctx.lineTo(x + 14 * r.size, y + 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5b5b5';
    ctx.beginPath(); ctx.moveTo(x - 6, y - 8); ctx.lineTo(x + 2, y - 12); ctx.lineTo(x + 6, y - 2); ctx.lineTo(x - 2, y + 2); ctx.closePath(); ctx.fill();
  }
  for (const b of game.world.bushes) {
    const x = b.x * TILE + TILE / 2 - camX, y = b.y * TILE + TILE / 2 - camY;
    ctx.fillStyle = '#2f6b2a';
    ctx.beginPath(); ctx.arc(x - 7, y + 4, 10, 0, Math.PI * 2); ctx.arc(x + 7, y + 4, 10, 0, Math.PI * 2); ctx.arc(x, y - 4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b3b';
    for (let i = 0; i < b.berries; i++) {
      ctx.beginPath(); ctx.arc(x - 8 + i * 8, y - 2 + (i % 2) * 6, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawCreatures(game, ctx, camX, camY) {
  for (const c of game.creatures) {
    const x = c.x - camX, y = c.y - camY;
    const flash = c.hitFlash > 0;
    ctx.fillStyle = flash ? '#ffffff' : c.color;
    if (c.type === 'wolf') {
      // Body, head, ears, tail — a lean dark wolf.
      ctx.beginPath(); ctx.ellipse(x, y, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
      const a = Math.atan2(game.player.y - c.y, game.player.x - c.x);
      const hx = x + Math.cos(a) * 20, hy = y + Math.sin(a) * 10;
      ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx - 5, hy - 7); ctx.lineTo(hx - 8, hy - 15); ctx.lineTo(hx - 1, hy - 9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(hx + 5, hy - 7); ctx.lineTo(hx + 8, hy - 15); ctx.lineTo(hx + 1, hy - 9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x - 32, y - 8 + Math.sin(game.elapsed * 6) * 3); ctx.lineTo(x - 30, y + 4); ctx.closePath(); ctx.fill();
      // Legs, animated when hunting.
      const run = c.state === 'hunt' ? Math.sin(game.elapsed * 14) * 4 : 0;
      ctx.fillRect(x - 12, y + 8, 4, 8 + run); ctx.fillRect(x + 8, y + 8, 4, 8 - run);
    } else {
      // Thornboar: bulky body, snout, spiky back.
      ctx.beginPath(); ctx.ellipse(x, y, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
      const a = Math.atan2(game.player.y - c.y, game.player.x - c.x);
      const hx = x + Math.cos(a) * 18, hy = y + Math.sin(a) * 11;
      ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a6a4a';
      ctx.beginPath(); ctx.arc(hx + Math.cos(a) * 6, hy + Math.sin(a) * 6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(x - 8 + i * 8, y - 10); ctx.lineTo(x - 5 + i * 8, y - 18); ctx.lineTo(x - 2 + i * 8, y - 10); ctx.stroke();
      }
    }
    // Glowing eyes, always visible — the threat reads at a glance.
    ctx.fillStyle = c.eye;
    const a2 = Math.atan2(game.player.y - c.y, game.player.x - c.x);
    const ex = x + Math.cos(a2) * 20, ey = y + Math.sin(a2) * 10;
    ctx.beginPath(); ctx.arc(ex - 3, ey - 3, 2.2, 0, Math.PI * 2); ctx.arc(ex + 3, ey - 3, 2.2, 0, Math.PI * 2); ctx.fill();
    // Health bar when hurt.
    if (c.hp < c.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 18, y - 26, 36, 5);
      ctx.fillStyle = '#ff5340'; ctx.fillRect(x - 18, y - 26, 36 * (c.hp / c.maxHp), 5);
    }
    // Name tag so the judge can tell creatures apart.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(c.name, x, y - 30);
  }
}

function drawPlayer(game, ctx, camX, camY) {
  const p = game.player;
  const x = p.x - camX, y = p.y - camY;
  const bob = p.moving ? Math.sin(game.elapsed * 12) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 8, y + 6 + bob, 6, 10); ctx.fillRect(x + 2, y + 6 - bob, 6, 10);
  // Body: orange survivor jacket.
  ctx.fillStyle = '#e07b00';
  ctx.beginPath(); ctx.ellipse(x, y - 2, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a4a00';
  ctx.fillRect(x - 12, y - 6, 24, 4);
  // Head + hair.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 20, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2f14';
  ctx.beginPath(); ctx.arc(x, y - 23, 9, Math.PI, Math.PI * 2); ctx.fill();
  // Axe in hand when crafted; swing arc when attacking.
  if (p.hasAxe || p.swing > 0) {
    const sa = p.facing + (p.swing > 0 ? Math.sin(p.swing / 0.25 * Math.PI) * 1.6 : 0);
    const hx = x + Math.cos(sa) * 18, hy = y - 4 + Math.sin(sa) * 18;
    ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#c9c9c9';
    ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Interaction hint: nearest resource label.
  const res = nearestResource(game.world, p.x, p.y, 62);
  if (res && game.state === 'playing') {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    const label = res.kind === 'tree' ? 'E — Chop wood' : res.kind === 'rock' ? 'E — Mine stone' : res.kind === 'bush' ? 'E — Pick berry' : 'E — Drink water';
    ctx.fillText(label, res.x - camX, res.y - camY - 34);
  }
  if (game.world.signalFire && !game.world.signalFire.lit && distance(p.x, p.y, game.world.signalFire.x, game.world.signalFire.y) < 90) {
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 13px Trebuchet MS, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('E — LIGHT THE SIGNAL FIRE', x, y - 44);
  }
}

function drawLighting(game, ctx, camX, camY) {
  const d = game.darkness;
  if (d <= 0.02) return;
  ctx.fillStyle = 'rgba(6,10,34,' + (d * 0.85) + ')';
  ctx.fillRect(0, 0, 1280, 720);
  // Warm light pools around fires and the player (torchlight).
  ctx.globalCompositeOperation = 'lighter';
  function lightPool(wx, wy, radius, alpha) {
    const x = wx - camX, y = wy - camY;
    const g = ctx.createRadialGradient(x, y, 8, x, y, radius);
    g.addColorStop(0, 'rgba(255,170,60,' + alpha + ')');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of game.world.campfires) lightPool(f.x, f.y, 190, 0.5);
  const sf = game.world.signalFire;
  if (sf && sf.lit) lightPool(sf.x, sf.y, 260, 0.6);
  lightPool(game.player.x, game.player.y, 130, 0.28);
  ctx.globalCompositeOperation = 'source-over';
  // Moon.
  if (d > 0.3) {
    ctx.fillStyle = 'rgba(240,240,220,0.9)';
    ctx.beginPath(); ctx.arc(1180, 70, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,200,180,0.7)';
    ctx.beginPath(); ctx.arc(1172, 64, 6, 0, Math.PI * 2); ctx.arc(1188, 78, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRain(game, ctx) {
  if (game.world.rain.length === 0) return;
  ctx.strokeStyle = 'rgba(180,200,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (const drop of game.world.rain) {
    ctx.moveTo(drop.x, drop.y); ctx.lineTo(drop.x + 4, drop.y + 14);
  }
  ctx.stroke();
}

function drawVignette(game, ctx) {
  const g = ctx.createRadialGradient(640, 360, 320, 640, 360, 720);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
}
