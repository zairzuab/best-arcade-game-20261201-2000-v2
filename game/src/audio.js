// Ember Moth — all sound is synthesized with WebAudio. No audio files, no
// libraries: short oscillator blips and filtered noise, shaped by gain
// envelopes. The context is created lazily on the first user gesture, so
// the game never tries to play before the browser allows it.

export function buildSoundboard() {
  const board = {
    ctx: null,
    master: null,
    muted: false,
    noiseBuffer: null,
  };

  function ensure() {
    if (board.ctx) {
      if (board.ctx.state === 'suspended') board.ctx.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    board.ctx = new AudioContext();
    board.master = board.ctx.createGain();
    board.master.gain.value = 0.32;
    board.master.connect(board.ctx.destination);
    const length = board.ctx.sampleRate * 0.5;
    board.noiseBuffer = board.ctx.createBuffer(1, length, board.ctx.sampleRate);
    const data = board.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(freqFrom, freqTo, seconds, type, volume, when) {
    if (board.muted || !ensure()) return;
    const t0 = board.ctx.currentTime + (when || 0);
    const osc = board.ctx.createOscillator();
    const gain = board.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqFrom, t0);
    if (freqTo !== freqFrom) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(board.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise(seconds, filterFreq, volume, when) {
    if (board.muted || !ensure()) return;
    const t0 = board.ctx.currentTime + (when || 0);
    const src = board.ctx.createBufferSource();
    src.buffer = board.noiseBuffer;
    const filter = board.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = board.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(board.master);
    src.start(t0);
    src.stop(t0 + seconds + 0.05);
  }

  board.unlock = function () {
    ensure();
  };

  board.toggleMute = function () {
    board.muted = !board.muted;
    if (board.master) board.master.gain.value = board.muted ? 0 : 0.32;
    return board.muted;
  };

  board.shoot = function () {
    tone(880, 320, 0.09, 'square', 0.1);
  };

  board.pop = function () {
    tone(520, 180, 0.12, 'triangle', 0.16);
    noise(0.08, 2400, 0.1);
  };

  board.shieldSave = function () {
    tone(660, 990, 0.18, 'sine', 0.18);
    tone(990, 1320, 0.18, 'sine', 0.12, 0.07);
  };

  board.hurt = function () {
    tone(220, 55, 0.4, 'sawtooth', 0.22);
    noise(0.25, 900, 0.18);
  };

  board.gift = function () {
    tone(523, 523, 0.1, 'sine', 0.16);
    tone(659, 659, 0.1, 'sine', 0.16, 0.08);
    tone(784, 784, 0.16, 'sine', 0.16, 0.16);
  };

  board.waveClear = function () {
    tone(392, 392, 0.12, 'triangle', 0.16);
    tone(523, 523, 0.12, 'triangle', 0.16, 0.1);
    tone(659, 659, 0.2, 'triangle', 0.18, 0.2);
  };

  board.gameOver = function () {
    tone(392, 392, 0.25, 'triangle', 0.18);
    tone(311, 311, 0.25, 'triangle', 0.18, 0.24);
    tone(233, 110, 0.7, 'triangle', 0.2, 0.48);
  };

  board.start = function () {
    tone(330, 660, 0.22, 'triangle', 0.16);
  };

  return board;
}
