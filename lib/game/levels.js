import NEON from "./neon.js";
import "./config.js";
import "./difficulty.js";
import "./level-generator.js";
/**
 * NEON HEIST — Level Definitions
 * World size: 960 x 640. Walls are axis-aligned rectangles.
 */
(function () {
  var W = NEON.CONFIG.WORLD_W;
  var H = NEON.CONFIG.WORLD_H;
  var T = NEON.CONFIG.TILE;

  function borderWalls() {
    var t = 16;
    return [
      { x: 0, y: 0, w: W, h: t },
      { x: 0, y: H - t, w: W, h: t },
      { x: 0, y: 0, w: t, h: H },
      { x: W - t, y: 0, w: t, h: H }
    ];
  }

  NEON.LEVELS = [
    /* ========== LEVEL 1 — ENTRY SECTOR ========== */
    {
      id: 1,
      name: 'ENTRY SECTOR',
      code: 'MISSION 01',
      timeLimit: 180,
      walls: borderWalls().concat([
        { x: 200, y: 80, w: 16, h: 200 },
        { x: 200, y: 360, w: 16, h: 200 },
        { x: 200, y: 280, w: 160, h: 16 },
        { x: 440, y: 120, w: 16, h: 180 },
        { x: 440, y: 360, w: 16, h: 180 },
        { x: 456, y: 200, w: 200, h: 16 },
        { x: 700, y: 80, w: 16, h: 220 },
        { x: 700, y: 380, w: 16, h: 180 },
        { x: 300, y: 480, w: 280, h: 16 }
      ]),
      spawn: { x: 80, y: 320 },
      keycard: { x: 320, y: 160 },
      terminal: { x: 560, y: 320 },
      exit: { x: 860, y: 520, w: 60, h: 60 },
      guards: [
        {
          x: 320, y: 400,
          patrol: [
            { x: 280, y: 400 },
            { x: 400, y: 400 },
            { x: 400, y: 520 },
            { x: 280, y: 520 }
          ],
          waitAt: [1]
        },
        {
          x: 580, y: 140,
          patrol: [
            { x: 520, y: 140 },
            { x: 660, y: 140 },
            { x: 660, y: 280 },
            { x: 520, y: 280 }
          ],
          waitAt: [0, 2]
        }
      ],
      cameras: [
        { x: 420, y: 100, startAngle: Math.PI / 2, sweep: 1.0, center: Math.PI / 2 }
      ],
      lasers: [],
      powerups: [
        { type: 'ENERGY', x: 250, y: 520 },
        { type: 'DECOY', x: 780, y: 200 }
      ],
      decor: [
        { x: 100, y: 100, w: 40, h: 40 },
        { x: 800, y: 100, w: 50, h: 30 }
      ]
    },

    /* ========== LEVEL 2 — DATA LAB ========== */
    {
      id: 2,
      name: 'DATA LAB',
      code: 'MISSION 02',
      timeLimit: 210,
      walls: borderWalls().concat([
        { x: 160, y: 80, w: 16, h: 160 },
        { x: 160, y: 320, w: 16, h: 220 },
        { x: 176, y: 240, w: 120, h: 16 },
        { x: 320, y: 80, w: 16, h: 200 },
        { x: 320, y: 360, w: 16, h: 200 },
        { x: 336, y: 160, w: 180, h: 16 },
        { x: 480, y: 176, w: 16, h: 140 },
        { x: 480, y: 400, w: 16, h: 160 },
        { x: 496, y: 320, w: 160, h: 16 },
        { x: 640, y: 80, w: 16, h: 180 },
        { x: 640, y: 340, w: 16, h: 220 },
        { x: 656, y: 240, w: 140, h: 16 },
        { x: 240, y: 480, w: 200, h: 16 },
        { x: 720, y: 400, w: 120, h: 16 },
        { x: 400, y: 520, w: 16, h: 100 }
      ]),
      spawn: { x: 70, y: 200 },
      keycard: { x: 400, y: 100 },
      terminal: { x: 780, y: 480 },
      exit: { x: 70, y: 520, w: 60, h: 60 },
      guards: [
        {
          x: 240, y: 360,
          patrol: [
            { x: 220, y: 300 },
            { x: 300, y: 300 },
            { x: 300, y: 440 },
            { x: 220, y: 440 }
          ],
          waitAt: [0]
        },
        {
          x: 520, y: 200,
          patrol: [
            { x: 520, y: 200 },
            { x: 600, y: 200 },
            { x: 600, y: 280 },
            { x: 520, y: 280 }
          ],
          waitAt: [1, 3]
        },
        {
          x: 720, y: 160,
          patrol: [
            { x: 700, y: 120 },
            { x: 860, y: 120 },
            { x: 860, y: 300 },
            { x: 700, y: 300 }
          ],
          waitAt: [2]
        }
      ],
      cameras: [
        { x: 300, y: 300, startAngle: 0, sweep: 1.1, center: 0 },
        { x: 700, y: 480, startAngle: -Math.PI / 2, sweep: 0.9, center: -Math.PI / 2 }
      ],
      lasers: [
        { x: 500, y: 180, w: 100, h: 8, period: 2.5, duty: 0.55, phase: 0 }
      ],
      powerups: [
        { type: 'EMP', x: 240, y: 120 },
        { type: 'CLOAK', x: 560, y: 520 },
        { type: 'ENERGY', x: 860, y: 80 }
      ],
      decor: [
        { x: 200, y: 400, w: 30, h: 30 },
        { x: 800, y: 200, w: 40, h: 40 }
      ]
    },

    /* ========== LEVEL 3 — BLACK VAULT ========== */
    {
      id: 3,
      name: 'BLACK VAULT',
      code: 'MISSION 03',
      timeLimit: 240,
      walls: borderWalls().concat([
        { x: 140, y: 80, w: 16, h: 140 },
        { x: 140, y: 280, w: 16, h: 280 },
        { x: 156, y: 220, w: 100, h: 16 },
        { x: 280, y: 80, w: 16, h: 200 },
        { x: 280, y: 360, w: 16, h: 200 },
        { x: 296, y: 280, w: 140, h: 16 },
        { x: 420, y: 80, w: 16, h: 160 },
        { x: 420, y: 320, w: 16, h: 240 },
        { x: 436, y: 240, w: 120, h: 16 },
        { x: 560, y: 100, w: 16, h: 180 },
        { x: 560, y: 360, w: 16, h: 200 },
        { x: 576, y: 280, w: 160, h: 16 },
        { x: 700, y: 80, w: 16, h: 160 },
        { x: 700, y: 320, w: 16, h: 240 },
        { x: 716, y: 200, w: 120, h: 16 },
        { x: 200, y: 480, w: 180, h: 16 },
        { x: 480, y: 480, w: 160, h: 16 },
        { x: 340, y: 160, w: 60, h: 16 },
        { x: 600, y: 400, w: 80, h: 16 }
      ]),
      spawn: { x: 70, y: 100 },
      keycard: { x: 360, y: 520 },
      terminal: { x: 820, y: 120 },
      exit: { x: 820, y: 520, w: 70, h: 60 },
      guards: [
        {
          x: 200, y: 160,
          patrol: [
            { x: 180, y: 120 },
            { x: 260, y: 120 },
            { x: 260, y: 200 },
            { x: 180, y: 200 }
          ],
          waitAt: [0]
        },
        {
          x: 360, y: 360,
          patrol: [
            { x: 320, y: 340 },
            { x: 400, y: 340 },
            { x: 400, y: 440 },
            { x: 320, y: 440 }
          ],
          waitAt: [1, 3]
        },
        {
          x: 620, y: 180,
          patrol: [
            { x: 600, y: 140 },
            { x: 680, y: 140 },
            { x: 680, y: 250 },
            { x: 600, y: 250 }
          ],
          waitAt: [2]
        },
        {
          x: 760, y: 400,
          patrol: [
            { x: 740, y: 360 },
            { x: 880, y: 360 },
            { x: 880, y: 500 },
            { x: 740, y: 500 }
          ],
          waitAt: [0, 2]
        }
      ],
      cameras: [
        { x: 250, y: 300, startAngle: Math.PI / 4, sweep: 1.2, center: Math.PI / 4 },
        { x: 500, y: 160, startAngle: Math.PI, sweep: 1.0, center: Math.PI },
        { x: 650, y: 500, startAngle: -Math.PI / 3, sweep: 1.1, center: -Math.PI / 3 }
      ],
      lasers: [
        { x: 300, y: 300, w: 110, h: 8, period: 2.2, duty: 0.5, phase: 0 },
        { x: 580, y: 200, w: 8, h: 70, period: 2.8, duty: 0.45, phase: 1.0 },
        { x: 740, y: 280, w: 90, h: 8, period: 1.8, duty: 0.6, phase: 0.5 }
      ],
      powerups: [
        { type: 'EMP', x: 200, y: 400 },
        { type: 'CLOAK', x: 500, y: 100 },
        { type: 'ENERGY', x: 500, y: 400 },
        { type: 'DECOY', x: 860, y: 280 }
      ],
      decor: [
        { x: 100, y: 400, w: 30, h: 30 },
        { x: 450, y: 360, w: 40, h: 20 },
        { x: 780, y: 200, w: 30, h: 30 }
      ]
    }
  ];

  // Keep early handcrafted layouts as templates / early missions
  NEON.HANDCRAFTED = NEON.LEVELS;
  NEON.LEVEL_COUNT = NEON.TOTAL_LEVELS || 100;

  /**
   * @param {number} index 0-based (0 = level 1, 99 = level 100)
   */
  NEON.getLevel = function (index) {
    var total = NEON.LEVEL_COUNT;
    if (index < 0 || index >= total) return null;
    var levelNum = index + 1;

    // Levels 1–3: handcrafted
    if (index < NEON.HANDCRAFTED.length && levelNum <= 3) {
      var copy = JSON.parse(JSON.stringify(NEON.HANDCRAFTED[index]));
      copy.diff = NEON.getDifficultySettings(levelNum);
      copy.distractMax = copy.diff.distractMax;
      copy.hackLength = copy.diff.hackLength;
      copy.hackTime = copy.diff.hackTime;
      // Ensure weapon field on early guards
      for (var g = 0; g < copy.guards.length; g++) {
        if (!copy.guards[g].weapon) copy.guards[g].weapon = 'NONE';
      }
      copy.turrets = copy.turrets || [];
      copy.drones = copy.drones || [];
      return copy;
    }

    // Milestone 100 gets special generation with more retries / denser settings
    if (levelNum === 100) {
      var finalLevel = NEON.LevelGenerator.generate(100);
      finalLevel.name = 'THE IMPOSSIBLE VAULT';
      finalLevel.code = 'MISSION 100';
      return finalLevel;
    }

    return NEON.LevelGenerator.generate(levelNum);
  };
})();

export { NEON };
export default NEON;
