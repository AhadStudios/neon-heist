import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Hacking Mini-Game
 */
NEON.HackingGame = class HackingGame {
  constructor() {
    this.active = false;
    this.sequence = [];
    this.playerIndex = 0;
    this.mistakes = 0;
    this.timeLeft = 0;
    this.maxTime = NEON.CONFIG.HACK_TIME;
    this.onSuccess = null;
    this.onFail = null;
    this._boundClick = this._onButtonClick.bind(this);
    this._panel = null;
    this._buttonsEl = null;
    this._seqEl = null;
  }

  /**
   * Start hacking. levelIndex 0-based increases sequence length.
   */
  start(levelIndex, onSuccess, onFail) {
    this.active = true;
    this.playerIndex = 0;
    this.mistakes = 0;
    this.onSuccess = onSuccess;
    this.onFail = onFail;

    var len = NEON.CONFIG.HACK_BASE_LEN + Math.min(2, levelIndex);
    this.maxTime = NEON.CONFIG.HACK_TIME + levelIndex * 2;
    this.timeLeft = this.maxTime;
    this.sequence = [];
    var symbols = NEON.CONFIG.HACK_SYMBOLS;
    for (var i = 0; i < len; i++) {
      this.sequence.push(symbols[Math.floor(Math.random() * symbols.length)]);
    }

    this._panel = document.getElementById('hacking-panel');
    this._seqEl = document.getElementById('hack-sequence');
    this._buttonsEl = document.getElementById('hack-buttons');
    
    this._renderSequence();
    this._renderButtons();
    this._updateMeta();

    if (this._panel) this._panel.classList.add('active');
  }

  stop() {
    this.active = false;
    if (this._panel) this._panel.classList.remove('active');
    if (this._buttonsEl) {
      this._buttonsEl.innerHTML = '';
    }
  }

  update(dt) {
    if (!this.active) return;
    this.timeLeft -= dt;
    var bar = document.getElementById('hack-timer-bar');
    if (bar) {
      bar.style.width = Math.max(0, (this.timeLeft / this.maxTime) * 100) + '%';
    }
    if (this.timeLeft <= 0) {
      this._fail();
    }
  }

  _renderSequence() {
    if (!this._seqEl) return;
    this._seqEl.innerHTML = '';
    for (var i = 0; i < this.sequence.length; i++) {
      var slot = document.createElement('div');
      slot.className = 'hack-seq-slot';
      slot.textContent = this.sequence[i];
      slot.setAttribute('aria-label', 'Symbol ' + (i + 1));
      if (i < this.playerIndex) slot.classList.add('done');
      this._seqEl.appendChild(slot);
    }
  }

  _renderButtons() {
    if (!this._buttonsEl) return;
    this._buttonsEl.innerHTML = '';
    var symbols = NEON.CONFIG.HACK_SYMBOLS;
    var self = this;
    for (var i = 0; i < symbols.length; i++) {
      (function (sym) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hack-btn';
        btn.textContent = sym;
        btn.setAttribute('aria-label', 'Enter symbol ' + sym);
        btn.addEventListener('click', function () {
          self._inputSymbol(sym);
        });
        self._buttonsEl.appendChild(btn);
      })(symbols[i]);
    }
  }

  _onButtonClick() { /* unused — per-button handlers */ }

  _inputSymbol(sym) {
    if (!this.active) return;
    var expected = this.sequence[this.playerIndex];
    var slots = this._seqEl ? this._seqEl.querySelectorAll('.hack-seq-slot') : [];

    if (sym === expected) {
      if (slots[this.playerIndex]) slots[this.playerIndex].classList.add('done');
      this.playerIndex++;
      this._updateMeta();
      if (this.playerIndex >= this.sequence.length) {
        this._success();
      }
    } else {
      this.mistakes++;
      if (slots[this.playerIndex]) {
        slots[this.playerIndex].classList.add('fail');
        var slot = slots[this.playerIndex];
        setTimeout(function () { slot.classList.remove('fail'); }, 300);
      }
      this._updateMeta();
      if (this.mistakes >= NEON.CONFIG.HACK_MAX_MISTAKES) {
        this._fail();
      }
    }
  }

  _updateMeta() {
    var p = document.getElementById('hack-progress');
    var l = document.getElementById('hack-length');
    var m = document.getElementById('hack-mistakes');
    if (p) p.textContent = String(this.playerIndex);
    if (l) l.textContent = String(this.sequence.length);
    if (m) m.textContent = String(this.mistakes);
  }

  _success() {
    var cb = this.onSuccess;
    this.stop();
    if (cb) cb();
  }

  _fail() {
    var cb = this.onFail;
    this.stop();
    if (cb) cb();
  }
};

export { NEON };
export default NEON;
