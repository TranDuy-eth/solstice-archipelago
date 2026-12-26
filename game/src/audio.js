export function createSoundEngine() {
  return {
    ctx: null,
    master: null,
    surfGain: null,
    skiffGain: null,
    skiffOsc: null,
    stepTimer: 0,
    started: false,
  };
}

export function unlockSoundEngine(audio) {
  if (audio.started) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.28;
  master.connect(ctx.destination);

  // Filtered noise bed for gentle Aegean sea surf
  const bufSize = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const surf = ctx.createBufferSource();
  surf.buffer = buf;
  surf.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 340;
  const surfGain = ctx.createGain();
  surfGain.gain.value = 0.16;
  surf.connect(filter);
  filter.connect(surfGain);
  surfGain.connect(master);
  surf.start();

  // Warm humming wind-skiff glide oscillator
  const skiffOsc = ctx.createOscillator();
  skiffOsc.type = 'triangle';
  skiffOsc.frequency.value = 88;
  const skiffGain = ctx.createGain();
  skiffGain.gain.value = 0;
  skiffOsc.connect(skiffGain);
  skiffGain.connect(master);
  skiffOsc.start();

  audio.ctx = ctx;
  audio.master = master;
  audio.surfGain = surfGain;
  audio.skiffGain = skiffGain;
  audio.skiffOsc = skiffOsc;
  audio.started = true;
}

export function updateSoundscape(audio, footSpeed, skiffSpeed, dt, time) {
  if (!audio.started || !audio.ctx) return;
  const now = audio.ctx.currentTime;
  audio.surfGain.gain.setTargetAtTime(0.14 + Math.sin(time * 0.45) * 0.04, now, 0.25);

  const absSkiff = Math.abs(skiffSpeed);
  audio.skiffGain.gain.setTargetAtTime(Math.min(0.14, absSkiff * 0.005), now, 0.1);
  audio.skiffOsc.frequency.setTargetAtTime(76 + absSkiff * 2.8, now, 0.1);

  if (footSpeed > 1.5) {
    audio.stepTimer -= dt;
    if (audio.stepTimer <= 0) {
      playSoftStep(audio);
      audio.stepTimer = footSpeed > 9 ? 0.28 : 0.42;
    }
  }
}

export function playBeaconChord(audio) {
  if (!audio.started || !audio.ctx) return;
  const notes = [293.66, 369.99, 440.0, 587.33, 739.99];
  const now = audio.ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = audio.ctx.createOscillator();
    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.08 + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 2.4);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 2.5);
  });
}

function playSoftStep(audio) {
  const now = audio.ctx.currentTime;
  const osc = audio.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(118 + Math.random() * 20, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.06);
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(0.055, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + 0.08);
}
