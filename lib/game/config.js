import NEON from "./neon.js";
/**
 * NEON HEIST — Configuration & Shared Constants
 */
NEON.STATES = {
  BOOT: 'BOOT',
  MAIN_MENU: 'MAIN_MENU',
  MISSION_BRIEFING: 'MISSION_BRIEFING',
  LEVEL_SELECT: 'LEVEL_SELECT',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  HACKING: 'HACKING',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  DEATH_TAUNT: 'DEATH_TAUNT',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY'
};

NEON.GAME_MODES = {
  STANDARD: 'standard',
  RAGE: 'rage'
};

NEON.CONFIG = {
  WORLD_W: 960,
  WORLD_H: 640,
  TILE: 32,

  PLAYER_RADIUS: 12,
  PLAYER_SPEED: 130,
  PLAYER_SPRINT_SPEED: 220,
  SPRINT_MAX: 100,
  SPRINT_DRAIN: 28,
  SPRINT_REGEN: 18,
  LIVES: 3,
  PLAYER_MAX_HEALTH: 100,
  HIT_INVULN: 0.65,
  DISTRACT_MAX: 3,
  DISTRACT_COOLDOWN: 1.2,
  DISTRACT_SPEED: 280,
  DISTRACT_RANGE: 160,
  DISTRACT_RADIUS: 90,
  INTERACT_DIST: 42,

  GUARD_RADIUS: 11,
  GUARD_SPEED: 70,
  GUARD_CHASE_SPEED: 145,
  GUARD_INVESTIGATE_SPEED: 100,
  GUARD_VISION_RANGE: 150,
  GUARD_VISION_ANGLE: Math.PI / 3.2,
  GUARD_DETECT_RATE: 45,
  GUARD_DETECT_SPRINT_MULT: 1.75,
  GUARD_FORGET_RATE: 25,
  GUARD_CATCH_DIST: 18,
  GUARD_SEARCH_TIME: 3.5,
  GUARD_WAIT_TIME: 0.8,

  CAMERA_RANGE: 130,
  CAMERA_ANGLE: Math.PI / 3.5,
  CAMERA_SWEEP_SPEED: 0.55,
  CAMERA_DETECT_RATE: 35,

  ALARM_DECAY: 6,
  ALARM_LASER: 40,
  ALARM_LOCKDOWN: 100,
  LOCKDOWN_CATCH_TIME: 6,
  LASER_CATCH_TIME: 1.4,

  CLOAK_DURATION: 5,
  EMP_DURATION: 6,
  CLOAK_DETECT_MULT: 0.15,

  SCORE_BASE: 1000,
  SCORE_TIME_FACTOR: 8,
  SCORE_STEALTH: 500,
  SCORE_HACK: 300,
  SCORE_LIFE: 200,
  SCORE_POWERUP: 75,
  SCORE_NO_CATCH: 400,
  SCORE_COMEBACK_3: 250,
  SCORE_COMEBACK_5: 500,
  SCORE_COMEBACK_8: 1000,
  RAGE_SCORE_MULT: 2.5,
  DEATH_TAUNT_MIN: 1.4,
  DEATH_TAUNT_MAX: 2.2,
  DEATH_TAUNT_SKIP: 0.5,

  HACK_SYMBOLS: ['▲', '●', '■', '◆'],
  HACK_BASE_LEN: 4,
  HACK_TIME: 12,
  HACK_MAX_MISTAKES: 3,

  STORAGE_KEY: 'neonHeistSave_v2'
};

NEON.RANKS = [
  { min: 7000, letter: 'S', title: 'Ghost Operative' },
  { min: 5000, letter: 'A', title: 'Elite Infiltrator' },
  { min: 3500, letter: 'B', title: 'Professional Thief' },
  { min: 2000, letter: 'C', title: 'Rookie Agent' },
  { min: 0, letter: 'D', title: 'Security Liability' }
];

NEON.COLORS = {
  bg: '#1a1a1a',
  floor: '#242424',
  grid: 'rgba(247, 243, 234, 0.06)',
  wall: '#f7f3ea',
  wallEdge: '#101010',
  player: '#61c9e8',
  guard: '#ff716c',
  guardSuspicious: '#ffbf69',
  vision: 'rgba(255, 113, 108, 0.16)',
  visionAlert: 'rgba(255, 113, 108, 0.28)',
  camera: '#ffbf69',
  laser: '#ff716c',
  keycard: '#c8f27c',
  terminal: '#a889e8',
  exit: '#c8f27c',
  exitLocked: '#888888',
  powerup: '#f8df64',
  ink: '#101010',
  paper: '#f7f3ea'
};

/**
 * Safe localStorage wrapper never throws.
 */
