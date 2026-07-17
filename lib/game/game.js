import NEON from "./neon.js";
import "./config.js";
import "./collision.js";
import "./input.js";
import "./audio.js";
import "./particles.js";
import "./difficulty.js";
import "./weapons.js";
import "./level-generator.js";
import "./levels.js";
import "./player.js";
import "./guard.js";
import "./hacking.js";
import "./ui.js";
import "./death-taunts.js";
/**
 * NEON HEIST — Main Game Controller
 * State machine, world update, rendering, and game loop.
 */
NEON.Game = class Game {
  constructor(canvas, options) {
    options = options || {};
    this.options = options;
    this.canvas = canvas || document.getElementById('game-canvas');
    if (!this.canvas) {
      throw new Error('NEON HEIST: canvas element is required');
    }
    this.ctx = this.canvas.getContext('2d');
    this.audio = new NEON.AudioManager();
    this.input = new NEON.InputManager();
    this.particles = new NEON.ParticleSystem();
    this.hacking = new NEON.HackingGame();
    this.ui = new NEON.UI(this.audio);
    this.ui.onScreenChange = options.onScreenChange || null;
    this.ui.reactMode = !!options.reactMode;
    this.bullets = new NEON.BulletSystem(80);

    this.state = NEON.STATES.BOOT;
    this.prevState = null;
    this.levelIndex = 0;
    this.level = null;
    this.player = null;
    this.guards = [];
    this.cameras = [];
    this.turrets = [];
    this.drones = [];
    this.distractions = [];
    this.powerups = [];

    this.hasKeycard = false;
    this.terminalHacked = false;
    this.dataStolen = false;
    this.exitUnlocked = false;
    this.hackFirstTry = true;
    this.caughtThisLevel = false;
    this.maxAlarmThisLevel = 0;
    this.detectionsThisRun = 0;
    this.livesLostThisRun = 0;
    this.hacksThisRun = 0;

    this.alarm = 0;
    this.lockdown = false;
    this.lockdownTimer = 0;
    this.empTimer = 0;
    this.score = 0;
    this.missionTime = 0;
    this.totalTime = 0;
    this.levelTimeLeft = 180;
    this.displayScale = 1;
    this.dpr = 1;
    this.mobileCameraActive = false;
    this.camera = {
      x: 0,
      y: 0,
      zoom: 1,
      targetX: 0,
      targetY: 0,
      viewportWidth: 0,
      viewportHeight: 0,
      lookAheadX: 0,
      lookAheadY: 0
    };

    this.shake = 0;
    this.time = 0;
    this.lastTs = 0;
    this.rafId = null;
    this.running = false;
    this.pausedByBlur = false;
    this.deathCause = 'GUARD';
    this.deathTauntOpenedAt = 0;
    this.deathTauntDismissAllowed = false;
    this.deathTauntIsRunEnd = false;
    this.isResolvingDeath = false;
    this.deathsOnLevel = 0;
    this.consecutiveDeaths = 0;
    this.comebackBonusGranted = false;
    this.levelSafeCheckpoint = null;
    this.assistFlags = { powerupBoost: 0, deviceAdded: false, alarmSlow: false, cloakCharge: false };
    this.pendingCheckpointLevel = null;

    this._bindUI();
    this.input.bind(this.canvas);
    this._onResize = this.resize.bind(this);
    this._onBlur = this._onWindowBlur.bind(this);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    window.addEventListener('blur', this._onBlur);
    this.resize();
  }

  _bindUI() {
    var self = this;
    this.ui.on('startMission', function () { self.goBriefingFor(self.ui.save.continueLevel || 1); });
    this.ui.on('continue', function () { self.goBriefingFor(self.ui.save.continueLevel || 1); });
    this.ui.on('newGame', function () {
      self.ui.save = NEON.Storage.resetProgress();
      self.ui.updateBestScoreDisplay();
      if (self.ui.refreshLevelSelect) self.ui.refreshLevelSelect();
      self.goBriefingFor(1);
    });
    this.ui.on('levelSelect', function () { self.goLevelSelect(); });
    this.ui.on('selectLevel', function (n) {
      if (n >= 1 && n <= (self.ui.save.unlockedLevel || 1)) self.goBriefingFor(n);
    });
    this.ui.on('howto', function () {
      if (self.state === NEON.STATES.PLAYING) {
        self.pause();
        self.goHowto(true);
      } else if (self.state === NEON.STATES.PAUSED) {
        self.goHowto(true);
      } else {
        self.goHowto(false);
      }
    });
    this.ui.on('howtoFromPause', function () { self.goHowto(true); });
    this.ui.on('backMenu', function () { self.goMainMenu(); });
    this.ui.on('beginInfiltration', function () {
      self.startLevel((self._briefLevel || 1) - 1);
    });
    this.ui.on('resume', function () { self.resume(); });
    this.ui.on('restart', function () { self.restartLevel(); });
    this.ui.on('mainMenu', function () { self.goMainMenu(); });
    this.ui.on('nextLevel', function () { self.nextLevel(); });
    this.ui.on('restartMission', function () {
      var save = self.ui.save || NEON.Storage.load();
      var lv = Math.max(1, save.continueLevel || 1);
      self.startLevel(lv - 1);
    });
    this.ui.on('replayLevel', function () { self.restartLevel(); });
    this.ui.on('pause', function () { self.pause(); });
    this.ui.on('skipDeath', function () { self.skipDeathTaunt(); });
    this.ui.on('toggleRageMode', function () { self.ui.toggleRageModeConfirm(); });
    this.ui.on('toggleStreamerSafe', function () { self.ui.toggleStreamerSafe(); });
    this.ui.on('acceptAssist', function (type) { self.applyTacticalAssist(type); });
    this.ui.bindMenus();
  }

  goBriefingFor(levelNum) {
    this._briefLevel = levelNum || 1;
    this.setState(NEON.STATES.MISSION_BRIEFING);
    if (this.ui.showBriefing) this.ui.showBriefing(this._briefLevel);
    else this.ui.showScreen('briefing');
    this.ui.setHudVisible(false);
  }

  goLevelSelect() {
    this.setState(NEON.STATES.LEVEL_SELECT);
    this.ui.showScreen('levelSelect');
    if (this.ui.refreshLevelSelect) this.ui.refreshLevelSelect();
    this.ui.setHudVisible(false);
  }

  start(opts) {
    if (this.running) return;
    this.running = true;
    opts = opts || {};
    var skipIntro = opts.skipIntro || this.options.skipIntro;
    if (skipIntro) {
      this.ui._studioIntroPlayed = true;
      this.goMainMenu({ fromIntro: true });
    } else {
      this.ui.runStudioIntro(function () {
        this.goMainMenu({ fromIntro: true });
      }.bind(this));
    }
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  destroy() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    window.removeEventListener('blur', this._onBlur);
    if (this.input && typeof this.input.unbind === 'function') {
      this.input.unbind();
    }
    if (this.audio && typeof this.audio.dispose === 'function') {
      this.audio.dispose();
    }
    if (this.hacking && typeof this.hacking.stop === 'function') {
      this.hacking.stop();
    }
    if (this.ui && this.ui._studioTimer) {
      clearTimeout(this.ui._studioTimer);
      this.ui._studioTimer = null;
    }
    if (this.ui && this.ui._menuRevealTimer) {
      clearTimeout(this.ui._menuRevealTimer);
      this.ui._menuRevealTimer = null;
    }
  }

  loop(ts) {
    this.rafId = requestAnimationFrame(this.loop.bind(this));
    var dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.time += dt;
    this.update(dt);
    this.render();
    this.input.endFrame();
  }

  setState(s) {
    this.prevState = this.state;
    this.state = s;
  }

  goMainMenu(options) {
    this.audio.stopAlarm();
    this.ui.setAlarmFlash(false);
    this.setState(NEON.STATES.MAIN_MENU);
    if (options && options.fromIntro) {
      var menuEl = document.getElementById('main-menu');
      if (menuEl) menuEl.classList.add('is-entering');
    }
    this.ui.showScreen('menu');
    this.ui.setHudVisible(false);
    this.ui.setTouchVisible(false);
    this.ui.setCursor('menu');
    this.ui.save = NEON.Storage.load();
    this.ui.updateBestScoreDisplay();
    this.particles.clear();
    this.hacking.stop();
    if (options && options.fromIntro) {
      this.ui.revealMainMenuEntrance();
    }
  }

  goBriefing() {
    this.goBriefingFor(this.ui.save.continueLevel || 1);
  }

  goHowto(fromPause) {
    this._howtoFromPause = !!fromPause;
    this.ui.showScreen('howto');
    var back = document.getElementById('btn-howto-back');
    var self = this;
    if (back) {
      back.onclick = function () {
        self.audio.unlock();
        self.audio.play('click');
        if (self._howtoFromPause) {
          self.ui.showScreen('pause');
          self.setState(NEON.STATES.PAUSED);
        } else {
          self.goMainMenu();
        }
      };
    }
  }

  startLevel(index) {
    this.levelIndex = index;
    this.level = NEON.getLevel(index);
    if (!this.level) {
      this.victory();
      return;
    }

    if (index === 0) {
      this.score = 0;
      this.totalTime = 0;
      this.detectionsThisRun = 0;
      this.livesLostThisRun = 0;
      this.hacksThisRun = 0;
      this.consecutiveDeaths = 0;
    }

    this.deathsOnLevel = 0;
    this.comebackBonusGranted = false;
    this.levelSafeCheckpoint = null;
    this.assistFlags = { powerupBoost: 0, deviceAdded: false, alarmSlow: false, cloakCharge: false };

    this.hasKeycard = false;
    this.terminalHacked = false;
    this.dataStolen = false;
    this.exitUnlocked = false;
    this.hackFirstTry = true;
    this.caughtThisLevel = false;
    this.maxAlarmThisLevel = 0;
    this.alarm = 0;
    this.lockdown = false;
    this.lockdownTimer = 0;
    this.empTimer = 0;
    this.missionTime = 0;
    this.levelTimeLeft = this.level.timeLimit || 180;
    this.distractions = [];
    this.particles.clear();
    this.audio.stopAlarm();
    this.ui.setAlarmFlash(false);

    this.bullets.clear();
    this.player = new NEON.Player(this.level.spawn.x, this.level.spawn.y);
    if (this.level.distractMax != null) this.player.devices = this.level.distractMax;
    this.guards = this.level.guards.map(function (g) { return new NEON.Guard(g); });
    this.cameras = this.level.cameras.map(function (c) { return new NEON.SecurityCamera(c); });
    this.turrets = (this.level.turrets || []).map(function (t) { return new NEON.Turret(t); });
    this.drones = (this.level.drones || []).map(function (d) { return new NEON.Drone(d); });
    this.powerups = (this.level.powerups || []).map(function (p) {
      return { type: p.type, x: p.x, y: p.y, collected: false, pulse: Math.random() * Math.PI * 2 };
    });
    if (this.level.diff) {
      NEON.CONFIG.ALARM_DECAY = this.level.diff.alarmDecay;
    }

    this.setState(NEON.STATES.PLAYING);
    this.ui.hideAllScreens();
    this.ui.setHudVisible(true);
    this.ui.setTouchVisible(true);
    this.ui.setCursor('game');
    this.ui.showLevelIntro(this.level.id, this.level.name);
    this.ui.notify('INFILTRATION BEGINS', 'purple');
    this.resize();
    this._snapCameraToPlayer();
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  nextLevel() {
    var total = NEON.LEVEL_COUNT || NEON.TOTAL_LEVELS || 100;
    if (this.levelIndex + 1 >= total) {
      this.victory();
    } else {
      this.startLevel(this.levelIndex + 1);
    }
  }

  pause() {
    if (this.state !== NEON.STATES.PLAYING) return;
    this.setState(NEON.STATES.PAUSED);
    this.ui.showScreen('pause');
    this.ui.setTouchVisible(false);
    this.input.clearMobileInput();
    this.ui.refreshSoundButtons();
  }

  resume() {
    if (this.state !== NEON.STATES.PAUSED) return;
    this.setState(NEON.STATES.PLAYING);
    this.ui.hideAllScreens();
    this.ui.setHudVisible(true);
    this.ui.setTouchVisible(true);
    this.resize();
  }

  _onWindowBlur() {
    if (this.state === NEON.STATES.PLAYING) {
      this.pausedByBlur = true;
      this.pause();
    }
  }

  victory() {
    this.setState(NEON.STATES.VICTORY);
    this.audio.stopAlarm();
    this.audio.play('victory');
    this.particles.confetti(NEON.CONFIG.WORLD_W, NEON.CONFIG.WORLD_H);

    var save = NEON.Storage.load();
    if (this.score > save.bestScore) save.bestScore = this.score;
    save.completedLevels = Math.max(save.completedLevels, NEON.LEVEL_COUNT || 100);
    save.unlockedLevel = Math.max(save.unlockedLevel || 1, NEON.LEVEL_COUNT || 100);
    if (save.bestTime == null || this.totalTime < save.bestTime) save.bestTime = this.totalTime;
    save.totalTime = this.totalTime;
    save.totalDetections = this.detectionsThisRun;
    save.livesLost = this.livesLostThisRun;
    save.hacksCompleted = this.hacksThisRun;
    NEON.Storage.save(save);
    this.ui.save = save;

    var rank = NEON.getRank(this.score);
    this.ui.showVictory(this.score, save.bestScore, NEON.formatTime(this.totalTime), rank, {
      detections: this.detectionsThisRun,
      livesLost: this.livesLostThisRun,
      hacks: this.hacksThisRun
    });
    this.ui.showScreen('victory');
    this.ui.setHudVisible(false);
    this.ui.setTouchVisible(false);
    this.ui.setCursor('menu');
  }

  gameOver(checkpointLevel, isRageReset) {
    this.setState(NEON.STATES.GAME_OVER);
    this.audio.stopAlarm();
    this.audio.play('capture');
    var save = NEON.Storage.load();
    if (this.score > save.bestScore) {
      save.bestScore = this.score;
    }
    if (isRageReset) {
      save.rageModeResets = (save.rageModeResets || 0) + 1;
    }
    NEON.Storage.save(save);
    this.ui.save = save;
    this.ui.showGameOver(this.score, save.bestScore, {
      checkpointLevel: checkpointLevel,
      isRageReset: isRageReset,
      gameMode: save.gameMode || 'standard',
      currentLevel: this.level ? this.level.id : 1
    });
    this.ui.showScreen('gameover');
    this.ui.setHudVisible(false);
    this.ui.setTouchVisible(false);
    this.input.clearMobileInput();
    this.ui.setCursor('menu');
  }

  levelComplete() {
    this.setState(NEON.STATES.LEVEL_COMPLETE);
    this.audio.stopAlarm();
    this.audio.play('levelComplete');

    var timeBonus = Math.floor(this.levelTimeLeft * NEON.CONFIG.SCORE_TIME_FACTOR);
    var stealthBonus = this.maxAlarmThisLevel < 30 ? NEON.CONFIG.SCORE_STEALTH :
      (this.maxAlarmThisLevel < 60 ? Math.floor(NEON.CONFIG.SCORE_STEALTH * 0.5) : 0);
    var hackBonus = this.hackFirstTry && this.terminalHacked ? NEON.CONFIG.SCORE_HACK : 0;
    var lifeBonus = this.player.lives * NEON.CONFIG.SCORE_LIFE;
    var noCatch = !this.caughtThisLevel ? NEON.CONFIG.SCORE_NO_CATCH : 0;
    var base = NEON.CONFIG.SCORE_BASE;
    var mult = (this.level.diff && this.level.diff.scoreMult) ? this.level.diff.scoreMult : 1;
    var saveMode = (this.ui.save || NEON.Storage.load()).gameMode;
    if (saveMode === 'rage') mult *= NEON.CONFIG.RAGE_SCORE_MULT;
    var total = Math.floor((base + timeBonus + stealthBonus + hackBonus + lifeBonus + noCatch) * mult);

    var comebackBonus = this._calcComebackBonus();
    if (comebackBonus > 0) {
      total += comebackBonus;
      this.ui.notify('COMEBACK BONUS +' + comebackBonus, 'lime');
    }

    this.score += total;
    this.consecutiveDeaths = 0;
    NEON.Storage.update({
      currentDeathStreak: 0,
      deathsOnCurrentLevel: 0
    });
    this.totalTime += this.missionTime;

    var save = NEON.Storage.load();
    if (this.score > save.bestScore) save.bestScore = this.score;
    var cleared = this.levelIndex + 1;
    save.completedLevels = Math.max(save.completedLevels || 0, cleared);
    save.unlockedLevel = Math.max(save.unlockedLevel || 1, Math.min((NEON.LEVEL_COUNT || 100), cleared + 1));
    save.continueLevel = Math.min(save.unlockedLevel, cleared + 1);
    if (!save.levelStats) save.levelStats = {};
    var key = String(cleared);
    var prev = save.levelStats[key] || {};
    var rankLetter = NEON.getRank(total).letter;
    save.levelStats[key] = {
      bestScore: Math.max(prev.bestScore || 0, total),
      bestTime: (prev.bestTime == null || this.missionTime < prev.bestTime) ? this.missionTime : prev.bestTime,
      rank: rankLetter
    };
    save.avgAlarmSum = (save.avgAlarmSum || 0) + this.maxAlarmThisLevel;
    save.avgAlarmCount = (save.avgAlarmCount || 0) + 1;
    NEON.Storage.save(save);
    this.ui.save = save;
    this.ui.updateBestScoreDisplay();

    this.ui.showScoreBreakdown({
      base: base,
      time: timeBonus,
      stealth: stealthBonus + noCatch,
      hack: hackBonus,
      life: lifeBonus,
      total: total
    });

    var totalLevels = NEON.LEVEL_COUNT || 100;
    var nextBtn = document.getElementById('btn-next-level');
    if (nextBtn) {
      nextBtn.textContent = this.levelIndex + 1 >= totalLevels ? 'Final Report' : 'Next Level';
    }

    this.ui.showScreen('levelComplete');
    this.ui.setHudVisible(false);
    this.ui.setTouchVisible(false);
    this.ui.setCursor('menu');
    this.ui.notify('EXTRACTION COMPLETE', 'success');
  }

  capturePlayer(cause) {
    cause = cause || this.deathCause || 'GUARD';
    this.deathCause = cause;
    this.caughtThisLevel = true;
    this.livesLostThisRun = (this.livesLostThisRun || 0) + 1;
    this.deathsOnLevel = (this.deathsOnLevel || 0) + 1;
    this.consecutiveDeaths = (this.consecutiveDeaths || 0) + 1;
    this._recordDeathStats(cause);

    this.shake = 12;
    this.ui.flashDamage();
    this.audio.play('capture');
    this.player.lives--;
    this.alarm = Math.min(100, this.alarm + 20);

    var isRunEnd = this.player.lives <= 0;
    this.beginDeathTaunt(cause, isRunEnd);
  }

  _recordDeathStats(cause) {
    var save = NEON.Storage.load();
    save.totalDeaths = (save.totalDeaths || 0) + 1;
    save.deathsByCause = save.deathsByCause || {};
    save.deathsByCause[cause] = (save.deathsByCause[cause] || 0) + 1;
    save.currentDeathStreak = (save.currentDeathStreak || 0) + 1;
    save.highestDeathStreak = Math.max(save.highestDeathStreak || 0, save.currentDeathStreak);
    save.deathsOnCurrentLevel = this.deathsOnLevel;
    NEON.Storage.save(save);
    this.ui.save = save;
    this._applyAntiFrustration(save);
  }

  beginDeathTaunt(cause, isRunEnd) {
    this.deathCause = cause;
    this.deathTauntIsRunEnd = !!isRunEnd;
    this.deathTauntOpenedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.deathTauntDismissAllowed = false;
    this.isResolvingDeath = false;
    this.setState(NEON.STATES.DEATH_TAUNT);
    this.input.clearMobileInput();
    this.ui.setTouchVisible(false);

    var save = this.ui.save || NEON.Storage.load();
    var currentLevel = this.level ? this.level.id : 1;
    var checkpointLevel = isRunEnd
      ? (save.gameMode === 'rage' ? 1 : NEON.getCheckpointLevel(currentLevel))
      : currentLevel;
    var taunt = NEON.getDeathTaunt({
      cause: cause,
      consecutiveDeaths: this.consecutiveDeaths,
      deathsOnLevel: this.deathsOnLevel,
      remainingLives: Math.max(0, this.player.lives),
      gameMode: save.gameMode || 'standard',
      level: currentLevel,
      streamerSafe: save.streamerSafe !== false,
      isRunEnd: isRunEnd
    });
    var copy = NEON.getDeathOverlayCopy({
      cause: cause,
      isRunEnd: isRunEnd,
      gameMode: save.gameMode || 'standard',
      checkpointLevel: checkpointLevel
    });

    this.ui.showDeathTaunt({
      message: taunt.message,
      cause: cause,
      lives: Math.max(0, this.player.lives),
      level: currentLevel,
      deathsOnLevel: this.deathsOnLevel,
      isRunEnd: isRunEnd,
      gameMode: save.gameMode || 'standard',
      checkpointLevel: checkpointLevel,
      score: this.score,
      livesLostThisRun: this.livesLostThisRun || 0,
      rageResets: save.rageModeResets || 0,
      copy: copy
    });
  }

  dismissDeathTaunt() {
    if (!this.deathTauntDismissAllowed || this.isResolvingDeath) return;
    this.isResolvingDeath = true;
    this.input.clearMobileInput();
    this.finishDeathTaunt();
  }

  skipDeathTaunt() {
    this.dismissDeathTaunt();
  }

  finishDeathTaunt() {
    this.ui.hideDeathTaunt();
    if (this.deathTauntIsRunEnd) {
      this.handleRunEnd();
      this.isResolvingDeath = false;
      return;
    }
    this.respawnAfterDeath();
    this.isResolvingDeath = false;
  }

  respawnAfterDeath() {
    if (this.levelSafeCheckpoint) {
      this.player.setSpawn(this.levelSafeCheckpoint.x, this.levelSafeCheckpoint.y);
      this.hasKeycard = this.levelSafeCheckpoint.hasKeycard;
      this.terminalHacked = this.levelSafeCheckpoint.terminalHacked;
      this.dataStolen = this.levelSafeCheckpoint.dataStolen;
      this.exitUnlocked = this.levelSafeCheckpoint.exitUnlocked;
      this.player.health = this.player.maxHealth;
      this.player.invuln = 1.2;
      this.player.sprinting = false;
    } else {
      this.player.resetPosition();
    }

    for (var i = 0; i < this.guards.length; i++) {
      this.guards[i].reset();
    }
    this.bullets.clear();
    this.lockdown = false;
    this.lockdownTimer = 0;
    this.audio.stopAlarm();
    this.ui.setAlarmFlash(false);
    this.setState(NEON.STATES.PLAYING);
    this.ui.hideAllScreens();
    this.ui.setHudVisible(true);
    this.ui.setTouchVisible(true);
    this.resize();
    this._snapCameraToPlayer();
  }

  handleRunEnd() {
    var save = NEON.Storage.load();
    var currentLevel = this.level ? this.level.id : 1;
    var checkpointLevel;
    var isRage = save.gameMode === 'rage';

    if (isRage) {
      checkpointLevel = 1;
      save.continueLevel = 1;
      save.currentDeathStreak = 0;
      save.deathsOnCurrentLevel = 0;
      NEON.Storage.save(save);
      this.ui.save = save;
      this.gameOver(checkpointLevel, true);
      return;
    }

    checkpointLevel = NEON.getCheckpointLevel(currentLevel);
    save.checkpointLevel = checkpointLevel;
    save.continueLevel = checkpointLevel;
    save.currentDeathStreak = 0;
    save.deathsOnCurrentLevel = 0;
    NEON.Storage.save(save);
    this.ui.save = save;
    this.gameOver(checkpointLevel, false);
  }

  _calcComebackBonus() {
    if (this.comebackBonusGranted) return 0;
    var save = NEON.Storage.load();
    var key = String(this.level ? this.level.id : 1);
    if (save.comebackBonuses && save.comebackBonuses[key]) return 0;
    var deaths = this.deathsOnLevel || 0;
    var bonus = 0;
    var label = '';
    if (deaths >= 8) {
      bonus = NEON.CONFIG.SCORE_COMEBACK_8;
      label = 'TOO ANGRY TO LOSE';
    } else if (deaths >= 5) {
      bonus = NEON.CONFIG.SCORE_COMEBACK_5;
      label = 'REFUSED TO QUIT';
    } else if (deaths >= 3) {
      bonus = NEON.CONFIG.SCORE_COMEBACK_3;
      label = 'COMEBACK BONUS';
    }
    if (bonus > 0) {
      this.comebackBonusGranted = true;
      if (!save.comebackBonuses) save.comebackBonuses = {};
      save.comebackBonuses[key] = true;
      NEON.Storage.save(save);
      this.ui.save = save;
      if (label) this.ui.notify(label + ' +' + bonus, 'lime');
    }
    return bonus;
  }

  _applyAntiFrustration(save) {
    if ((save.gameMode || 'standard') === 'rage') return;
    if (this.deathsOnLevel === 3) {
      this.assistFlags.powerupBoost = 1;
    }
    if (this.deathsOnLevel === 5 && !this.assistFlags.deviceAdded) {
      this.assistFlags.deviceAdded = true;
      if (this.player) this.player.addDevice();
      this.ui.notify('EXTRA DISTRACTION DEVICE', 'purple');
    }
    if (this.deathsOnLevel === 5 && this.cameras.length) {
      this.cameras[0].sweepSpeed = (this.cameras[0].sweepSpeed || 0.55) * 0.88;
    }
    if (this.deathsOnLevel >= 7 && !save.assistOfferEnabled) {
      save.assistOfferEnabled = true;
      NEON.Storage.update({ assistOfferEnabled: true });
      this.ui.notify('TACTICAL ASSIST AVAILABLE', 'cyan');
      this.ui.showAssistOffer();
    }
  }

  applyTacticalAssist(type) {
    var save = NEON.Storage.load();
    if ((save.gameMode || 'standard') === 'rage') return;
    if (type === 'medkit') {
      this.player.heal(45);
      this.ui.notify('TACTICAL MEDKIT', 'success');
    } else if (type === 'alarm') {
      this.assistFlags.alarmSlow = true;
      NEON.CONFIG.ALARM_DECAY = (NEON.CONFIG.ALARM_DECAY || 6) * 1.15;
      this.ui.notify('ALARM DECAY BOOSTED', 'cyan');
    } else if (type === 'cloak') {
      this.assistFlags.cloakCharge = true;
      this.player.activateCloak(NEON.CONFIG.CLOAK_DURATION * 0.75);
      this.ui.notify('TEMPORARY CLOAK CHARGE', 'purple');
    }
    save.assistOfferEnabled = false;
    NEON.Storage.update({ assistOfferEnabled: false });
    this.ui.hideAssistOffer();
  }

  _trySetSafeCheckpoint(trigger) {
    var pos = this._findSafeSpawnNear(this.player.x, this.player.y);
    if (!pos) return;
    this.levelSafeCheckpoint = {
      x: pos.x,
      y: pos.y,
      hasKeycard: this.hasKeycard,
      terminalHacked: this.terminalHacked,
      dataStolen: this.dataStolen,
      exitUnlocked: this.exitUnlocked,
      trigger: trigger
    };
    var save = NEON.Storage.load();
    if (!save.levelSafeCheckpoint) save.levelSafeCheckpoint = {};
    save.levelSafeCheckpoint[String(this.level.id)] = this.levelSafeCheckpoint;
    NEON.Storage.update({ levelSafeCheckpoint: save.levelSafeCheckpoint });
    this.ui.notify('SAFE POINT ACQUIRED', 'success');
  }

  _findSafeSpawnNear(x, y) {
    if (!this.level) return null;
    var candidates = [
      { x: x, y: y },
      { x: this.level.spawn.x, y: this.level.spawn.y }
    ];
    var offsets = [
      [0, 0], [32, 0], [-32, 0], [0, 32], [0, -32], [48, 48], [-48, -48]
    ];
    for (var c = 0; c < candidates.length; c++) {
      for (var o = 0; o < offsets.length; o++) {
        var px = candidates[c].x + offsets[o][0];
        var py = candidates[c].y + offsets[o][1];
        if (this._isSafeSpawn(px, py)) return { x: px, y: py };
      }
    }
    return { x: this.level.spawn.x, y: this.level.spawn.y };
  }

  _isSafeSpawn(x, y) {
    var walls = this.level.walls || [];
    var i;
    for (i = 0; i < walls.length; i++) {
      if (NEON.Collision.circleRect(x, y, NEON.CONFIG.PLAYER_RADIUS + 4, walls[i])) return false;
    }
    for (i = 0; i < this.guards.length; i++) {
      if (NEON.Collision.dist(x, y, this.guards[i].x, this.guards[i].y) < 80) return false;
    }
    for (i = 0; i < this.cameras.length; i++) {
      if (NEON.Collision.dist(x, y, this.cameras[i].x, this.cameras[i].y) < 70) return false;
    }
    var lasers = this.level.lasers || [];
    for (i = 0; i < lasers.length; i++) {
      if (NEON.Collision.circleRect(x, y, NEON.CONFIG.PLAYER_RADIUS + 2, lasers[i])) return false;
    }
    return true;
  }

  getObjectiveText() {
    if (!this.hasKeycard) return 'Find the access keycard';
    if (!this.terminalHacked) return 'Hack the security terminal';
    if (!this.dataStolen) return 'Download encrypted data';
    return 'Reach the extraction zone';
  }

  getObjectiveShort() {
    if (!this.hasKeycard) return 'FIND KEYCARD';
    if (!this.terminalHacked) return 'HACK TERMINAL';
    if (!this.dataStolen) return 'DOWNLOAD DATA';
    return 'REACH EXIT';
  }

  getAlarmStatus() {
    if (this.alarm >= 100) return 'FULL LOCKDOWN';
    if (this.alarm >= 60) return 'SECURITY ALERT';
    if (this.alarm >= 30) return 'SUSPICIOUS';
    return 'UNDETECTED';
  }

  getInteractPrompt() {
    if (!this.player || !this.level) return '';
    var p = this.player;
    var d = NEON.CONFIG.INTERACT_DIST;
    var touch = typeof window !== 'undefined' && window.innerWidth <= 767;

    if (!this.hasKeycard && this.level.keycard) {
      if (NEON.Collision.dist(p.x, p.y, this.level.keycard.x, this.level.keycard.y) < d) {
        return touch ? 'TAP INTERACT — KEYCARD' : 'PRESS E TO COLLECT KEYCARD';
      }
    }
    if (this.hasKeycard && !this.terminalHacked && this.level.terminal) {
      if (NEON.Collision.dist(p.x, p.y, this.level.terminal.x, this.level.terminal.y) < d) {
        return touch ? 'TAP INTERACT — HACK' : 'PRESS E TO HACK TERMINAL';
      }
    }
    if (this.exitUnlocked && this.level.exit) {
      var ex = this.level.exit;
      if (NEON.Collision.circleRect(p.x, p.y, p.radius, ex)) {
        return touch ? 'TAP INTERACT — EXIT' : 'PRESS E TO EXTRACT';
      }
    }
    for (var i = 0; i < this.powerups.length; i++) {
      var pu = this.powerups[i];
      if (!pu.collected && NEON.Collision.dist(p.x, p.y, pu.x, pu.y) < d) {
        return touch
          ? 'TAP INTERACT — ' + pu.type
          : 'PRESS E TO COLLECT ' + pu.type;
      }
    }
    return '';
  }

  /* ======================== UPDATE ======================== */

  update(dt) {
    if (this.state === NEON.STATES.DEATH_TAUNT) {
      var now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      var elapsed = (now - this.deathTauntOpenedAt) / 1000;
      if (elapsed >= 0.35) {
        this.deathTauntDismissAllowed = true;
      }
      if (this.deathTauntDismissAllowed && !this.isResolvingDeath && this.input.wantsSkipDeath()) {
        this.dismissDeathTaunt();
      }
      return;
    }

    if (this.state === NEON.STATES.PAUSED) {
      if (this.input.wantsPause()) {
        this.resume();
      }
      return;
    }

    if (this.state === NEON.STATES.HACKING) {
      this.hacking.update(dt);
      this.particles.update(dt);
      return;
    }

    if (this.state === NEON.STATES.VICTORY) {
      this.particles.update(dt);
      return;
    }

    if (this.state !== NEON.STATES.PLAYING) return;
    if (!this.player || !this.level) return;

    // Unlock audio on first gameplay gesture (autoplay policy)
    if (!this.audio._unlocked) {
      this.audio.unlock();
    }

    if (this.input.wantsPause()) {
      this.pause();
      return;
    }
    if (this.input.wantsRestart()) {
      this.restartLevel();
      return;
    }

    this.missionTime += dt;
    this.levelTimeLeft = Math.max(0, this.levelTimeLeft - dt);
    if (this.levelTimeLeft <= 0) {
      this.capturePlayer('TIMEOUT');
      return;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 40 * dt);

    var walls = this.level.walls;
    this.player.update(dt, this.input, walls, this.particles, this.audio);

    // Distraction throw
    if (this.input.wantsDistract()) {
      var device = this.player.tryThrowDistract(this.input);
      if (device) {
        this.distractions.push(device);
        this.audio.play('distract');
      }
    }

    this._updateDistractions(dt, walls);
    this._updateLasers(dt);
    this._updateEmp(dt);
    this._updateGuards(dt, walls);
    this._updateCameras(dt, walls);
    var selfBullet = this;
    this.bullets.update(dt, walls, this.player, function (dmg, x, y) {
      selfBullet._onBulletHit(dmg, x, y);
    }, function (x, y) {
      selfBullet.particles.burst(x, y, '#f7f3ea', 4);
    });
    this._updateAlarm(dt);
    this._updateInteractions();
    this._updatePowerups(dt);
    this.particles.update(dt);
    this._updateCamera(dt);
    this._syncHud();

    // Lockdown catch
    if (this.lockdown) {
      this.lockdownTimer += dt;
      if (this.lockdownTimer >= NEON.CONFIG.LOCKDOWN_CATCH_TIME) {
        this.capturePlayer('LOCKDOWN');
      }
    }
  }

  _updateDistractions(dt, walls) {
    for (var i = this.distractions.length - 1; i >= 0; i--) {
      var d = this.distractions[i];
      if (d.dead) {
        this.distractions.splice(i, 1);
        continue;
      }
      if (!d.landed) {
        d.age += dt;
        var moveX = d.vx * dt;
        var moveY = d.vy * dt;
        var hit = false;
        for (var w = 0; w < walls.length; w++) {
          if (NEON.Collision.circleRect(d.x + moveX, d.y + moveY, 4, walls[w])) {
            hit = true;
            break;
          }
        }
        if (hit || d.age >= d.travel) {
          d.landed = true;
          d.landTimer = 0.15;
          this.particles.soundWave(d.x, d.y, NEON.CONFIG.DISTRACT_RADIUS);
          this.particles.burst(d.x, d.y, '#b44dff', 10);
          // Alert nearby guards
          for (var g = 0; g < this.guards.length; g++) {
            if (NEON.Collision.dist(this.guards[g].x, this.guards[g].y, d.x, d.y) < NEON.CONFIG.DISTRACT_RADIUS + 40) {
              this.guards[g].investigate(d.x, d.y);
            }
          }
        } else {
          d.x += moveX;
          d.y += moveY;
        }
      } else {
        d.landTimer -= dt;
        if (d.landTimer <= 0) d.dead = true;
      }
    }
  }

  _updateLasers(dt) {
    if (!this.level.lasers) return;
    var disabled = this.empTimer > 0;
    var inLaser = false;

    for (var i = 0; i < this.level.lasers.length; i++) {
      var laser = this.level.lasers[i];
      var cycle = ((this.time + (laser.phase || 0)) % laser.period) / laser.period;
      laser.active = !disabled && cycle < (laser.duty || 0.5);
      laser.pulse = 0.6 + 0.4 * Math.sin(this.time * 10);

      if (laser.active && NEON.Collision.circleInLaser(this.player.x, this.player.y, this.player.radius, laser)) {
        inLaser = true;
        this.alarm = Math.min(100, this.alarm + NEON.CONFIG.ALARM_LASER * dt);
      }
    }

    if (inLaser) {
      this.player.laserTimer += dt;
      if (this.player.laserTimer >= NEON.CONFIG.LASER_CATCH_TIME) {
        this.capturePlayer('LASER');
      }
    } else {
      this.player.laserTimer = 0;
    }
  }

  _updateEmp(dt) {
    if (this.empTimer > 0) {
      this.empTimer -= dt;
      if (this.empTimer <= 0) {
        this.empTimer = 0;
      }
    }
  }

  _updateGuards(dt, walls) {
    var anyChase = false;
    for (var i = 0; i < this.guards.length; i++) {
      var result = this.guards[i].update(dt, this.player, walls, this.lockdown, this.bullets);
      if (result.seeing) {
        var rate = NEON.CONFIG.GUARD_DETECT_RATE * dt * (this.player.sprinting ? 1.2 : 1);
        if (this.player.cloaked) rate *= NEON.CONFIG.CLOAK_DETECT_MULT;
        this.alarm = Math.min(100, this.alarm + rate * 0.35);
        this.detectionsThisRun = (this.detectionsThisRun || 0) + dt * 0.2;
      }
      if (result.chasing) anyChase = true;
      if (result.shotSound) {
        this.particles.burst(result.shotSound.x, result.shotSound.y, '#ff716c', 4);
        for (var g = 0; g < this.guards.length; g++) {
          if (g !== i && NEON.Collision.dist(this.guards[g].x, this.guards[g].y, result.shotSound.x, result.shotSound.y) < 220) {
            this.guards[g].investigate(result.shotSound.x, result.shotSound.y);
          }
        }
      }
      if (result.caught) {
        this.capturePlayer('GUARD');
        return;
      }
    }
    for (i = 0; i < this.turrets.length; i++) {
      if (this.empTimer > 0) this.turrets[i].disable(this.empTimer);
      var ts = this.turrets[i].update(dt, this.player, walls, this.bullets);
      if (ts) this.particles.burst(ts.x, ts.y, '#f8df64', 3);
    }
    for (i = 0; i < this.drones.length; i++) {
      if (this.empTimer > 0) this.drones[i].disable(this.empTimer);
      var ds = this.drones[i].update(dt, this.player, walls, this.bullets);
      if (ds) this.particles.burst(ds.x, ds.y, '#a889e8', 3);
    }
    if (anyChase && this.alarm < 60) {
      this.alarm = Math.min(100, this.alarm + 15 * dt);
    }
  }

  _onBulletHit(damage, x, y) {
    this.shake = 8;
    this.ui.flashDamage();
    this.particles.burst(x, y, '#ff716c', 8);
    var dead = this.player.takeDamage(damage);
    if (dead) this.capturePlayer('BULLET');
  }

  _updateCameras(dt, walls) {
    for (var i = 0; i < this.cameras.length; i++) {
      if (this.empTimer > 0 && !this.cameras[i].disabled) {
        this.cameras[i].disable(this.empTimer);
      }
      var add = this.cameras[i].update(dt, this.player, walls, this.lockdown);
      if (add) this.alarm = Math.min(100, this.alarm + add * 0.4);
    }
  }

  _updateAlarm(dt) {
    var hidden = true;
    var i;
    for (i = 0; i < this.guards.length; i++) {
      if (this.guards[i].state === NEON.GUARD_STATE.CHASE ||
          this.guards[i].state === NEON.GUARD_STATE.SUSPICIOUS) {
        hidden = false;
        break;
      }
    }
    for (i = 0; i < this.cameras.length; i++) {
      if (this.cameras[i].detecting) hidden = false;
    }

    if (hidden && !this.lockdown) {
      this.alarm = Math.max(0, this.alarm - NEON.CONFIG.ALARM_DECAY * dt);
    }

    this.maxAlarmThisLevel = Math.max(this.maxAlarmThisLevel, this.alarm);

    if (this.alarm >= 100 && !this.lockdown) {
      this.lockdown = true;
      this.lockdownTimer = 0;
      this.exitUnlocked = false;
      this.audio.startAlarm(true);
      this.ui.setAlarmFlash(true);
      this.ui.notify('FULL LOCKDOWN — ALL UNITS ALERTED', 'danger');
      for (i = 0; i < this.guards.length; i++) {
        this.guards[i].setChase(this.player.x, this.player.y);
      }
    }

    // End lockdown if alarm drops
    if (this.lockdown && this.alarm < 70 && hidden) {
      this.lockdown = false;
      this.lockdownTimer = 0;
      this.audio.stopAlarm();
      this.ui.setAlarmFlash(false);
      this.ui.notify('LOCKDOWN LIFTED', 'success');
      this._refreshExit();
    } else if (this.alarm >= 60 && this.alarm < 100 && !this.lockdown) {
      // Soft alarm pulse
      if (!this._softAlarm) {
        this.audio.startAlarm(false);
        this._softAlarm = true;
      }
    } else if (this.alarm < 50 && this._softAlarm && !this.lockdown) {
      this.audio.stopAlarm();
      this._softAlarm = false;
    }

    this._refreshExit();
  }

  _refreshExit() {
    this.exitUnlocked = this.hasKeycard && this.terminalHacked && this.dataStolen && !this.lockdown;
  }

  _updateInteractions() {
    if (!this.input.wantsInteract()) return;
    var p = this.player;
    var d = NEON.CONFIG.INTERACT_DIST;

    // Keycard
    if (!this.hasKeycard && this.level.keycard) {
      if (NEON.Collision.dist(p.x, p.y, this.level.keycard.x, this.level.keycard.y) < d) {
        this.hasKeycard = true;
        this.audio.play('keycard');
        this.particles.burst(this.level.keycard.x, this.level.keycard.y, NEON.COLORS.keycard, 16);
        this.particles.floatText(this.level.keycard.x, this.level.keycard.y - 20, '+KEYCARD', NEON.COLORS.keycard);
        this.ui.notify('ACCESS KEYCARD ACQUIRED', 'success');
        this.score += 50;
        this._trySetSafeCheckpoint('keycard');
        return;
      }
    }

    // Terminal
    if (this.hasKeycard && !this.terminalHacked && this.level.terminal) {
      if (NEON.Collision.dist(p.x, p.y, this.level.terminal.x, this.level.terminal.y) < d) {
        this._startHack();
        return;
      }
    }

    // Exit
    if (this.exitUnlocked && this.level.exit) {
      if (NEON.Collision.circleRect(p.x, p.y, p.radius + 4, this.level.exit)) {
        this.levelComplete();
        return;
      }
    }

    // Power-ups
    for (var i = 0; i < this.powerups.length; i++) {
      var pu = this.powerups[i];
      if (!pu.collected && NEON.Collision.dist(p.x, p.y, pu.x, pu.y) < d) {
        this._collectPowerup(pu);
        return;
      }
    }
  }

  _startHack() {
    this.audio.play('terminal');
    this.setState(NEON.STATES.HACKING);
    this.ui.setHudVisible(true);
    this.ui.showScreen('hacking');
    var self = this;
    this.hacking.start(this.levelIndex, function () {
      self.terminalHacked = true;
      self.dataStolen = true;
      self.hacksThisRun = (self.hacksThisRun || 0) + 1;
      self.audio.play('hackSuccess');
      self.particles.burst(self.level.terminal.x, self.level.terminal.y, NEON.COLORS.terminal, 20);
      self.ui.notify('SYSTEM BREACHED', 'purple');
      self.ui.notify('ENCRYPTED DATA DOWNLOADED', 'success');
      self.score += 100;
      self._refreshExit();
      self._trySetSafeCheckpoint('terminal');
      self.setState(NEON.STATES.PLAYING);
      self.ui.hideAllScreens();
    }, function () {
      self.hackFirstTry = false;
      self.audio.play('hackFail');
      self.alarm = Math.min(100, self.alarm + 40);
      self.ui.notify('HACK FAILED — SECURITY ALERTED', 'danger');
      for (var i = 0; i < self.guards.length; i++) {
        if (NEON.Collision.dist(self.guards[i].x, self.guards[i].y, self.level.terminal.x, self.level.terminal.y) < 280) {
          self.guards[i].setChase(self.player.x, self.player.y);
        }
      }
      self.setState(NEON.STATES.PLAYING);
      self.ui.hideAllScreens();
    });
  }

  _collectPowerup(pu) {
    pu.collected = true;
    this.audio.play('powerup');
    this.particles.burst(pu.x, pu.y, NEON.COLORS.powerup, 14);
    this.score += NEON.CONFIG.SCORE_POWERUP;

    switch (pu.type) {
      case 'EMP':
        this.empTimer = NEON.CONFIG.EMP_DURATION;
        for (var i = 0; i < this.cameras.length; i++) {
          this.cameras[i].disable(NEON.CONFIG.EMP_DURATION);
        }
        this.ui.notify('EMP ACTIVATED — CAMERAS / LASERS DOWN', 'purple');
        break;
      case 'CLOAK':
        this.player.activateCloak(NEON.CONFIG.CLOAK_DURATION);
        this.ui.notify('CLOAK ENGAGED', 'success');
        break;
      case 'ENERGY':
        this.player.refillEnergy();
        this.ui.notify('SPRINT ENERGY REFILLED', 'success');
        break;
      case 'DECOY':
        this.player.addDevice();
        this.ui.notify('EXTRA DISTRACTION DEVICE', 'purple');
        break;
      case 'MEDKIT':
        this.player.heal(45);
        this.ui.notify('MEDKIT — HEALTH RESTORED', 'success');
        break;
      default:
        break;
    }
  }

  _updatePowerups(dt) {
    for (var i = 0; i < this.powerups.length; i++) {
      this.powerups[i].pulse += dt * 4;
    }
  }

  _syncHud() {
    var powerText = '';
    if (this.player.cloaked) {
      powerText = 'CLOAK ' + this.player.cloakTimer.toFixed(1) + 's';
    } else if (this.empTimer > 0) {
      powerText = 'EMP ' + this.empTimer.toFixed(1) + 's';
    }

    var progressDone = 0;
    if (this.hasKeycard) progressDone = 1;
    if (this.terminalHacked) progressDone = 2;
    if (this.hasKeycard && this.terminalHacked && this.dataStolen) progressDone = 3;

    this.ui.updateHud({
      levelLabel: 'LEVEL ' + (this.level.id < 10 ? '0' : '') + this.level.id + ' / 100',
      missionName: this.level.name,
      objective: this.getObjectiveText(),
      objectiveShort: this.getObjectiveShort(),
      score: this.score,
      bestScore: this.ui.save.bestScore,
      timer: NEON.formatTime(this.levelTimeLeft),
      devices: this.player.devices,
      alarm: this.alarm,
      alarmStatus: this.getAlarmStatus(),
      lives: this.player.lives,
      sprint: this.player.sprintEnergy,
      prompt: this.getInteractPrompt(),
      powerupText: powerText,
      progressText: progressDone + ' / 3',
      progressPct: Math.round((progressDone / 3) * 100),
      health: this.player.health,
      maxHealth: this.player.maxHealth
    });
  }

  /* ======================== MOBILE CAMERA ======================== */

  _isMobileGameplay() {
    if (typeof window === 'undefined') return false;
    if (!window.matchMedia('(max-width: 767px)').matches) return false;
    var root = document.getElementById('game-root');
    if (!root) return false;
    return root.classList.contains('is-playing') || root.classList.contains('is-immersive');
  }

  _calcMobileZoom(viewportWidth, viewportHeight) {
    var shortSide = Math.min(viewportWidth, viewportHeight);
    var mobileZoom = 1.45;
    if (shortSide <= 375) mobileZoom = 1.55;
    if (viewportHeight >= 850) mobileZoom = 1.65;
    if (viewportWidth > viewportHeight && viewportWidth <= 950) mobileZoom *= 0.88;
    return Math.max(1.25, Math.min(mobileZoom, 1.85));
  }

  _getCameraViewSize() {
    var cam = this.camera;
    return {
      width: cam.viewportWidth / cam.zoom,
      height: cam.viewportHeight / cam.zoom
    };
  }

  _getCameraViewBounds() {
    var view = this._getCameraViewSize();
    return {
      left: this.camera.x,
      top: this.camera.y,
      right: this.camera.x + view.width,
      bottom: this.camera.y + view.height,
      width: view.width,
      height: view.height
    };
  }

  _isWorldPointInView(wx, wy, margin) {
    margin = margin || 0;
    var b = this._getCameraViewBounds();
    return wx >= b.left - margin && wx <= b.right + margin &&
      wy >= b.top - margin && wy <= b.bottom + margin;
  }

  _snapCameraToPlayer() {
    if (!this.mobileCameraActive || !this.player) return;
    var cam = this.camera;
    var view = this._getCameraViewSize();
    var W = NEON.CONFIG.WORLD_W;
    var H = NEON.CONFIG.WORLD_H;
    cam.lookAheadX = 0;
    cam.lookAheadY = 0;
    cam.targetX = this.player.x - view.width * 0.5;
    cam.targetY = this.player.y - view.height * 0.55;
    cam.x = cam.targetX;
    cam.y = cam.targetY;
    var maxX = Math.max(0, W - view.width);
    var maxY = Math.max(0, H - view.height);
    if (view.width >= W) cam.x = (W - view.width) * 0.5;
    else cam.x = Math.max(0, Math.min(cam.x, maxX));
    if (view.height >= H) cam.y = (H - view.height) * 0.5;
    else cam.y = Math.max(0, Math.min(cam.y, maxY));
    cam.targetX = cam.x;
    cam.targetY = cam.y;
  }

  _updateCamera(dt) {
    if (!this.mobileCameraActive || !this.player || this.state !== NEON.STATES.PLAYING) return;
    var cam = this.camera;
    var W = NEON.CONFIG.WORLD_W;
    var H = NEON.CONFIG.WORLD_H;
    var view = this._getCameraViewSize();
    var mv = this.input.getMoveVector();
    var blend = Math.min(1, dt * 8);
    cam.lookAheadX += (mv.x * 36 - cam.lookAheadX) * blend;
    cam.lookAheadY += (mv.y * 36 - cam.lookAheadY) * blend;

    cam.targetX = this.player.x - view.width * 0.5 + cam.lookAheadX / cam.zoom;
    cam.targetY = this.player.y - view.height * 0.55 + cam.lookAheadY / cam.zoom;

    var lerp = 0.12;
    cam.x += (cam.targetX - cam.x) * lerp;
    cam.y += (cam.targetY - cam.y) * lerp;

    var maxX = Math.max(0, W - view.width);
    var maxY = Math.max(0, H - view.height);
    if (view.width >= W) cam.x = (W - view.width) * 0.5;
    else cam.x = Math.max(0, Math.min(cam.x, maxX));
    if (view.height >= H) cam.y = (H - view.height) * 0.5;
    else cam.y = Math.max(0, Math.min(cam.y, maxY));
  }

  _worldToScreen(wx, wy) {
    var cam = this.camera;
    return {
      x: (wx - cam.x) * cam.zoom,
      y: (wy - cam.y) * cam.zoom
    };
  }

  _clampEdgePoint(sx, sy, vw, vh, pad) {
    pad = pad || {};
    var minX = pad.left != null ? pad.left : 44;
    var maxX = pad.right != null ? pad.right : vw - 44;
    var minY = pad.top != null ? pad.top : 56;
    var maxY = pad.bottom != null ? pad.bottom : vh - 168;
    var cx = vw * 0.5;
    var cy = vh * 0.52;
    var dx = sx - cx;
    var dy = sy - cy;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy, angle: 0 };
    var angle = Math.atan2(dy, dx);
    var t = Infinity;
    if (dx > 0) t = Math.min(t, (maxX - cx) / dx);
    if (dx < 0) t = Math.min(t, (minX - cx) / dx);
    if (dy > 0) t = Math.min(t, (maxY - cy) / dy);
    if (dy < 0) t = Math.min(t, (minY - cy) / dy);
    if (!isFinite(t) || t <= 0) t = 1;
    return {
      x: cx + dx * t,
      y: cy + dy * t,
      angle: angle
    };
  }

  _drawMobileEdgeIndicators(ctx) {
    if (!this.mobileCameraActive || !this.player || !this.level) return;
    var vw = this.camera.viewportWidth;
    var vh = this.camera.viewportHeight;
    var objectives = [];

    if (!this.hasKeycard && this.level.keycard) {
      objectives.push({
        x: this.level.keycard.x,
        y: this.level.keycard.y,
        label: 'KEYCARD',
        fill: NEON.COLORS.keycard
      });
    } else if (!this.terminalHacked && this.level.terminal) {
      objectives.push({
        x: this.level.terminal.x,
        y: this.level.terminal.y,
        label: 'TERMINAL',
        fill: NEON.COLORS.terminal
      });
    } else if (this.exitUnlocked && this.level.exit) {
      objectives.push({
        x: this.level.exit.x + this.level.exit.w / 2,
        y: this.level.exit.y + this.level.exit.h / 2,
        label: 'EXIT',
        fill: NEON.COLORS.exit
      });
    }

    var i;
    for (i = 0; i < objectives.length; i++) {
      this._drawMobileEdgeIndicator(ctx, objectives[i], vw, vh, false);
    }

    for (i = 0; i < this.guards.length; i++) {
      var guard = this.guards[i];
      if (!guard.weapon) continue;
      if (guard.state !== NEON.GUARD_STATE.AIM && guard.state !== NEON.GUARD_STATE.CHASE) continue;
      if (this._isWorldPointInView(guard.x, guard.y, 28)) continue;
      this._drawMobileEdgeIndicator(ctx, {
        x: guard.x,
        y: guard.y,
        label: 'THREAT',
        fill: '#ff716c'
      }, vw, vh, true);
    }
  }

  _drawMobileEdgeIndicator(ctx, target, vw, vh, isThreat) {
    if (this._isWorldPointInView(target.x, target.y, 24)) return;
    var screen = this._worldToScreen(target.x, target.y);
    var edge = this._clampEdgePoint(screen.x, screen.y, vw, vh);
    var pulse = 0.85 + 0.15 * Math.sin(this.time * (isThreat ? 10 : 6));

    ctx.save();
    ctx.translate(edge.x, edge.y);
    ctx.rotate(edge.angle);

    ctx.fillStyle = target.fill;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 2;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.rotate(-edge.angle);
    ctx.font = '800 9px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isThreat ? '#ff716c' : NEON.COLORS.paper;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.strokeText(target.label, 0, -12);
    ctx.fillText(target.label, 0, -12);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  /* ======================== RENDER ======================== */

  render() {
    var ctx = this.ctx;
    var W = NEON.CONFIG.WORLD_W;
    var H = NEON.CONFIG.WORLD_H;
    var useMobileCam = this.mobileCameraActive && this.level &&
      (this.state === NEON.STATES.PLAYING || this.state === NEON.STATES.PAUSED ||
       this.state === NEON.STATES.HACKING || this.state === NEON.STATES.VICTORY);

    ctx.save();

    if (useMobileCam) {
      var vw = this.camera.viewportWidth;
      var vh = this.camera.viewportHeight;
      ctx.fillStyle = '#101010';
      ctx.fillRect(0, 0, vw, vh);

      if (this.shake > 0 && this.state === NEON.STATES.PLAYING) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      }

      ctx.scale(this.camera.zoom, this.camera.zoom);
      ctx.translate(-this.camera.x, -this.camera.y);
    } else if (this.shake > 0 && this.state === NEON.STATES.PLAYING) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Floor
    ctx.fillStyle = NEON.COLORS.floor;
    ctx.fillRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = NEON.COLORS.grid;
    ctx.lineWidth = 1;
    var tile = NEON.CONFIG.TILE;
    ctx.beginPath();
    for (var gx = 0; gx <= W; gx += tile) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
    }
    for (var gy = 0; gy <= H; gy += tile) {
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
    }
    ctx.stroke();

    // Menu ambient when not playing
    if (this.state === NEON.STATES.MAIN_MENU || this.state === NEON.STATES.BOOT ||
        this.state === NEON.STATES.MISSION_BRIEFING) {
      this._drawMenuAmbient(ctx);
      ctx.restore();
      return;
    }

    if (!this.level) {
      ctx.restore();
      return;
    }

    // Decor
    this._drawDecor(ctx);

    // Lasers
    this._drawLasers(ctx);

    // Exit
    this._drawExit(ctx);

    // Keycard
    if (!this.hasKeycard && this.level.keycard) {
      this._drawKeycard(ctx, this.level.keycard.x, this.level.keycard.y);
    }

    // Terminal
    if (this.level.terminal) {
      this._drawTerminal(ctx, this.level.terminal.x, this.level.terminal.y);
    }

    // Power-ups
    this._drawPowerups(ctx);

    // Walls
    this._drawWalls(ctx);

    // Cameras & guards (vision under entities)
    var i;
    for (i = 0; i < this.cameras.length; i++) this.cameras[i].draw(ctx);
    for (i = 0; i < this.turrets.length; i++) this.turrets[i].draw(ctx);
    for (i = 0; i < this.drones.length; i++) this.drones[i].draw(ctx);
    for (i = 0; i < this.guards.length; i++) this.guards[i].draw(ctx);
    this.bullets.draw(ctx);

    // Distractions
    for (i = 0; i < this.distractions.length; i++) {
      var d = this.distractions[i];
      if (d.dead) continue;
      ctx.fillStyle = '#b44dff';
      ctx.shadowColor = '#b44dff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Player
    if (this.player) this.player.draw(ctx, this.time);

    // Particles
    this.particles.draw(ctx);

    // Objective markers
    this._drawMarkers(ctx);

    // Lockdown tint
    if (this.lockdown) {
      ctx.fillStyle = 'rgba(255, 20, 40, ' + (0.06 + 0.04 * Math.sin(this.time * 8)) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    // Pause darken is handled by CSS overlay
    ctx.restore();

    if (useMobileCam) {
      this._drawMobileEdgeIndicators(ctx);
    }
  }

  _drawMenuAmbient(ctx) {
    var W = NEON.CONFIG.WORLD_W;
    var H = NEON.CONFIG.WORLD_H;
    ctx.fillStyle = '#2a2440';
    ctx.fillRect(0, 0, W, H);

    // Soft pastel blobs
    var blobs = [
      { x: 120, y: 100, r: 70, c: 'rgba(243, 166, 223, 0.35)' },
      { x: 780, y: 160, r: 90, c: 'rgba(200, 242, 124, 0.3)' },
      { x: 500, y: 480, r: 80, c: 'rgba(97, 201, 232, 0.28)' }
    ];
    for (var b = 0; b < blobs.length; b++) {
      ctx.fillStyle = blobs[b].c;
      ctx.beginPath();
      ctx.arc(blobs[b].x, blobs[b].y, blobs[b].r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(247, 243, 234, 0.08)';
    ctx.lineWidth = 2;
    var tile = 48;
    ctx.beginPath();
    for (var x = 0; x <= W; x += tile) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (var y = 0; y <= H; y += tile) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    for (var i = 0; i < 12; i++) {
      var px = (Math.sin(this.time * 0.4 + i * 1.7) * 0.5 + 0.5) * W;
      var py = ((this.time * 18 + i * 41) % (H + 30)) - 15;
      ctx.fillStyle = i % 2 === 0 ? '#f8df64' : '#c8f27c';
      ctx.strokeStyle = '#101010';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawWalls(ctx) {
    var walls = this.level.walls;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      ctx.fillStyle = NEON.COLORS.wall;
      ctx.strokeStyle = NEON.COLORS.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(w.x, w.y, w.w, w.h, 4);
      } else {
        ctx.rect(w.x, w.y, w.w, w.h);
      }
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawDecor(ctx) {
    var decor = this.level.decor || [];
    for (var i = 0; i < decor.length; i++) {
      var d = decor[i];
      ctx.fillStyle = 'rgba(168, 137, 232, 0.2)';
      ctx.strokeStyle = 'rgba(16, 16, 16, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(d.x, d.y, d.w, d.h, 8);
      else ctx.rect(d.x, d.y, d.w, d.h);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawLasers(ctx) {
    var lasers = this.level.lasers || [];
    for (var i = 0; i < lasers.length; i++) {
      var L = lasers[i];
      var disabled = this.empTimer > 0;

      // Mounts
      ctx.fillStyle = NEON.COLORS.ink;
      if (L.w >= L.h) {
        ctx.fillRect(L.x - 4, L.y - 2, 6, L.h + 4);
        ctx.fillRect(L.x + L.w - 2, L.y - 2, 6, L.h + 4);
      } else {
        ctx.fillRect(L.x - 2, L.y - 4, L.w + 4, 6);
        ctx.fillRect(L.x - 2, L.y + L.h - 2, L.w + 4, 6);
      }

      if (disabled) {
        ctx.fillStyle = 'rgba(255, 113, 108, 0.12)';
      } else if (L.active) {
        ctx.fillStyle = 'rgba(255, 113, 108, ' + (0.55 * (L.pulse || 1)) + ')';
      } else {
        ctx.fillStyle = 'rgba(255, 113, 108, 0.08)';
      }
      ctx.fillRect(L.x, L.y, L.w, L.h);

      if (L.active && !disabled) {
        ctx.fillStyle = '#ffd0ce';
        if (L.w > L.h) ctx.fillRect(L.x, L.y + L.h * 0.3, L.w, L.h * 0.4);
        else ctx.fillRect(L.x + L.w * 0.3, L.y, L.w * 0.4, L.h);
      }
    }
  }

  _drawExit(ctx) {
    var ex = this.level.exit;
    var unlocked = this.exitUnlocked;
    var pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
    var cx = ex.x + ex.w / 2;
    var cy = ex.y + ex.h / 2;

    ctx.fillStyle = unlocked ? NEON.COLORS.exit : '#555555';
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(ex.x, ex.y, ex.w, ex.h, 12);
    else ctx.rect(ex.x, ex.y, ex.w, ex.h);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 10px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = NEON.COLORS.ink;
    ctx.fillText(unlocked ? 'EXIT' : 'LOCKED', cx, cy + 3);

    if (unlocked) {
      ctx.strokeStyle = NEON.COLORS.ink;
      ctx.lineWidth = 2;
      var arrowY = cy + 14 + pulse * 3;
      ctx.beginPath();
      ctx.moveTo(cx - 8, arrowY - 6);
      ctx.lineTo(cx, arrowY);
      ctx.lineTo(cx + 8, arrowY - 6);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
  }

  _drawKeycard(ctx, x, y) {
    var bob = Math.sin(this.time * 4) * 3;
    ctx.fillStyle = NEON.COLORS.keycard;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 12, y - 8 + bob, 24, 16, 5);
    else ctx.rect(x - 12, y - 8 + bob, 24, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = NEON.COLORS.ink;
    ctx.font = '900 10px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚷', x, y + 4 + bob);
    ctx.textAlign = 'left';
  }

  _drawTerminal(ctx, x, y) {
    var hacked = this.terminalHacked;
    ctx.fillStyle = hacked ? NEON.COLORS.keycard : NEON.COLORS.terminal;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 16, y - 18, 32, 36, 8);
    else ctx.rect(x - 16, y - 18, 32, 36);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = NEON.COLORS.paper;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - 11, y - 12, 22, 14, 4);
    else ctx.rect(x - 11, y - 12, 22, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = NEON.COLORS.ink;
    for (var i = 0; i < 3; i++) {
      ctx.fillRect(x - 8, y - 9 + i * 4, 10 + (i % 2) * 4, 2);
    }

    ctx.font = '800 9px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
    ctx.fillStyle = NEON.COLORS.paper;
    ctx.textAlign = 'center';
    ctx.fillText(hacked ? 'OPEN' : 'TERM', x, y + 28);
    ctx.textAlign = 'left';
  }

  _drawPowerups(ctx) {
    for (var i = 0; i < this.powerups.length; i++) {
      var pu = this.powerups[i];
      if (pu.collected) continue;
      var bob = Math.sin(pu.pulse) * 3;
      ctx.fillStyle = NEON.COLORS.powerup;
      ctx.strokeStyle = NEON.COLORS.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '900 10px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
      ctx.fillStyle = NEON.COLORS.ink;
      ctx.textAlign = 'center';
      ctx.fillText(pu.type.charAt(0), pu.x, pu.y + bob + 4);
      ctx.textAlign = 'left';
    }
  }

  _drawMarkers(ctx) {
    if (this.mobileCameraActive) return;
    if (!this.player) return;
    var target = null;
    if (!this.hasKeycard) target = this.level.keycard;
    else if (!this.terminalHacked) target = this.level.terminal;
    else if (this.exitUnlocked) {
      target = { x: this.level.exit.x + this.level.exit.w / 2, y: this.level.exit.y + this.level.exit.h / 2 };
    }
    if (!target) return;
    if (NEON.Collision.dist(this.player.x, this.player.y, target.x, target.y) < 80) return;

    var ang = Math.atan2(target.y - this.player.y, target.x - this.player.x);
    var mx = this.player.x + Math.cos(ang) * 40;
    var my = this.player.y + Math.sin(ang) * 40;
    ctx.fillStyle = NEON.COLORS.powerup;
    ctx.strokeStyle = NEON.COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(ang) * 8, my + Math.sin(ang) * 8);
    ctx.lineTo(mx + Math.cos(ang + 2.4) * 6, my + Math.sin(ang + 2.4) * 6);
    ctx.lineTo(mx + Math.cos(ang - 2.4) * 6, my + Math.sin(ang - 2.4) * 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  resize() {
    var container =
      document.getElementById('gameplay-canvas-container') ||
      document.getElementById('game-frame') ||
      document.getElementById('game-root');
    if (!container || !this.canvas) return;

    var isMobilePlay = this._isMobileGameplay();
    this.mobileCameraActive = isMobilePlay &&
      (this.state === NEON.STATES.PLAYING || this.state === NEON.STATES.PAUSED ||
       this.state === NEON.STATES.HACKING);

    if (isMobilePlay) {
      var rect = container.getBoundingClientRect();
      var cssW = Math.max(1, Math.floor(rect.width || container.clientWidth));
      var cssH = Math.max(1, Math.floor(rect.height || container.clientHeight));

      this.camera.viewportWidth = cssW;
      this.camera.viewportHeight = cssH;
      this.camera.zoom = this._calcMobileZoom(cssW, cssH);
      this.displayScale = this.camera.zoom;

      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';
      this.canvas.style.maxWidth = 'none';
      this.canvas.style.maxHeight = 'none';

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var self = this;
      this.input.setWorldMapper(function (cssX, cssY) {
        return {
          worldX: self.camera.x + cssX / self.camera.zoom,
          worldY: self.camera.y + cssY / self.camera.zoom
        };
      });

      if (this.player && this.state === NEON.STATES.PLAYING) {
        this._snapCameraToPlayer();
      }
    } else {
      this.input.setWorldMapper(null);

      var availableWidth = container.clientWidth;
      var availableHeight = container.clientHeight;
      var pad = 8;
      var maxW = availableWidth - pad;
      var maxH = availableHeight - pad;

      if (maxW < 40 || maxH < 40) {
        maxW = window.innerWidth - 32;
        maxH = window.innerHeight - 100;
      }

      var worldW = NEON.CONFIG.WORLD_W;
      var worldH = NEON.CONFIG.WORLD_H;
      var scale = Math.min(maxW / worldW, maxH / worldH);
      this.displayScale = scale;
      var cssW = Math.floor(worldW * scale);
      var cssH = Math.floor(worldH * scale);
      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';
      this.canvas.style.maxWidth = '100%';
      this.canvas.style.maxHeight = '100%';
      var dprDesktop = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dprDesktop;
      this.canvas.width = Math.floor(worldW * dprDesktop);
      this.canvas.height = Math.floor(worldH * dprDesktop);
      this.ctx.setTransform(dprDesktop, 0, 0, dprDesktop, 0, 0);
    }

    this.ui.setTouchVisible(this.state === NEON.STATES.PLAYING || this.state === NEON.STATES.HACKING);
  }
};


export { NEON };
export default NEON.Game;
