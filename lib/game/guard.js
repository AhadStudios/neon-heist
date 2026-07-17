import NEON from "./neon.js";
import "./config.js";
import "./collision.js";
import "./weapons.js";
/**
 * NEON HEIST — Guard AI, Cameras, Turrets, Drones
 */
NEON.GUARD_STATE = {
  PATROL: 'PATROL',
  SUSPICIOUS: 'SUSPICIOUS',
  INVESTIGATE: 'INVESTIGATE',
  CHASE: 'CHASE',
  SEARCH: 'SEARCH',
  RETURN: 'RETURN',
  AIM: 'AIM'
};

NEON.Guard = class Guard {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.startX = data.x;
    this.startY = data.y;
    this.radius = NEON.CONFIG.GUARD_RADIUS;
    this.patrol = data.patrol || [{ x: data.x, y: data.y }];
    this.waitAt = data.waitAt || [];
    this.patrolIndex = 0;
    this.waitTimer = 0;
    this.angle = 0;
    this.state = NEON.GUARD_STATE.PATROL;
    this.suspicion = 0;
    this.targetX = data.x;
    this.targetY = data.y;
    this.lastKnownX = data.x;
    this.lastKnownY = data.y;
    this.searchTimer = 0;
    this.searchAngle = 0;
    this.alertIcon = '';
    this.weaponId = data.weapon || 'NONE';
    this.weapon = NEON.WEAPONS[this.weaponId] || null;
    this.aimDelay = data.aimDelay != null ? data.aimDelay : 1.0;
    this.accuracy = data.accuracy != null ? data.accuracy : 0.7;
    this.visionRange = data.visionRange || NEON.CONFIG.GUARD_VISION_RANGE;
    this.visionAngle = data.visionAngle || NEON.CONFIG.GUARD_VISION_ANGLE;
    this.speed = data.speed || NEON.CONFIG.GUARD_SPEED;
    this.chaseSpeed = data.chaseSpeed || NEON.CONFIG.GUARD_CHASE_SPEED;
    this.aimTimer = 0;
    this.fireCooldown = 0;
    this.burstLeft = 0;
    this.burstTimer = 0;
    this.aimTargetX = 0;
    this.aimTargetY = 0;
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.patrolIndex = 0;
    this.waitTimer = 0;
    this.state = NEON.GUARD_STATE.PATROL;
    this.suspicion = 0;
    this.searchTimer = 0;
    this.alertIcon = '';
    this.aimTimer = 0;
    this.fireCooldown = 0;
    this.burstLeft = 0;
    if (this.patrol.length) {
      this.angle = Math.atan2(this.patrol[0].y - this.y, this.patrol[0].x - this.x);
    }
  }

  setChase(px, py) {
    this.state = NEON.GUARD_STATE.CHASE;
    this.lastKnownX = px;
    this.lastKnownY = py;
    this.suspicion = 100;
    this.alertIcon = '!';
  }

  investigate(x, y) {
    if (this.state === NEON.GUARD_STATE.CHASE || this.state === NEON.GUARD_STATE.AIM) return;
    this.state = NEON.GUARD_STATE.INVESTIGATE;
    this.targetX = x;
    this.targetY = y;
    this.alertIcon = '?';
  }

  _moveToward(tx, ty, speed, dt, walls) {
    var dx = tx - this.x;
    var dy = ty - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 2) return true;
    var nx = (dx / dist) * speed * dt;
    var ny = (dy / dist) * speed * dt;
    this.angle = Math.atan2(dy, dx);
    var r = NEON.Collision.resolveCircleWalls(this.x, this.y, this.radius, walls, nx, ny);
    this.x = r.x;
    this.y = r.y;
    return NEON.Collision.dist(this.x, this.y, tx, ty) < 6;
  }

  /**
   * @returns {{seeing, chasing, caught, shotSound}}
   */
  update(dt, player, walls, alarmLockdown, bullets) {
    var canSee = false;
    var detectMult = 1;
    var shotSound = null;
    var visionR = this.visionRange;
    var visionA = this.visionAngle;

    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    if (player) {
      if (player.cloaked) detectMult = NEON.CONFIG.CLOAK_DETECT_MULT;
      canSee = NEON.Collision.inVisionCone(
        this.x, this.y, this.angle, visionA, visionR,
        player.x, player.y, walls
      );
      if (canSee && player.sprinting) detectMult *= NEON.CONFIG.GUARD_DETECT_SPRINT_MULT;
    }

    if (alarmLockdown && this.state !== NEON.GUARD_STATE.CHASE && this.state !== NEON.GUARD_STATE.AIM) {
      this.setChase(player.x, player.y);
    }

    if (canSee && player && player.invuln <= 0) {
      this.suspicion = Math.min(100, this.suspicion + NEON.CONFIG.GUARD_DETECT_RATE * detectMult * dt);
      this.lastKnownX = player.x;
      this.lastKnownY = player.y;
      if (this.suspicion >= 100) {
        if (this.weapon && this.state !== NEON.GUARD_STATE.AIM) {
          this.state = NEON.GUARD_STATE.AIM;
          this.aimTimer = this.aimDelay + Math.random() * 0.15;
          this.aimTargetX = player.x;
          this.aimTargetY = player.y;
          this.alertIcon = '!';
        } else if (!this.weapon) {
          this.state = NEON.GUARD_STATE.CHASE;
          this.alertIcon = '!';
        }
      } else if (this.suspicion > 25 && this.state === NEON.GUARD_STATE.PATROL) {
        this.state = NEON.GUARD_STATE.SUSPICIOUS;
        this.alertIcon = '...';
      } else if (this.state === NEON.GUARD_STATE.SUSPICIOUS) {
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      }
    } else if (this.state !== NEON.GUARD_STATE.CHASE && this.state !== NEON.GUARD_STATE.INVESTIGATE &&
               this.state !== NEON.GUARD_STATE.SEARCH && this.state !== NEON.GUARD_STATE.AIM) {
      this.suspicion = Math.max(0, this.suspicion - NEON.CONFIG.GUARD_FORGET_RATE * dt);
      if (this.suspicion < 15 && this.state === NEON.GUARD_STATE.SUSPICIOUS) {
        this.state = NEON.GUARD_STATE.PATROL;
        this.alertIcon = '';
      }
    }

    // Burst continuation
    if (this.burstLeft > 0 && this.weapon && bullets) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        var ba = Math.atan2(this.aimTargetY - this.y, this.aimTargetX - this.x);
        bullets.fire(this.x, this.y, ba, this.weapon, this);
        this.burstLeft--;
        this.burstTimer = this.weapon.burstGap || 0.08;
        shotSound = { x: this.x, y: this.y };
      }
    }

    switch (this.state) {
      case NEON.GUARD_STATE.PATROL:
        this._updatePatrol(dt, walls);
        break;
      case NEON.GUARD_STATE.SUSPICIOUS:
        if (canSee) this._moveToward(player.x, player.y, this.speed * 0.4, dt, walls);
        else this._updatePatrol(dt, walls);
        break;
      case NEON.GUARD_STATE.INVESTIGATE:
        if (this._moveToward(this.targetX, this.targetY, NEON.CONFIG.GUARD_INVESTIGATE_SPEED, dt, walls)) {
          this.state = NEON.GUARD_STATE.SEARCH;
          this.searchTimer = NEON.CONFIG.GUARD_SEARCH_TIME;
          this.searchAngle = this.angle;
        }
        break;
      case NEON.GUARD_STATE.CHASE:
        this.alertIcon = '!';
        if (canSee && player) {
          this.lastKnownX = player.x;
          this.lastKnownY = player.y;
          if (this.weapon && this.fireCooldown <= 0) {
            this.state = NEON.GUARD_STATE.AIM;
            this.aimTimer = this.aimDelay * 0.7 + Math.random() * 0.1;
            this.aimTargetX = player.x;
            this.aimTargetY = player.y;
            break;
          }
        }
        if (this._moveToward(this.lastKnownX, this.lastKnownY, this.chaseSpeed, dt, walls)) {
          if (!canSee) {
            this.state = NEON.GUARD_STATE.SEARCH;
            this.searchTimer = NEON.CONFIG.GUARD_SEARCH_TIME;
            this.searchAngle = this.angle;
          }
        }
        break;
      case NEON.GUARD_STATE.AIM:
        this.alertIcon = '!';
        if (player && canSee) {
          this.aimTargetX = player.x;
          this.aimTargetY = player.y;
          this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        } else if (!canSee) {
          this.state = NEON.GUARD_STATE.CHASE;
          break;
        }
        this.aimTimer -= dt;
        if (this.aimTimer <= 0 && this.weapon && bullets && this.fireCooldown <= 0) {
          var stillSee = player && NEON.Collision.inVisionCone(
            this.x, this.y, this.angle, visionA, visionR, player.x, player.y, walls
          );
          if (stillSee) {
            var ang = Math.atan2(this.aimTargetY - this.y, this.aimTargetX - this.x);
            // accuracy miss offset
            if (Math.random() > this.accuracy) ang += (Math.random() - 0.5) * 0.35;
            bullets.fire(this.x, this.y, ang, this.weapon, this);
            shotSound = { x: this.x, y: this.y };
            if (this.weapon.burst > 1) {
              this.burstLeft = this.weapon.burst - 1;
              this.burstTimer = this.weapon.burstGap || 0.08;
            }
            this.fireCooldown = this.weapon.fireRate;
          }
          this.state = NEON.GUARD_STATE.CHASE;
        }
        break;
      case NEON.GUARD_STATE.SEARCH:
        this.alertIcon = '?';
        this.searchTimer -= dt;
        this.angle = this.searchAngle + Math.sin(this.searchTimer * 3) * 1.2;
        if (this.searchTimer <= 0) {
          this.state = NEON.GUARD_STATE.RETURN;
          this.alertIcon = '';
          this.suspicion = 0;
        }
        break;
      case NEON.GUARD_STATE.RETURN:
        this.alertIcon = '';
        var nearest = this._nearestPatrolPoint();
        if (this._moveToward(nearest.x, nearest.y, this.speed, dt, walls)) {
          this.state = NEON.GUARD_STATE.PATROL;
          this.patrolIndex = nearest.index;
        }
        break;
      default:
        break;
    }

    var caught = player && !this.weapon && this.state === NEON.GUARD_STATE.CHASE &&
      NEON.Collision.circleCircle(this.x, this.y, this.radius, player.x, player.y, player.radius) &&
      player.invuln <= 0;

    // Melee catch also if very close while chasing even with weapon
    if (player && this.state === NEON.GUARD_STATE.CHASE &&
        NEON.Collision.dist(this.x, this.y, player.x, player.y) < 14 && player.invuln <= 0) {
      caught = true;
    }

    return {
      seeing: canSee,
      chasing: this.state === NEON.GUARD_STATE.CHASE || this.state === NEON.GUARD_STATE.AIM,
      caught: caught,
      shotSound: shotSound
    };
  }

  _updatePatrol(dt, walls) {
    if (!this.patrol.length) return;
    if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      return;
    }
    var pt = this.patrol[this.patrolIndex];
    if (this._moveToward(pt.x, pt.y, this.speed, dt, walls)) {
      if (this.waitAt.indexOf(this.patrolIndex) !== -1) {
        this.waitTimer = NEON.CONFIG.GUARD_WAIT_TIME;
      }
      this.patrolIndex = (this.patrolIndex + 1) % this.patrol.length;
    }
  }

  _nearestPatrolPoint() {
    var best = 0;
    var bestD = Infinity;
    for (var i = 0; i < this.patrol.length; i++) {
      var d = NEON.Collision.distSq(this.x, this.y, this.patrol[i].x, this.patrol[i].y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return { x: this.patrol[best].x, y: this.patrol[best].y, index: best };
  }

  draw(ctx) {
    var alerted = this.state === NEON.GUARD_STATE.CHASE || this.state === NEON.GUARD_STATE.AIM;
    var range = this.visionRange;
    var half = this.visionAngle / 2;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.arc(this.x, this.y, range, this.angle - half, this.angle + half);
    ctx.closePath();
    ctx.fillStyle = alerted ? NEON.COLORS.visionAlert : NEON.COLORS.vision;
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(16,16,16,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Aim telegraph
    if (this.state === NEON.GUARD_STATE.AIM) {
      ctx.strokeStyle = 'rgba(255, 113, 108, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.aimTargetX, this.aimTargetY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(16,16,16,0.3)';
    ctx.beginPath();
    ctx.ellipse(this.x + 2, this.y + this.radius + 2, this.radius * 0.8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    var color = alerted ? NEON.COLORS.guard :
      (this.state === NEON.GUARD_STATE.SUSPICIOUS || this.state === NEON.GUARD_STATE.INVESTIGATE || this.state === NEON.GUARD_STATE.SEARCH)
        ? NEON.COLORS.guardSuspicious : '#ff8f8a';

    ctx.fillStyle = color;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Weapon
    if (this.weapon) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = NEON.COLORS.ink;
      ctx.fillRect(6, -2, 14, 4);
      ctx.fillStyle = this.weapon.color;
      ctx.fillRect(16, -1.5, 6, 3);
      ctx.restore();
    }

    ctx.fillStyle = NEON.COLORS.ink;
    ctx.beginPath();
    ctx.arc(this.x - 3.5, this.y - 2, 1.8, 0, Math.PI * 2);
    ctx.arc(this.x + 3.5, this.y - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (this.alertIcon) {
      var label = this.state === NEON.GUARD_STATE.AIM ? 'AIM' : this.alertIcon;
      var bw = label === 'AIM' ? 32 : 22;
      var bh = 18;
      var bx = this.x - bw / 2;
      var by = this.y - this.radius - bh - 6;
      ctx.fillStyle = alerted ? NEON.COLORS.guard : NEON.COLORS.guardSuspicious;
      ctx.strokeStyle = NEON.COLORS.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 6);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 10px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = NEON.COLORS.ink;
      ctx.fillText(label, this.x, by + 13);
      ctx.textAlign = 'left';
    }
  }
};

/* ---------- Security Camera ---------- */
NEON.SecurityCamera = class SecurityCamera {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.center = data.center != null ? data.center : data.startAngle || 0;
    this.angle = data.startAngle || 0;
    this.sweep = data.sweep != null ? data.sweep : 1.0;
    this.range = data.range || NEON.CONFIG.CAMERA_RANGE;
    this.dir = 1;
    this.disabled = false;
    this.disableTimer = 0;
    this.detecting = false;
  }

  reset() {
    this.disabled = false;
    this.disableTimer = 0;
    this.detecting = false;
    this.dir = 1;
  }

  disable(duration) {
    this.disabled = true;
    this.disableTimer = duration || NEON.CONFIG.EMP_DURATION;
  }

  update(dt, player, walls, lockdown) {
    if (this.disabled) {
      this.disableTimer -= dt;
      if (this.disableTimer <= 0) this.disabled = false;
      this.detecting = false;
      return false;
    }
    var speed = NEON.CONFIG.CAMERA_SWEEP_SPEED * (lockdown ? 1.8 : 1) * this.sweep;
    this.angle += this.dir * speed * dt;
    var maxOff = this.sweep * 0.7;
    if (this.angle > this.center + maxOff) { this.angle = this.center + maxOff; this.dir = -1; }
    else if (this.angle < this.center - maxOff) { this.angle = this.center - maxOff; this.dir = 1; }

    this.detecting = false;
    if (!player || player.invuln > 0) return false;
    var mult = player.cloaked ? NEON.CONFIG.CLOAK_DETECT_MULT : 1;
    var seen = NEON.Collision.inVisionCone(
      this.x, this.y, this.angle, NEON.CONFIG.CAMERA_ANGLE, this.range, player.x, player.y, walls
    );
    if (seen) {
      this.detecting = true;
      return NEON.CONFIG.CAMERA_DETECT_RATE * mult * dt;
    }
    return 0;
  }

  draw(ctx) {
    var half = NEON.CONFIG.CAMERA_ANGLE / 2;
    if (!this.disabled) {
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.arc(this.x, this.y, this.range, this.angle - half, this.angle + half);
      ctx.closePath();
      ctx.fillStyle = this.detecting ? 'rgba(255, 191, 105, 0.28)' : 'rgba(255, 191, 105, 0.12)';
      ctx.fill();
    }
    ctx.fillStyle = this.disabled ? '#888' : NEON.COLORS.camera;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!this.disabled) {
      ctx.fillStyle = NEON.COLORS.guard;
      ctx.beginPath();
      ctx.arc(this.x + 6, this.y - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + Math.cos(this.angle) * 14, this.y + Math.sin(this.angle) * 14);
    ctx.stroke();
  }
};

/* ---------- Turret ---------- */
NEON.Turret = class Turret {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.angle = 0;
    this.weapon = NEON.WEAPONS.TURRET;
    this.aimDelay = data.aimDelay || 0.9;
    this.aimTimer = 0;
    this.cooldown = 0;
    this.disabled = false;
    this.disableTimer = 0;
    this.aiming = false;
    this.range = 240;
  }

  disable(d) {
    this.disabled = true;
    this.disableTimer = d || NEON.CONFIG.EMP_DURATION;
    this.aiming = false;
  }

  update(dt, player, walls, bullets) {
    if (this.disabled) {
      this.disableTimer -= dt;
      if (this.disableTimer <= 0) this.disabled = false;
      return null;
    }
    if (this.cooldown > 0) this.cooldown -= dt;
    if (!player) return null;
    var canSee = NEON.Collision.inVisionCone(
      this.x, this.y, this.angle, Math.PI * 1.5, this.range, player.x, player.y, walls
    );
    // Face player if in range and LOS
    var dist = NEON.Collision.dist(this.x, this.y, player.x, player.y);
    var los = dist < this.range && !NEON.Collision.lineBlocked(this.x, this.y, player.x, player.y, walls);
    if (los && player.invuln <= 0 && !player.cloaked) {
      this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      if (!this.aiming) {
        this.aiming = true;
        this.aimTimer = this.aimDelay;
      }
      this.aimTimer -= dt;
      if (this.aimTimer <= 0 && this.cooldown <= 0 && bullets) {
        bullets.fire(this.x, this.y, this.angle, this.weapon, this);
        this.cooldown = this.weapon.fireRate;
        this.aimTimer = this.aimDelay * 0.5;
        return { x: this.x, y: this.y };
      }
    } else {
      this.aiming = false;
    }
    return null;
  }

  draw(ctx) {
    ctx.fillStyle = this.disabled ? '#888' : '#f8df64';
    ctx.strokeStyle = '#101010';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(this.x - 12, this.y - 12, 24, 24, 6);
    else ctx.rect(this.x - 12, this.y - 12, 24, 24);
    ctx.fill();
    ctx.stroke();
    if (this.aiming && !this.disabled) {
      ctx.strokeStyle = 'rgba(255,113,108,0.8)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + Math.cos(this.angle) * 80, this.y + Math.sin(this.angle) * 80);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = '#101010';
    ctx.fillRect(4, -3, 16, 6);
    ctx.restore();
  }
};

/* ---------- Drone ---------- */
NEON.Drone = class Drone {
  constructor(data) {
    this.x = data.x;
    this.y = data.y;
    this.patrol = data.patrol || [{ x: data.x, y: data.y }];
    this.patrolIndex = 0;
    this.angle = 0;
    this.weapon = NEON.WEAPONS.DRONE;
    this.aimDelay = data.aimDelay || 1.0;
    this.aimTimer = 0;
    this.cooldown = 0;
    this.disabled = false;
    this.disableTimer = 0;
    this.aiming = false;
    this.radius = 9;
  }

  disable(d) {
    this.disabled = true;
    this.disableTimer = d || NEON.CONFIG.EMP_DURATION;
  }

  update(dt, player, walls, bullets) {
    if (this.disabled) {
      this.disableTimer -= dt;
      if (this.disableTimer <= 0) this.disabled = false;
      return null;
    }
    if (this.cooldown > 0) this.cooldown -= dt;
    var pt = this.patrol[this.patrolIndex];
    var dx = pt.x - this.x;
    var dy = pt.y - this.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 1;
    if (dist < 6) this.patrolIndex = (this.patrolIndex + 1) % this.patrol.length;
    else {
      this.x += (dx / dist) * 70 * dt;
      this.y += (dy / dist) * 70 * dt;
      this.angle = Math.atan2(dy, dx);
    }
    if (!player || player.cloaked) { this.aiming = false; return null; }
    var los = NEON.Collision.dist(this.x, this.y, player.x, player.y) < 180 &&
      !NEON.Collision.lineBlocked(this.x, this.y, player.x, player.y, walls);
    if (los && player.invuln <= 0) {
      this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      if (!this.aiming) { this.aiming = true; this.aimTimer = this.aimDelay; }
      this.aimTimer -= dt;
      if (this.aimTimer <= 0 && this.cooldown <= 0 && bullets) {
        bullets.fire(this.x, this.y, this.angle, this.weapon, this);
        this.cooldown = this.weapon.fireRate;
        this.aimTimer = this.aimDelay * 0.6;
        return { x: this.x, y: this.y };
      }
    } else this.aiming = false;
    return null;
  }

  draw(ctx) {
    ctx.fillStyle = this.disabled ? '#888' : '#a889e8';
    ctx.strokeStyle = '#101010';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (this.aiming) {
      ctx.strokeStyle = 'rgba(168,137,232,0.8)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + Math.cos(this.angle) * 50, this.y + Math.sin(this.angle) * 50);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
};

export { NEON };
export default NEON;
