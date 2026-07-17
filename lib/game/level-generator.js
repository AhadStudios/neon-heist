import NEON from "./neon.js";
import "./config.js";
import "./difficulty.js";
import "./collision.js";
/**
 * NEON HEIST — Deterministic Procedural Level Generator
 * Validates reachability via flood-fill on a tile grid.
 */
NEON.LevelGenerator = (function () {
  var W = NEON.CONFIG.WORLD_W;
  var H = NEON.CONFIG.WORLD_H;
  var T = NEON.CONFIG.TILE;

  function mulberry32(a) {
    return function () {
      var t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seedFromLevel(level, attempt) {
    return (level * 7919 + (attempt || 0) * 104729 + 1337) >>> 0;
  }

  function borderWalls() {
    var t = 16;
    return [
      { x: 0, y: 0, w: W, h: t },
      { x: 0, y: H - t, w: W, h: t },
      { x: 0, y: 0, w: t, h: H },
      { x: W - t, y: 0, w: t, h: H }
    ];
  }

  function gridCols() { return Math.floor(W / T); }
  function gridRows() { return Math.floor(H / T); }

  function makeSolidGrid() {
    var cols = gridCols();
    var rows = gridRows();
    var g = [];
    for (var y = 0; y < rows; y++) {
      g[y] = [];
      for (var x = 0; x < cols; x++) g[y][x] = 1;
    }
    return g;
  }

  function carveRect(grid, gx, gy, gw, gh) {
    var rows = grid.length;
    var cols = grid[0].length;
    for (var y = gy; y < gy + gh && y < rows; y++) {
      for (var x = gx; x < gx + gw && x < cols; x++) {
        if (x > 0 && y > 0 && x < cols - 1 && y < rows - 1) grid[y][x] = 0;
      }
    }
  }

  function carveH(grid, x0, x1, y) {
    var a = Math.min(x0, x1);
    var b = Math.max(x0, x1);
    for (var x = a; x <= b; x++) {
      if (y > 0 && y < grid.length - 1 && x > 0 && x < grid[0].length - 1) grid[y][x] = 0;
    }
  }

  function carveV(grid, y0, y1, x) {
    var a = Math.min(y0, y1);
    var b = Math.max(y0, y1);
    for (var y = a; y <= b; y++) {
      if (x > 0 && x < grid[0].length - 1 && y > 0 && y < grid.length - 1) grid[y][x] = 0;
    }
  }

  function gridToWalls(grid) {
    var walls = borderWalls();
    var rows = grid.length;
    var cols = grid[0].length;
    var visited = [];
    var y, x;
    for (y = 0; y < rows; y++) {
      visited[y] = [];
      for (x = 0; x < cols; x++) visited[y][x] = false;
    }
    for (y = 1; y < rows - 1; y++) {
      for (x = 1; x < cols - 1; x++) {
        if (grid[y][x] !== 1 || visited[y][x]) continue;
        var w = 1;
        while (x + w < cols - 1 && grid[y][x + w] === 1 && !visited[y][x + w]) w++;
        var h = 1;
        var canGrow = true;
        while (canGrow && y + h < rows - 1) {
          for (var i = 0; i < w; i++) {
            if (grid[y + h][x + i] !== 1 || visited[y + h][x + i]) { canGrow = false; break; }
          }
          if (canGrow) h++;
        }
        for (var yy = 0; yy < h; yy++) {
          for (var xx = 0; xx < w; xx++) visited[y + yy][x + xx] = true;
        }
        // Skip outer border tiles already covered
        if (x === 0 || y === 0 || x + w >= cols || y + h >= rows) continue;
        walls.push({ x: x * T, y: y * T, w: w * T, h: h * T });
      }
    }
    return walls;
  }

  function cellCenter(gx, gy) {
    return { x: gx * T + T / 2, y: gy * T + T / 2 };
  }

  function walkable(grid, gx, gy) {
    return gy >= 0 && gx >= 0 && gy < grid.length && gx < grid[0].length && grid[gy][gx] === 0;
  }

  function floodReachable(grid, sx, sy) {
    var rows = grid.length;
    var cols = grid[0].length;
    var seen = [];
    var y, x;
    for (y = 0; y < rows; y++) {
      seen[y] = [];
      for (x = 0; x < cols; x++) seen[y][x] = false;
    }
    if (!walkable(grid, sx, sy)) return seen;
    var q = [{ x: sx, y: sy }];
    seen[sy][sx] = true;
    var qi = 0;
    while (qi < q.length) {
      var c = q[qi++];
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var d = 0; d < 4; d++) {
        var nx = c.x + dirs[d][0];
        var ny = c.y + dirs[d][1];
        if (walkable(grid, nx, ny) && !seen[ny][nx]) {
          seen[ny][nx] = true;
          q.push({ x: nx, y: ny });
        }
      }
    }
    return seen;
  }

  function pickWalkable(rng, grid, reachable, avoid) {
    var candidates = [];
    for (var y = 1; y < grid.length - 1; y++) {
      for (var x = 1; x < grid[0].length - 1; x++) {
        if (!reachable[y][x]) continue;
        var ok = true;
        if (avoid) {
          for (var i = 0; i < avoid.length; i++) {
            if (Math.abs(avoid[i].x - x) + Math.abs(avoid[i].y - y) < 3) { ok = false; break; }
          }
        }
        if (ok) candidates.push({ x: x, y: y });
      }
    }
    if (!candidates.length) return null;
    return candidates[Math.floor(rng() * candidates.length)];
  }

  function pointInWall(px, py, walls, r) {
    r = r || 10;
    for (var i = 0; i < walls.length; i++) {
      if (NEON.Collision.circleRect(px, py, r, walls[i])) return true;
    }
    return false;
  }

  function validateLevel(level, walls) {
    var pts = [level.spawn, level.keycard, level.terminal,
      { x: level.exit.x + level.exit.w / 2, y: level.exit.y + level.exit.h / 2 }];
    for (var i = 0; i < pts.length; i++) {
      if (pointInWall(pts[i].x, pts[i].y, walls, 12)) return false;
    }
    // Simple connectivity: sample path via grid from spawn
    var sx = Math.floor(level.spawn.x / T);
    var sy = Math.floor(level.spawn.y / T);
    // Rebuild approx grid from walls is expensive — use flood on open tiles check via circle samples
    var keyOk = !NEON.Collision.lineBlocked(level.spawn.x, level.spawn.y, level.keycard.x, level.keycard.y, walls, 40) ||
      manhattanReachable(level.spawn, level.keycard, walls);
    var termOk = manhattanReachable(level.keycard, level.terminal, walls);
    var exitOk = manhattanReachable(level.terminal, { x: level.exit.x + level.exit.w / 2, y: level.exit.y + level.exit.h / 2 }, walls);
    return keyOk && termOk && exitOk;
  }

  function manhattanReachable(a, b, walls) {
    // BFS on coarse grid avoiding wall cells
    var cols = gridCols();
    var rows = gridRows();
    var blocked = [];
    var y, x, i;
    for (y = 0; y < rows; y++) {
      blocked[y] = [];
      for (x = 0; x < cols; x++) {
        var cx = x * T + T / 2;
        var cy = y * T + T / 2;
        blocked[y][x] = false;
        for (i = 0; i < walls.length; i++) {
          if (NEON.Collision.pointInRect(cx, cy, walls[i])) { blocked[y][x] = true; break; }
        }
      }
    }
    var sx = NEON.clamp(Math.floor(a.x / T), 1, cols - 2);
    var sy = NEON.clamp(Math.floor(a.y / T), 1, rows - 2);
    var tx = NEON.clamp(Math.floor(b.x / T), 1, cols - 2);
    var ty = NEON.clamp(Math.floor(b.y / T), 1, rows - 2);
    if (blocked[sy][sx] || blocked[ty][tx]) return false;
    var seen = {};
    var q = [{ x: sx, y: sy }];
    seen[sx + ',' + sy] = true;
    var qi = 0;
    while (qi < q.length) {
      var c = q[qi++];
      if (c.x === tx && c.y === ty) return true;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var d = 0; d < 4; d++) {
        var nx = c.x + dirs[d][0];
        var ny = c.y + dirs[d][1];
        var key = nx + ',' + ny;
        if (nx < 1 || ny < 1 || nx >= cols - 1 || ny >= rows - 1) continue;
        if (blocked[ny][nx] || seen[key]) continue;
        seen[key] = true;
        q.push({ x: nx, y: ny });
      }
    }
    return false;
  }

  function fallbackLevel(levelNum, diff) {
    var base = NEON.HANDCRAFTED && NEON.HANDCRAFTED[Math.min(2, (levelNum - 1) % 3)];
    if (base) {
      var copy = JSON.parse(JSON.stringify(base));
      copy.id = levelNum;
      copy.name = diff.milestone ? diff.milestone.name : (diff.sector + ' ' + levelNum);
      copy.code = 'MISSION ' + (levelNum < 10 ? '0' : '') + levelNum;
      copy.timeLimit = diff.timeLimit;
      copy.diff = diff;
      return copy;
    }
    return null;
  }

  function generateOnce(levelNum, attempt) {
    var diff = NEON.getDifficultySettings(levelNum);
    var rng = mulberry32(seedFromLevel(levelNum, attempt));
    var grid = makeSolidGrid();
    var cols = gridCols();
    var rows = gridRows();

    var rooms = [];
    var roomN = diff.roomCount;
    var i;
    for (i = 0; i < roomN; i++) {
      var rw = 3 + Math.floor(rng() * (2 + Math.floor(diff.mapComplexity * 3)));
      var rh = 3 + Math.floor(rng() * (2 + Math.floor(diff.mapComplexity * 3)));
      var rx = 2 + Math.floor(rng() * (cols - rw - 4));
      var ry = 2 + Math.floor(rng() * (rows - rh - 4));
      carveRect(grid, rx, ry, rw, rh);
      rooms.push({
        x: rx, y: ry, w: rw, h: rh,
        cx: Math.floor(rx + rw / 2),
        cy: Math.floor(ry + rh / 2)
      });
    }

    // Connect rooms with L corridors
    for (i = 1; i < rooms.length; i++) {
      var a = rooms[i - 1];
      var b = rooms[i];
      if (rng() < 0.5) {
        carveH(grid, a.cx, b.cx, a.cy);
        carveV(grid, a.cy, b.cy, b.cx);
      } else {
        carveV(grid, a.cy, b.cy, a.cx);
        carveH(grid, a.cx, b.cx, b.cy);
      }
    }
    // Extra loops for complexity
    var loops = Math.floor(diff.mapComplexity * 3);
    for (i = 0; i < loops && rooms.length > 2; i++) {
      var r1 = rooms[Math.floor(rng() * rooms.length)];
      var r2 = rooms[Math.floor(rng() * rooms.length)];
      carveH(grid, r1.cx, r2.cx, r1.cy);
      carveV(grid, r1.cy, r2.cy, r2.cx);
    }

    var walls = gridToWalls(grid);
    var reach = floodReachable(grid, rooms[0].cx, rooms[0].cy);

    var spawnCell = pickWalkable(rng, grid, reach, null) || { x: rooms[0].cx, y: rooms[0].cy };
    var avoid = [spawnCell];
    var keyCell = pickWalkable(rng, grid, reach, avoid) || rooms[Math.min(1, rooms.length - 1)];
    avoid.push(keyCell);
    var termCell = pickWalkable(rng, grid, reach, avoid) || rooms[rooms.length - 1];
    avoid.push(termCell);
    var exitCell = pickWalkable(rng, grid, reach, avoid) || rooms[rooms.length - 1];

    var spawn = cellCenter(spawnCell.x, spawnCell.y);
    var keycard = cellCenter(keyCell.x, keyCell.y);
    var terminal = cellCenter(termCell.x, termCell.y);
    var exitC = cellCenter(exitCell.x, exitCell.y);

    var guards = [];
    for (i = 0; i < diff.guardCount; i++) {
      var room = rooms[1 + (i % Math.max(1, rooms.length - 1))];
      var gx = room.cx + (i % 2 === 0 ? -1 : 1);
      var gy = room.cy;
      if (!walkable(grid, gx, gy)) { gx = room.cx; gy = room.cy; }
      var c = cellCenter(gx, gy);
      // Skip if too close to spawn
      if (NEON.Collision.dist(c.x, c.y, spawn.x, spawn.y) < 100) continue;
      var patrol = [
        cellCenter(room.x + 1, room.y + 1),
        cellCenter(room.x + room.w - 2, room.y + 1),
        cellCenter(room.x + room.w - 2, room.y + room.h - 2),
        cellCenter(room.x + 1, room.y + room.h - 2)
      ];
      var weapon = 'NONE';
      if (rng() < diff.armedRatio && diff.weaponPool.length) {
        weapon = diff.weaponPool[Math.floor(rng() * diff.weaponPool.length)];
        if (weapon === 'NONE' && diff.armedRatio > 0.5) {
          weapon = diff.weaponPool[Math.min(1, diff.weaponPool.length - 1)];
        }
      }
      // Guarantee at least one armed unit when guns are introduced
      if (i === 0 && levelNum >= 15 && weapon === 'NONE') {
        var pool = diff.weaponPool.filter(function (w) { return w !== 'NONE'; });
        if (pool.length) weapon = pool[0];
      }
      guards.push({
        x: c.x, y: c.y, patrol: patrol, waitAt: [0],
        weapon: weapon,
        aimDelay: diff.aimDelay,
        accuracy: diff.accuracy,
        visionRange: diff.guardVisionRange,
        visionAngle: diff.guardVisionAngle,
        speed: diff.guardSpeed,
        chaseSpeed: diff.guardChaseSpeed
      });
    }

    var cameras = [];
    for (i = 0; i < diff.cameraCount; i++) {
      var cr = rooms[i % rooms.length];
      var cc = cellCenter(cr.cx, cr.cy);
      cameras.push({
        x: cc.x, y: cc.y,
        startAngle: rng() * Math.PI * 2,
        sweep: diff.cameraSweep,
        center: rng() * Math.PI * 2,
        range: diff.cameraRange
      });
    }

    var lasers = [];
    for (i = 0; i < diff.laserCount; i++) {
      var lr = rooms[(i + 2) % rooms.length];
      var horizontal = rng() < 0.5;
      if (horizontal) {
        lasers.push({
          x: lr.x * T + T, y: (lr.cy) * T + T / 2 - 4,
          w: Math.max(T, (lr.w - 2) * T), h: 8,
          period: diff.laserPeriod, duty: diff.laserDuty, phase: rng() * diff.laserPeriod
        });
      } else {
        lasers.push({
          x: (lr.cx) * T + T / 2 - 4, y: lr.y * T + T,
          w: 8, h: Math.max(T, (lr.h - 2) * T),
          period: diff.laserPeriod, duty: diff.laserDuty, phase: rng() * diff.laserPeriod
        });
      }
    }

    var turrets = [];
    for (i = 0; i < diff.turretCount; i++) {
      var tr = rooms[(i + 1) % rooms.length];
      var tc = cellCenter(tr.cx, tr.y + 1);
      turrets.push({ x: tc.x, y: tc.y, weapon: 'TURRET', aimDelay: diff.aimDelay * 0.9 });
    }

    var drones = [];
    for (i = 0; i < diff.droneCount; i++) {
      var dr = rooms[i % rooms.length];
      drones.push({
        x: cellCenter(dr.cx, dr.cy).x,
        y: cellCenter(dr.cx, dr.cy).y,
        patrol: [
          cellCenter(dr.x + 1, dr.cy),
          cellCenter(dr.x + dr.w - 2, dr.cy)
        ],
        weapon: 'DRONE',
        aimDelay: diff.aimDelay
      });
    }

    var powerups = [];
    var types = ['ENERGY', 'DECOY', 'EMP', 'CLOAK', 'MEDKIT'];
    var pCount = Math.floor(diff.powerupChance * 3);
    for (i = 0; i < pCount; i++) {
      if (rng() > diff.powerupChance) continue;
      var pc = pickWalkable(rng, grid, reach, avoid);
      if (!pc) continue;
      var pt = cellCenter(pc.x, pc.y);
      var ptype = types[Math.floor(rng() * types.length)];
      if (levelNum < 15 && ptype === 'MEDKIT') ptype = 'ENERGY';
      powerups.push({ type: ptype, x: pt.x, y: pt.y });
    }

    var name = diff.milestone ? diff.milestone.name : (diff.sector);
    if (!diff.milestone) name = diff.sector.replace(/_/g, ' ');

    var level = {
      id: levelNum,
      name: name,
      code: 'MISSION ' + (levelNum < 10 ? '0' : '') + levelNum,
      timeLimit: diff.timeLimit,
      walls: walls,
      spawn: spawn,
      keycard: keycard,
      terminal: terminal,
      exit: { x: exitC.x - 30, y: exitC.y - 30, w: 60, h: 60 },
      guards: guards,
      cameras: cameras,
      lasers: lasers,
      turrets: turrets,
      drones: drones,
      powerups: powerups,
      decor: [],
      diff: diff,
      distractMax: diff.distractMax,
      hackLength: diff.hackLength,
      hackTime: diff.hackTime
    };

    if (!validateLevel(level, walls)) return null;
    return level;
  }

  function generate(levelNum) {
    var diff = NEON.getDifficultySettings(levelNum);
    for (var attempt = 0; attempt < 12; attempt++) {
      var level = generateOnce(levelNum, attempt);
      if (level) return level;
    }
    var fb = fallbackLevel(levelNum, diff);
    if (fb) return fb;
    // Absolute minimal fallback
    return {
      id: levelNum,
      name: diff.sector,
      code: 'MISSION ' + levelNum,
      timeLimit: diff.timeLimit,
      walls: borderWalls().concat([
        { x: 300, y: 100, w: 16, h: 400 },
        { x: 600, y: 80, w: 16, h: 420 }
      ]),
      spawn: { x: 80, y: 320 },
      keycard: { x: 450, y: 160 },
      terminal: { x: 750, y: 320 },
      exit: { x: 860, y: 520, w: 60, h: 60 },
      guards: [
        { x: 400, y: 400, patrol: [{ x: 350, y: 400 }, { x: 500, y: 400 }], waitAt: [0], weapon: levelNum >= 15 ? 'PISTOL' : 'NONE' }
      ],
      cameras: [{ x: 480, y: 120, startAngle: Math.PI / 2, sweep: 1, center: Math.PI / 2 }],
      lasers: [],
      turrets: [],
      drones: [],
      powerups: [{ type: 'ENERGY', x: 200, y: 500 }],
      decor: [],
      diff: diff,
      distractMax: diff.distractMax,
      hackLength: diff.hackLength,
      hackTime: diff.hackTime
    };
  }

  return { generate: generate, seedFromLevel: seedFromLevel };
})();

export { NEON };
export default NEON;
