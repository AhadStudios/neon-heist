import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Audio Manager
 * Procedural SFX via Web Audio API (no external files).
 */
NEON.AudioManager = class AudioManager {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this._alarmOsc = null;
    this._alarmGain = null;
    this._alarmInterval = null;
    this._unlocked = false;
  }

  init() {
    if (this.ctx) return;
    if (typeof window === 'undefined') return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.35 : 0;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  }

  /** Must be called from a user gesture */
  unlock() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this._unlocked = true;
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) {
      this.master.gain.value = on ? 0.35 : 0;
    }
    if (!on) this.stopAlarm();
  }

  _beep(freq, dur, type, vol, slide) {
    if (!this.enabled || !this.ctx || !this._unlocked) return;
    var t0 = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t0 + dur);
    }
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol) {
    if (!this.enabled || !this.ctx || !this._unlocked) return;
    var len = Math.floor(this.ctx.sampleRate * dur);
    var buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    var src = this.ctx.createBufferSource();
    var gain = this.ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = vol || 0.12;
    src.connect(gain);
    gain.connect(this.master);
    src.start();
  }

  play(name) {
    switch (name) {
      case 'hover':
        this._beep(880, 0.04, 'sine', 0.05);
        break;
      case 'click':
        this._beep(440, 0.06, 'square', 0.1);
        this._beep(660, 0.08, 'square', 0.06);
        break;
      case 'keycard':
        this._beep(523, 0.08, 'sine', 0.12);
        this._beep(784, 0.12, 'sine', 0.1, 1046);
        break;
      case 'terminal':
        this._beep(200, 0.15, 'sawtooth', 0.08, 400);
        break;
      case 'hackSuccess':
        this._beep(400, 0.1, 'square', 0.1);
        this._beep(600, 0.1, 'square', 0.1);
        this._beep(800, 0.2, 'square', 0.12);
        break;
      case 'hackFail':
        this._beep(180, 0.25, 'sawtooth', 0.15, 80);
        this._noise(0.2, 0.1);
        break;
      case 'capture':
        this._beep(150, 0.3, 'sawtooth', 0.18, 60);
        this._noise(0.25, 0.15);
        break;
      case 'powerup':
        this._beep(600, 0.08, 'sine', 0.1);
        this._beep(900, 0.12, 'sine', 0.1);
        break;
      case 'levelComplete':
        this._beep(523, 0.12, 'triangle', 0.12);
        this._beep(659, 0.12, 'triangle', 0.12);
        this._beep(784, 0.2, 'triangle', 0.14);
        break;
      case 'footstep':
        this._noise(0.04, 0.04);
        break;
      case 'distract':
        this._beep(900, 0.05, 'square', 0.08);
        this._noise(0.15, 0.1);
        break;
      case 'victory':
        this._beep(523, 0.15, 'triangle', 0.12);
        this._beep(659, 0.15, 'triangle', 0.12);
        this._beep(784, 0.15, 'triangle', 0.12);
        this._beep(1046, 0.3, 'triangle', 0.14);
        break;
      default:
        break;
    }
  }

  startAlarm(intense) {
    if (!this.enabled || !this.ctx || !this._unlocked) return;
    this.stopAlarm();
    var self = this;
    var beat = function () {
      if (!self.enabled) return;
      self._beep(intense ? 880 : 620, 0.12, 'square', intense ? 0.12 : 0.07);
      self._beep(intense ? 440 : 310, 0.12, 'square', intense ? 0.08 : 0.05);
    };
    beat();
    this._alarmInterval = setInterval(beat, intense ? 400 : 700);
  }

  stopAlarm() {
    if (this._alarmInterval) {
      clearInterval(this._alarmInterval);
      this._alarmInterval = null;
    }
  }

  dispose() {
    this.stopAlarm();
    if (this.ctx && typeof this.ctx.close === 'function') {
      try { this.ctx.close(); } catch (e) { /* ignore */ }
    }
    this.ctx = null;
    this.master = null;
    this._unlocked = false;
  }
};

export { NEON };
export default NEON;
