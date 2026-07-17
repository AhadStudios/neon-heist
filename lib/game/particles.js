import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Particle System
 */
NEON.Particle = class Particle {
  constructor(x, y, opts) {
    opts = opts || {};
    this.x = x;
    this.y = y;
    this.vx = opts.vx != null ? opts.vx : (Math.random() - 0.5) * 60;
    this.vy = opts.vy != null ? opts.vy : (Math.random() - 0.5) * 60;
    this.life = opts.life != null ? opts.life : 0.6;
    this.maxLife = this.life;
    this.size = opts.size != null ? opts.size : 2 + Math.random() * 3;
    this.color = opts.color || '#00f0ff';
    this.fade = opts.fade !== false;
    this.gravity = opts.gravity || 0;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.life -= dt;
  }

  draw(ctx) {
    var a = this.fade ? Math.max(0, this.life / this.maxLife) : 1;
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * a, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  get dead() {
    return this.life <= 0;
  }
};

NEON.ParticleSystem = class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatTexts = [];
    this.waves = [];
  }

  clear() {
    this.particles.length = 0;
    this.floatTexts.length = 0;
    this.waves.length = 0;
  }

  emit(x, y, count, opts) {
    for (var i = 0; i < count; i++) {
      this.particles.push(new NEON.Particle(x, y, opts));
    }
  }

  burst(x, y, color, count) {
    count = count || 12;
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      var spd = 40 + Math.random() * 80;
      this.particles.push(new NEON.Particle(x, y, {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.4 + Math.random() * 0.4,
        size: 2 + Math.random() * 2.5,
        color: color
      }));
    }
  }

  trail(x, y, color) {
    this.particles.push(new NEON.Particle(x, y, {
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 20,
      life: 0.25,
      size: 2,
      color: color || '#00f0ff'
    }));
  }

  confetti(w, h) {
    var colors = ['#00f0ff', '#b44dff', '#2dff8a', '#ffb020', '#ff2a4a'];
    for (var i = 0; i < 60; i++) {
      this.particles.push(new NEON.Particle(Math.random() * w, -10 - Math.random() * 40, {
        vx: (Math.random() - 0.5) * 80,
        vy: 60 + Math.random() * 120,
        life: 2 + Math.random() * 2,
        size: 2 + Math.random() * 3,
        color: colors[i % colors.length],
        gravity: 40
      }));
    }
  }

  floatText(x, y, text, color) {
    this.floatTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || '#00f0ff',
      life: 1.2,
      maxLife: 1.2
    });
  }

  soundWave(x, y, radius) {
    this.waves.push({
      x: x,
      y: y,
      r: 4,
      maxR: radius || 90,
      life: 0.7,
      maxLife: 0.7
    });
  }

  update(dt) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].update(dt);
      if (this.particles[i].dead) this.particles.splice(i, 1);
    }
    for (i = this.floatTexts.length - 1; i >= 0; i--) {
      var ft = this.floatTexts[i];
      ft.life -= dt;
      ft.y -= 30 * dt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
    for (i = this.waves.length - 1; i >= 0; i--) {
      var w = this.waves[i];
      w.life -= dt;
      var t = 1 - w.life / w.maxLife;
      w.r = w.maxR * t;
      if (w.life <= 0) this.waves.splice(i, 1);
    }
  }

  draw(ctx) {
    var i;
    for (i = 0; i < this.waves.length; i++) {
      var w = this.waves[i];
      var a = Math.max(0, w.life / w.maxLife) * 0.7;
      ctx.strokeStyle = 'rgba(16, 16, 16,' + a + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(168, 137, 232,' + a + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, Math.max(0, w.r - 2), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (i = 0; i < this.particles.length; i++) {
      this.particles[i].draw(ctx);
    }
    ctx.font = '800 12px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    ctx.textAlign = 'center';
    for (i = 0; i < this.floatTexts.length; i++) {
      var ft = this.floatTexts[i];
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
};

export { NEON };
export default NEON;
