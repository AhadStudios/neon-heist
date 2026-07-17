import NEON from "./neon.js";
import "./config.js";
import "./collision.js";
/**
 * NEON HEIST — Weapons & Bullet System
 */
NEON.WEAPONS = {
  NONE: null,
  PISTOL: {
    id: 'PISTOL', damage: 25, fireRate: 1.1, bulletSpeed: 260, range: 220,
    spread: 0.08, burst: 1, color: '#ffbf69'
  },
  BURST: {
    id: 'BURST', damage: 14, fireRate: 1.6, bulletSpeed: 280, range: 230,
    spread: 0.12, burst: 3, burstGap: 0.08, color: '#ff716c'
  },
  RIFLE: {
    id: 'RIFLE', damage: 18, fireRate: 0.7, bulletSpeed: 340, range: 280,
    spread: 0.06, burst: 1, color: '#ff716c'
  },
  TURRET: {
    id: 'TURRET', damage: 15, fireRate: 0.9, bulletSpeed: 300, range: 260,
    spread: 0.05, burst: 1, color: '#f8df64'
  },
  DRONE: {
    id: 'DRONE', damage: 12, fireRate: 1.0, bulletSpeed: 250, range: 200,
    spread: 0.1, burst: 1, color: '#a889e8'
  }
};

NEON.Bullet = function () {
  this.active = false;
  this.x = 0;
  this.y = 0;
  this.vx = 0;
  this.vy = 0;
  this.damage = 10;
  this.life = 0;
  this.maxLife = 1;
  this.radius = 3.5;
  this.color = '#ff716c';
  this.owner = null;
};

NEON.BulletSystem = class BulletSystem {
  constructor(poolSize) {
    this.pool = [];
    this.active = [];
    var n = poolSize || 64;
    for (var i = 0; i < n; i++) this.pool.push(new NEON.Bullet());
  }

  clear() {
    for (var i = 0; i < this.pool.length; i++) this.pool[i].active = false;
    this.active.length = 0;
  }

  _acquire() {
    for (var i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].active) return this.pool[i];
    }
    var b = new NEON.Bullet();
    this.pool.push(b);
    return b;
  }

  fire(x, y, angle, weapon, owner) {
    if (!weapon) return;
    var spread = (Math.random() - 0.5) * 2 * (weapon.spread || 0);
    var a = angle + spread;
    var b = this._acquire();
    b.active = true;
    b.x = x + Math.cos(a) * 14;
    b.y = y + Math.sin(a) * 14;
    b.vx = Math.cos(a) * weapon.bulletSpeed;
    b.vy = Math.sin(a) * weapon.bulletSpeed;
    b.damage = weapon.damage;
    b.life = weapon.range / weapon.bulletSpeed;
    b.maxLife = b.life;
    b.color = weapon.color || '#ff716c';
    b.owner = owner || null;
    this.active.push(b);
    return b;
  }

  update(dt, walls, player, onHit, onWall) {
    for (var i = this.active.length - 1; i >= 0; i--) {
      var b = this.active[i];
      if (!b.active) {
        this.active.splice(i, 1);
        continue;
      }
      var nx = b.x + b.vx * dt;
      var ny = b.y + b.vy * dt;
      var hitWall = false;
      for (var w = 0; w < walls.length; w++) {
        if (NEON.Collision.circleRect(nx, ny, b.radius, walls[w])) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        b.active = false;
        this.active.splice(i, 1);
        if (onWall) onWall(b.x, b.y);
        continue;
      }
      b.x = nx;
      b.y = ny;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        this.active.splice(i, 1);
        continue;
      }
      if (player && player.invuln <= 0 &&
          NEON.Collision.circleCircle(b.x, b.y, b.radius, player.x, player.y, player.radius)) {
        b.active = false;
        this.active.splice(i, 1);
        if (onHit) onHit(b.damage, b.x, b.y);
      }
    }
  }

  draw(ctx) {
    for (var i = 0; i < this.active.length; i++) {
      var b = this.active[i];
      if (!b.active) continue;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = '#101010';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
};

export { NEON };
export default NEON;
