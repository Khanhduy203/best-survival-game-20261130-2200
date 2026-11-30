// rng.js — seeded random numbers and small math helpers for Emberfall Isle.
// Every world is generated from one seed, so a screenshot staged with ?seed=N
// always shows the same island.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed) {
  const next = mulberry32(typeof seed === 'number' ? seed : hashSeedFromString(String(seed)));
  return {
    next: next,
    range: function (min, max) { return min + next() * (max - min); },
    int: function (min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
    chance: function (p) { return next() < p; }
  };
}

function clamp(value, min, max) { return value < min ? min : value > max ? max : value; }
function lerp(a, b, t) { return a + (b - a) * t; }
function distance(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }
