// audio.js — synthesized WebAudio sound effects for Emberfall Isle.
// No audio files: every sound is built from oscillators at run time.

const SoundFX = (function () {
  let ctx = null;
  let muted = false;
  let ambientTimer = null;

  function ensureContext() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = lowpass || 1200;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.2;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    src.start();
  }

  const sounds = {
    chop: function () { noiseBurst(0.09, 0.25, 900); tone(180, 0.08, 'square', 0.08, 90); },
    pickup: function () { tone(660, 0.09, 'sine', 0.14, 990); },
    eat: function () { tone(420, 0.08, 'sine', 0.16, 520); tone(520, 0.08, 'sine', 0.12, 640, 0.09); },
    drink: function () { tone(300, 0.12, 'sine', 0.14, 700); tone(500, 0.1, 'sine', 0.1, 800, 0.1); },
    hurt: function () { tone(220, 0.25, 'sawtooth', 0.18, 70); noiseBurst(0.12, 0.15, 500); },
    hit: function () { noiseBurst(0.07, 0.22, 1500); tone(150, 0.07, 'square', 0.1, 80); },
    craft: function () { tone(523, 0.1, 'triangle', 0.15); tone(659, 0.1, 'triangle', 0.15, 0, 0.09); tone(784, 0.16, 'triangle', 0.15, 0, 0.18); },
    fire: function () { noiseBurst(0.4, 0.12, 600); tone(120, 0.4, 'sine', 0.08, 60); },
    growl: function () { tone(90, 0.5, 'sawtooth', 0.14, 55); tone(65, 0.5, 'sawtooth', 0.1, 45, 0.08); },
    night: function () { tone(196, 0.5, 'sine', 0.12, 130); tone(147, 0.7, 'sine', 0.1, 98, 0.25); },
    dawn: function () { tone(262, 0.2, 'triangle', 0.13); tone(330, 0.2, 'triangle', 0.13, 0, 0.15); tone(392, 0.35, 'triangle', 0.13, 0, 0.3); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.16, 0, i * 0.16); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.4, 'sawtooth', 0.1, 0, i * 0.22); }); },
    boar: function () { tone(140, 0.2, 'square', 0.12, 90); tone(110, 0.15, 'square', 0.1, 80, 0.12); }
  };

  function startAmbient() {
    if (ambientTimer) return;
    ambientTimer = setInterval(function () {
      if (muted || !ctx) return;
      // soft wind: filtered noise, quiet
      noiseBurst(1.2, 0.03, 400);
    }, 5000);
  }

  return {
    play: function (name) { if (sounds[name]) sounds[name](); },
    unlock: function () { ensureContext(); startAmbient(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})();
