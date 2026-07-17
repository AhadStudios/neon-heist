import NEON from "./neon.js";
import "./config.js";
/**
 * NEON HEIST — Difficulty Curve (Levels 1–100)
 */
NEON.TOTAL_LEVELS = 100;

NEON.MILESTONES = {
  10: { name: 'FIRST VAULT', badge: 'MILESTONE' },
  20: { name: 'CAMERA MAZE', badge: 'MILESTONE' },
  30: { name: 'ARMED RESPONSE', badge: 'ARMED SECURITY' },
  40: { name: 'THE DATA PRISON', badge: 'MILESTONE' },
  50: { name: 'MILITARY FIREWALL', badge: 'MILITARY' },
  60: { name: 'DEEP VAULT', badge: 'DEEP VAULT' },
  70: { name: 'DRONE PROTOCOL', badge: 'DRONES ACTIVE' },
  80: { name: 'ZERO ACCESS', badge: 'TURRETS ONLINE' },
  90: { name: 'DEATH PROTOCOL', badge: 'EXTREME THREAT' },
  100: { name: 'THE IMPOSSIBLE VAULT', badge: 'FINAL HEIST' }
};

NEON.SECTOR_NAMES = [
  'TRAINING SECTOR', 'SECURITY WING', 'DATA COMPLEX', 'RESTRICTED LABS',
  'MILITARY NETWORK', 'DEEP VAULT', 'BLACK OPERATIONS', 'ZERO ACCESS',
  'DEATH PROTOCOL', 'FINAL ASCENT'
];

/**
 * @param {number} levelNumber 1-based (1..100)
 */
NEON.getDifficultySettings = function (levelNumber) {
  var n = NEON.clamp(levelNumber, 1, 100);
  var t = (n - 1) / 99; // 0..1

  function ease(x) { return x * x * (3 - 2 * x); }
  var e = ease(t);

  var guardCount = Math.round(NEON.lerp(2, 8, e));
  var cameraCount = Math.round(NEON.lerp(1, 5, e));
  var laserCount = n < 11 ? 0 : Math.round(NEON.lerp(0, 5, ease(Math.max(0, (n - 10) / 90))));

  var armedRatio = 0;
  if (n >= 15) armedRatio = NEON.lerp(0.2, 0.85, ease((n - 15) / 85));

  var weaponPool = ['NONE'];
  if (n >= 15) weaponPool = ['NONE', 'PISTOL'];
  if (n >= 30) weaponPool = ['NONE', 'PISTOL', 'BURST'];
  if (n >= 50) weaponPool = ['PISTOL', 'BURST', 'RIFLE'];
  if (n >= 70) weaponPool = ['BURST', 'RIFLE'];
  if (n >= 90) weaponPool = ['BURST', 'RIFLE'];

  var droneCount = n < 50 ? 0 : Math.min(3, Math.floor((n - 45) / 15));
  var turretCount = n < 70 ? 0 : Math.min(3, Math.floor((n - 65) / 12));

  return {
    level: n,
    sector: NEON.SECTOR_NAMES[Math.min(9, Math.floor((n - 1) / 10))],
    mapComplexity: NEON.lerp(0.25, 1, e),
    roomCount: Math.round(NEON.lerp(3, 8, e)),
    guardCount: guardCount,
    guardSpeed: NEON.clamp(NEON.lerp(60, 110, e), 55, 115),
    guardChaseSpeed: NEON.clamp(NEON.lerp(120, 175, e), 110, 180),
    guardVisionRange: NEON.clamp(NEON.lerp(120, 190, e), 110, 200),
    guardVisionAngle: NEON.clamp(NEON.lerp(Math.PI / 3.4, Math.PI / 2.6, e), Math.PI / 3.6, Math.PI / 2.4),
    guardDetectRate: NEON.lerp(35, 70, e),
    guardForgetRate: NEON.lerp(30, 14, e),
    guardSearchTime: NEON.lerp(3.2, 5.5, e),
    cameraCount: cameraCount,
    cameraSweep: NEON.lerp(0.45, 1.15, e),
    cameraRange: NEON.lerp(110, 160, e),
    laserCount: laserCount,
    laserDuty: NEON.lerp(0.4, 0.7, e),
    laserPeriod: NEON.lerp(2.8, 1.6, e),
    hackLength: Math.min(8, NEON.CONFIG.HACK_BASE_LEN + Math.floor(n / 20)),
    hackTime: Math.max(7, NEON.CONFIG.HACK_TIME + 2 - Math.floor(n / 15)),
    distractMax: n < 40 ? 3 : n < 70 ? 2 : 1,
    powerupChance: NEON.lerp(0.9, 0.25, e),
    armedRatio: armedRatio,
    weaponPool: weaponPool,
    aimDelay: NEON.clamp(NEON.lerp(1.15, 0.55, e), 0.5, 1.25),
    accuracy: NEON.clamp(NEON.lerp(0.55, 0.92, e), 0.5, 0.95),
    alarmDecay: NEON.lerp(7, 3.5, e),
    timeLimit: Math.round(NEON.lerp(200, 140, e)),
    droneCount: droneCount,
    turretCount: turretCount,
    keycardCount: n >= 40 && n % 10 === 0 ? 2 : 1,
    terminalCount: n >= 55 && n % 20 === 0 ? 2 : 1,
    scoreMult: 1 + e * 1.5,
    milestone: NEON.MILESTONES[n] || null,
    threatBadges: []
  };
};

NEON.getDifficultySettings = (function (orig) {
  return function (levelNumber) {
    var d = orig(levelNumber);
    if (levelNumber >= 15) d.threatBadges.push('ARMED SECURITY');
    if (levelNumber >= 50) d.threatBadges.push('DRONES ACTIVE');
    if (levelNumber >= 70) d.threatBadges.push('TURRETS ONLINE');
    if (levelNumber >= 90) d.threatBadges.push('EXTREME THREAT');
    return d;
  };
})(NEON.getDifficultySettings);

export { NEON };
export default NEON;