NEON.Storage = {
  load: function () {
    var defaults = {
      bestScore: 0,
      soundOn: true,
      unlockedLevel: 1,
      continueLevel: 1,
      completedLevels: 0,
      bestTime: null,
      levelStats: {},
      totalTime: 0,
      totalDetections: 0,
      livesLost: 0,
      hacksCompleted: 0,
      avgAlarmSum: 0,
      avgAlarmCount: 0,
      gameMode: 'standard',
      streamerSafe: true,
      checkpointLevel: 1,
      levelSafeCheckpoint: {},
      totalDeaths: 0,
      deathsByCause: {},
      currentDeathStreak: 0,
      highestDeathStreak: 0,
      deathsOnCurrentLevel: 0,
      rageModeResets: 0,
      assistOfferEnabled: false,
      comebackBonuses: {}
    };
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return defaults;
    }
    try {
      var raw = localStorage.getItem(NEON.CONFIG.STORAGE_KEY);
      if (!raw) {
        // migrate v1
        try {
          var v1 = localStorage.getItem('neonHeistSave_v1');
          if (v1) {
            var old = JSON.parse(v1);
            defaults.bestScore = old.bestScore || 0;
            defaults.soundOn = old.soundOn !== false;
            defaults.completedLevels = old.completedLevels || 0;
            defaults.unlockedLevel = Math.max(1, (old.completedLevels || 0) + 1);
            defaults.continueLevel = defaults.unlockedLevel;
            defaults.bestTime = old.bestTime || null;
          }
        } catch (e2) { /* ignore */ }
        return defaults;
      }
      var data = JSON.parse(raw);
      return {
        bestScore: typeof data.bestScore === 'number' ? data.bestScore : 0,
        soundOn: data.soundOn !== false,
        unlockedLevel: typeof data.unlockedLevel === 'number' ? data.unlockedLevel : 1,
        continueLevel: typeof data.continueLevel === 'number' ? data.continueLevel : 1,
        completedLevels: typeof data.completedLevels === 'number' ? data.completedLevels : 0,
        bestTime: typeof data.bestTime === 'number' ? data.bestTime : null,
        levelStats: data.levelStats && typeof data.levelStats === 'object' ? data.levelStats : {},
        totalTime: typeof data.totalTime === 'number' ? data.totalTime : 0,
        totalDetections: typeof data.totalDetections === 'number' ? data.totalDetections : 0,
        livesLost: typeof data.livesLost === 'number' ? data.livesLost : 0,
        hacksCompleted: typeof data.hacksCompleted === 'number' ? data.hacksCompleted : 0,
        avgAlarmSum: typeof data.avgAlarmSum === 'number' ? data.avgAlarmSum : 0,
        avgAlarmCount: typeof data.avgAlarmCount === 'number' ? data.avgAlarmCount : 0,
        gameMode: data.gameMode === 'rage' ? 'rage' : 'standard',
        streamerSafe: data.streamerSafe !== false,
        checkpointLevel: typeof data.checkpointLevel === 'number' ? data.checkpointLevel : 1,
        levelSafeCheckpoint: data.levelSafeCheckpoint && typeof data.levelSafeCheckpoint === 'object'
          ? data.levelSafeCheckpoint : {},
        totalDeaths: typeof data.totalDeaths === 'number' ? data.totalDeaths : 0,
        deathsByCause: data.deathsByCause && typeof data.deathsByCause === 'object' ? data.deathsByCause : {},
        currentDeathStreak: typeof data.currentDeathStreak === 'number' ? data.currentDeathStreak : 0,
        highestDeathStreak: typeof data.highestDeathStreak === 'number' ? data.highestDeathStreak : 0,
        deathsOnCurrentLevel: typeof data.deathsOnCurrentLevel === 'number' ? data.deathsOnCurrentLevel : 0,
        rageModeResets: typeof data.rageModeResets === 'number' ? data.rageModeResets : 0,
        assistOfferEnabled: !!data.assistOfferEnabled,
        comebackBonuses: data.comebackBonuses && typeof data.comebackBonuses === 'object'
          ? data.comebackBonuses : {}
      };
    } catch (e) {
      return defaults;
    }
  },

  save: function (data) {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(NEON.CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch (e) { /* ignore */ }
  },

  update: function (partial) {
    var cur = this.load();
    for (var k in partial) {
      if (Object.prototype.hasOwnProperty.call(partial, k)) {
        cur[k] = partial[k];
      }
    }
    this.save(cur);
    return cur;
  },

  resetProgress: function () {
    var sound = this.load().soundOn;
    var fresh = this.load();
    // reload defaults
    try { localStorage.removeItem(NEON.CONFIG.STORAGE_KEY); } catch (e) { /* ignore */ }
    var d = this.load();
    d.soundOn = sound;
    this.save(d);
    return d;
  }
};

NEON.formatTime = function (seconds) {
  var s = Math.max(0, Math.floor(seconds));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
};

NEON.getRank = function (score) {
  var ranks = NEON.RANKS;
  for (var i = 0; i < ranks.length; i++) {
    if (score >= ranks[i].min) return ranks[i];
  }
  return ranks[ranks.length - 1];
};

NEON.clamp = function (v, min, max) {
  return v < min ? min : v > max ? max : v;
};

NEON.lerp = function (a, b, t) {
  return a + (b - a) * t;
};

NEON.angleDiff = function (a, b) {
  var d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

export { NEON };
export default NEON;
