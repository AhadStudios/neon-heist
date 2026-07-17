import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Collision Helpers
 * Rectangle and circle-based collision utilities.
 */
NEON.Collision = {
  /** Axis-aligned rectangle overlap */
  rectRect: function (a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  },

  /** Circle vs rectangle (circle center + radius) */
  circleRect: function (cx, cy, r, rect) {
    var nearestX = NEON.clamp(cx, rect.x, rect.x + rect.w);
    var nearestY = NEON.clamp(cy, rect.y, rect.y + rect.h);
    var dx = cx - nearestX;
    var dy = cy - nearestY;
    return dx * dx + dy * dy < r * r;
  },

  /** Two circles */
  circleCircle: function (x1, y1, r1, x2, y2, r2) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    var rr = r1 + r2;
    return dx * dx + dy * dy < rr * rr;
  },

  /** Distance between two points */
  dist: function (x1, y1, x2, y2) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  },

  distSq: function (x1, y1, x2, y2) {
    var dx = x1 - x2;
    var dy = y1 - y2;
    return dx * dx + dy * dy;
  },

  /**
   * Resolve circle against walls — returns corrected position.
   * Separates X then Y for sliding along walls.
   */
  resolveCircleWalls: function (x, y, r, walls, dx, dy) {
    var nx = x + dx;
    var ny = y;

    for (var i = 0; i < walls.length; i++) {
      if (this.circleRect(nx, ny, r, walls[i])) {
        if (dx > 0) nx = walls[i].x - r;
        else if (dx < 0) nx = walls[i].x + walls[i].w + r;
        else nx = x;
      }
    }

    ny = y + dy;
    for (var j = 0; j < walls.length; j++) {
      if (this.circleRect(nx, ny, r, walls[j])) {
        if (dy > 0) ny = walls[j].y - r;
        else if (dy < 0) ny = walls[j].y + walls[j].h + r;
        else ny = y;
      }
    }

    return { x: nx, y: ny };
  },

  /** Point inside rectangle */
  pointInRect: function (px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  },

  /**
   * Ray vs walls — returns true if line of sight is blocked.
   * Samples along the segment for practical vision blocking.
   */
  lineBlocked: function (x1, y1, x2, y2, walls, steps) {
    steps = steps || 12;
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      var px = x1 + (x2 - x1) * t;
      var py = y1 + (y2 - y1) * t;
      for (var w = 0; w < walls.length; w++) {
        if (this.pointInRect(px, py, walls[w])) return true;
      }
    }
    return false;
  },

  /**
   * Is target inside a vision cone?
   * angle = facing direction in radians
   * fov = full field of view in radians
   */
  inVisionCone: function (ox, oy, angle, fov, range, tx, ty, walls) {
    var d = this.dist(ox, oy, tx, ty);
    if (d > range || d < 1) return false;

    var toTarget = Math.atan2(ty - oy, tx - ox);
    var diff = Math.abs(NEON.angleDiff(angle, toTarget));
    if (diff > fov / 2) return false;

    if (walls && this.lineBlocked(ox, oy, tx, ty, walls)) return false;
    return true;
  },

  /** Circle vs laser rectangle zone */
  circleInLaser: function (cx, cy, r, laser) {
    return this.circleRect(cx, cy, r, laser);
  }
};

export { NEON };
export default NEON;
