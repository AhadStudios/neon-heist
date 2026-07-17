import NEON from "./neon.js";
import "./config.js";
import "./collision.js";
/**
 * NEON HEIST — Player
 */
NEON.Player = class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.spawnX = x;
    this.spawnY = y;
    this.radius = NEON.CONFIG.PLAYER_RADIUS;
    this.angle = 0;
    this.sprintEnergy = NEON.CONFIG.SPRINT_MAX;
    this.sprinting = false;
    this.moving = false;
    this.lives = NEON.CONFIG.LIVES;
    this.health = NEON.CONFIG.PLAYER_MAX_HEALTH;
    this.maxHealth = NEON.CONFIG.PLAYER_MAX_HEALTH;
    this.devices = NEON.CONFIG.DISTRACT_MAX;
    this.distractCooldown = 0;
    this.cloaked = false;
    this.cloakTimer = 0;
    this.footstepTimer = 0;
    this.laserTimer = 0;
    this.invuln = 0;
  }

  resetPosition() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.angle = 0;
    this.laserTimer = 0;
    this.invuln = 1.2;
    this.sprinting = false;
    this.health = this.maxHealth;
  }

  setSpawn(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
  }

  takeDamage(amount) {
    if (this.invuln > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.invuln = NEON.CONFIG.HIT_INVULN;
    return this.health <= 0;
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + (amount || 40));
  }

  activateCloak(duration) {
    this.cloaked = true;
    this.cloakTimer = duration || NEON.CONFIG.CLOAK_DURATION;
  }

  refillEnergy() {
    this.sprintEnergy = NEON.CONFIG.SPRINT_MAX;
  }

  addDevice() {
    this.devices = Math.min(this.devices + 1, NEON.CONFIG.DISTRACT_MAX + 2);
  }

  update(dt, input, walls, particles, audio) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.distractCooldown > 0) this.distractCooldown -= dt;

    if (this.cloaked) {
      this.cloakTimer -= dt;
      if (this.cloakTimer <= 0) {
        this.cloaked = false;
        this.cloakTimer = 0;
      }
    }

    var move = input.getMoveVector();
    this.moving = move.x !== 0 || move.y !== 0;

    var wantSprint = input.isSprinting() && this.moving && this.sprintEnergy > 0;
    this.sprinting = wantSprint;

    if (this.sprinting) {
      this.sprintEnergy = Math.max(0, this.sprintEnergy - NEON.CONFIG.SPRINT_DRAIN * dt);
      if (this.sprintEnergy <= 0) this.sprinting = false;
    } else {
      this.sprintEnergy = Math.min(NEON.CONFIG.SPRINT_MAX, this.sprintEnergy + NEON.CONFIG.SPRINT_REGEN * dt);
    }

    var speed = this.sprinting ? NEON.CONFIG.PLAYER_SPRINT_SPEED : NEON.CONFIG.PLAYER_SPEED;
    var dx = move.x * speed * dt;
    var dy = move.y * speed * dt;

    if (this.moving) {
      this.angle = Math.atan2(move.y, move.x);
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.footstepTimer = this.sprinting ? 0.22 : 0.38;
        if (audio) audio.play('footstep');
      }
      if (this.sprinting && particles) {
        particles.trail(this.x - Math.cos(this.angle) * 8, this.y - Math.sin(this.angle) * 8, '#61c9e8');
      }
    }

    var resolved = NEON.Collision.resolveCircleWalls(this.x, this.y, this.radius, walls, dx, dy);
    this.x = NEON.clamp(resolved.x, this.radius, NEON.CONFIG.WORLD_W - this.radius);
    this.y = NEON.clamp(resolved.y, this.radius, NEON.CONFIG.WORLD_H - this.radius);
  }

  /**
   * Throw distraction toward mouse or facing direction.
   * Returns device data or null.
   */
  tryThrowDistract(input) {
    if (this.devices <= 0 || this.distractCooldown > 0) return null;
    this.devices--;
    this.distractCooldown = NEON.CONFIG.DISTRACT_COOLDOWN;

    var tx, ty;
    if (input.mouse.available) {
      tx = input.mouse.worldX;
      ty = input.mouse.worldY;
    } else {
      tx = this.x + Math.cos(this.angle) * NEON.CONFIG.DISTRACT_RANGE;
      ty = this.y + Math.sin(this.angle) * NEON.CONFIG.DISTRACT_RANGE;
    }

    var dx = tx - this.x;
    var dy = ty - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    var maxR = NEON.CONFIG.DISTRACT_RANGE;
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
      dist = maxR;
    }

    return {
      x: this.x,
      y: this.y,
      vx: (dx / dist) * NEON.CONFIG.DISTRACT_SPEED,
      vy: (dy / dist) * NEON.CONFIG.DISTRACT_SPEED,
      travel: dist / NEON.CONFIG.DISTRACT_SPEED,
      age: 0,
      landed: false,
      dead: false
    };
  }

  draw(ctx, time) {
    ctx.save();
    if (this.cloaked) ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 8);
    if (this.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha *= 0.4;

    // Hard shadow under player
    ctx.fillStyle = 'rgba(16, 16, 16, 0.35)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + this.radius + 2, this.radius * 0.85, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body with thick outline
    ctx.fillStyle = NEON.COLORS.player;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Visor
    ctx.fillStyle = NEON.COLORS.ink;
    ctx.beginPath();
    ctx.ellipse(this.x, this.y - 1, this.radius * 0.7, this.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye / direction
    ctx.fillStyle = NEON.COLORS.keycard;
    ctx.beginPath();
    ctx.arc(
      this.x + Math.cos(this.angle) * 4,
      this.y + Math.sin(this.angle) * 2 - 1,
      3, 0, Math.PI * 2
    );
    ctx.fill();

    // Direction notch
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(
      this.x + Math.cos(this.angle) * (this.radius + 5),
      this.y + Math.sin(this.angle) * (this.radius + 5)
    );
    ctx.stroke();

    ctx.restore();
  }
};

export { NEON };
export default NEON;
