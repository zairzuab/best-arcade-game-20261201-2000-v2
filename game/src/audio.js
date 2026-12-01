// Ember Moth — sound: every blip is synthesized with WebAudio, no audio files.
// A tiny scheduler keeps the music box ticking while the game runs.
export function createSound() {
  const sound = { ctx: null, muted: false, musicTimer: 0, musicStep: 0 };

  function ensure() {
    if (sound.ctx) return sound.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      sound.ctx = new AC();
    } catch {
      sound.ctx = null;
    }
    return sound.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (sound.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  sound.unlock = () => ensure();
  sound.shoot = () => tone(760, 0.07, 'square', 0.05, 420);
  sound.pop = (combo) => {
    tone(320 + combo * 60, 0.12, 'triangle', 0.12, 90);
    tone(640 + combo * 60, 0.09, 'sine', 0.08, 180);
  };
  sound.hurt = () => { tone(220, 0.3, 'sawtooth', 0.14, 55); tone(110, 0.35, 'square', 0.08, 40); };
  sound.pickup = () => { tone(660, 0.09, 'sine', 0.1); setTimeout(() => tone(990, 0.12, 'sine', 0.1), 70); };
  sound.wave = () => { tone(392, 0.14, 'triangle', 0.1); setTimeout(() => tone(523, 0.2, 'triangle', 0.1), 120); };
  sound.over = () => {
    [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.12), i * 190));
  };
  sound.start = () => {
    [262, 392, 523, 784].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.09), i * 80));
  };

  // A slow music-box arpeggio in A minor, one note every 0.28 s, quiet under the action.
  const SCALE = [440, 523.25, 659.25, 523.25, 587.33, 523.25, 440, 329.63];
  sound.music = (dt) => {
    if (sound.muted) return;
    sound.musicTimer -= dt;
    if (sound.musicTimer > 0) return;
    sound.musicTimer = 0.28;
    const f = SCALE[sound.musicStep % SCALE.length];
    sound.musicStep += 1;
    tone(f, 0.5, 'sine', 0.028);
    if (sound.musicStep % 8 === 0) tone(f / 2, 0.9, 'sine', 0.02);
  };

  return sound;
}
