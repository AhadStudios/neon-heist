import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Input Manager
 * Keyboard, mouse, and touch controls.
 */
NEON.InputManager = class InputManager {
  constructor() {
    this.keys = Object.create(null);
    this.keysJustPressed = Object.create(null);
    this.mouse = { x: 0, y: 0, worldX: 0, worldY: 0, available: false };
    this.touch = { up: false, down: false, left: false, right: false, sprint: false, interact: false, distract: false };
    this.touchInteractPressed = false;
    this.touchDistractPressed = false;
    this._bound = false;
    this._canvas = null;
    this._scale = 1;
    this._offsetX = 0;
    this._offsetY = 0;
    this._worldMapper = null;
    this._preventScroll = this._preventScroll.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onBlur = this._onBlur.bind(this);
  }

  bind(canvas) {
    if (this._bound) return;
    this._bound = true;
    this._canvas = canvas;

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('mousemove', this._onMouseMove);

    this._setupTouch();
  }

  unbind() {
    if (!this._bound) return;
    this._bound = false;
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    if (this._canvas) {
      this._canvas.removeEventListener('mousemove', this._onMouseMove);
    }
    document.removeEventListener('mousemove', this._onMouseMove);
  }

  setCanvasTransform(scale, offsetX, offsetY) {
    this._scale = scale;
    this._offsetX = offsetX;
    this._offsetY = offsetY;
  }

  setWorldMapper(fn) {
    this._worldMapper = fn || null;
  }

  _preventScroll(e) {
    e.preventDefault();
  }

  _onKeyDown(e) {
    var code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) !== -1) {
      e.preventDefault();
    }
    if (!this.keys[code]) {
      this.keysJustPressed[code] = true;
    }
    this.keys[code] = true;
  }

  _onKeyUp(e) {
    this.keys[e.code] = false;
  }

  _onBlur() {
    this.keys = Object.create(null);
    this.keysJustPressed = Object.create(null);
  }

  _onMouseMove(e) {
    this.mouse.available = true;
    if (!this._canvas) return;
    var rect = this._canvas.getBoundingClientRect();
    var cssX = e.clientX - rect.left;
    var cssY = e.clientY - rect.top;
    this.mouse.x = cssX;
    this.mouse.y = cssY;
    if (this._worldMapper) {
      var mapped = this._worldMapper(cssX, cssY, rect);
      this.mouse.worldX = mapped.worldX;
      this.mouse.worldY = mapped.worldY;
    } else {
      this.mouse.worldX = (cssX / rect.width) * NEON.CONFIG.WORLD_W;
      this.mouse.worldY = (cssY / rect.height) * NEON.CONFIG.WORLD_H;
    }
  }

  _setupTouch() {
    var self = this;
    var root = document.getElementById('touch-controls');
    if (!root) return;

    function bindHold(el, prop) {
      if (!el) return;
      var start = function (e) {
        e.preventDefault();
        self.touch[prop] = true;
        el.classList.add('active');
      };
      var end = function (e) {
        e.preventDefault();
        self.touch[prop] = false;
        el.classList.remove('active');
      };
      el.addEventListener('touchstart', start, { passive: false });
      el.addEventListener('touchend', end, { passive: false });
      el.addEventListener('touchcancel', end, { passive: false });
      el.addEventListener('mousedown', start);
      el.addEventListener('mouseup', end);
      el.addEventListener('mouseleave', end);
    }

    bindHold(root.querySelector('.touch-up'), 'up');
    bindHold(root.querySelector('.touch-down'), 'down');
    bindHold(root.querySelector('.touch-left'), 'left');
    bindHold(root.querySelector('.touch-right'), 'right');
    bindHold(document.getElementById('touch-sprint'), 'sprint');

    var interact = document.getElementById('touch-interact');
    if (interact) {
      interact.addEventListener('touchstart', function (e) {
        e.preventDefault();
        self.touchInteractPressed = true;
        interact.classList.add('active');
      }, { passive: false });
      interact.addEventListener('touchend', function (e) {
        e.preventDefault();
        interact.classList.remove('active');
      }, { passive: false });
      interact.addEventListener('mousedown', function () {
        self.touchInteractPressed = true;
      });
    }

    var distract = document.getElementById('touch-distract');
    if (distract) {
      distract.addEventListener('touchstart', function (e) {
        e.preventDefault();
        self.touchDistractPressed = true;
        distract.classList.add('active');
      }, { passive: false });
      distract.addEventListener('touchend', function (e) {
        e.preventDefault();
        distract.classList.remove('active');
      }, { passive: false });
      distract.addEventListener('mousedown', function () {
        self.touchDistractPressed = true;
      });
    }
  }

  /** Call once per frame after reading just-pressed keys */
  endFrame() {
    this.keysJustPressed = Object.create(null);
    this.touchInteractPressed = false;
    this.touchDistractPressed = false;
  }

  isDown(code) {
    return !!this.keys[code];
  }

  justPressed(code) {
    return !!this.keysJustPressed[code];
  }

  getMoveVector() {
    var x = 0;
    var y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp') || this.touch.up) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown') || this.touch.down) y += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft') || this.touch.left) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight') || this.touch.right) x += 1;
    if (x !== 0 && y !== 0) {
      var inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x: x, y: y };
  }

  isSprinting() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight') || this.touch.sprint;
  }

  wantsInteract() {
    return this.justPressed('KeyE') || this.touchInteractPressed;
  }

  wantsDistract() {
    return this.justPressed('Space') || this.touchDistractPressed;
  }

  wantsPause() {
    return this.justPressed('Escape');
  }

  wantsRestart() {
    return this.justPressed('KeyR');
  }
};

export { NEON };
export default NEON;
