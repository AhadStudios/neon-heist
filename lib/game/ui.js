import NEON from "./neon.js";
import "./config.js";
import "./difficulty.js";
/**
 * NEON HEIST — UI Manager
 * Screens, HUD, notifications, menu interactions.
 */
NEON.UI = class UI {
  constructor(audio) {
    this.audio = audio;
    this.save = NEON.Storage.load();
    this._screens = {
      menu: null,
      briefing: null,
      howto: null,
      pause: null,
      hacking: null,
      levelComplete: null,
      gameover: null,
      victory: null,
      levelSelect: null
    };
    this._levelTab = 0;
    this.hud = null;
    this.callbacks = {};
    this._studioIntroPlayed = false;
    this._studioTimer = null;
    this._menuRevealTimer = null;
    this.onScreenChange = null;
    this.reactMode = false;
    if (typeof document !== 'undefined') {
      this.refreshScreenRefs();
    }
  }

  on(event, fn) {
    this.callbacks[event] = fn;
  }

  _emit(event, arg) {
    if (this.callbacks[event]) this.callbacks[event](arg);
  }

  showScreen(name) {
    this.refreshScreenRefs();
    var key;
    for (key in this._screens) {
      if (this._screens[key]) this._screens[key].classList.remove('active');
    }
    if (name && this._screens[name]) {
      this._screens[name].classList.add('active');
    }
    this._setNavSection(name);
    if (typeof this.onScreenChange === 'function') {
      this.onScreenChange(name);
    }
  }

  refreshScreenRefs() {
    this._screens = {
      menu: document.getElementById('main-menu'),
      briefing: document.getElementById('briefing-screen'),
      howto: document.getElementById('howto-screen'),
      pause: document.getElementById('pause-screen'),
      hacking: document.getElementById('hacking-panel'),
      levelComplete: document.getElementById('level-complete-screen'),
      gameover: document.getElementById('gameover-screen'),
      victory: document.getElementById('victory-screen'),
      levelSelect: document.getElementById('level-select-screen')
    };
    this.hud = document.getElementById('hud');
  }

  hideAllScreens() {
    this.showScreen(null);
    this._setNavSection('playing');
  }

  _setNavSection(name) {
    var el = document.getElementById('nav-section');
    if (!el) return;
    var map = {
      menu: 'Main Menu',
      briefing: 'Mission Briefing',
      howto: 'How to Play',
      pause: 'Paused',
      hacking: 'Hacking',
      levelComplete: 'Level Complete',
      gameover: 'Mission Failed',
      victory: 'Heist Complete',
      playing: 'Infiltration',
      levelSelect: 'Level Select'
    };
    el.textContent = map[name] || 'NEON HEIST';
  }

  setHudVisible(v) {
    if (!this.hud) return;
    if (v) this.hud.classList.add('active');
    else this.hud.classList.remove('active');
  }

  setTouchVisible(v) {
    var el = document.getElementById('touch-controls');
    if (!el) return;
    if (v && window.innerWidth <= 767) {
      el.classList.add('visible');
      el.setAttribute('aria-hidden', 'false');
    } else {
      el.classList.remove('visible');
      el.setAttribute('aria-hidden', 'true');
    }
  }

  refreshSoundButtons() {
    var on = this.save.soundOn;
    var label = 'Sound: ' + (on ? 'ON' : 'OFF');
    var ids = ['btn-sound', 'btn-pause-sound'];
    for (var i = 0; i < ids.length; i++) {
      var btn = document.getElementById(ids[i]);
      if (btn) {
        btn.textContent = label;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    var top = document.getElementById('btn-top-sound');
    if (top) {
      top.textContent = on ? '🔊' : '🔇';
      top.setAttribute('aria-pressed', on ? 'true' : 'false');
      top.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    }
  }

  updateBestScoreDisplay() {
    var el = document.getElementById('menu-best-score');
    if (el) el.textContent = String(this.save.bestScore);
    var hudBest = document.getElementById('hud-best');
    if (hudBest) hudBest.textContent = String(this.save.bestScore);
    var cont = document.getElementById('btn-continue');
    if (cont) {
      var lv = this.save.continueLevel || 1;
      cont.textContent = 'Continue — Lv ' + lv;
    }
  }

  bindMenus() {
    var self = this;

    function click(id, eventName) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', function () {
        self.audio.unlock();
        self.audio.play('click');
        if (typeof eventName === 'function') eventName();
        else self._emit(eventName);
      });
      el.addEventListener('mouseenter', function () {
        self.audio.play('hover');
      });
    }

    click('btn-start', 'startMission');
    click('btn-continue', 'continue');
    click('btn-new-game', 'newGame');
    click('btn-level-select', 'levelSelect');
    click('btn-ls-back', 'backMenu');
    click('btn-howto', 'howto');
    click('btn-top-howto', 'howto');
    click('btn-begin', 'beginInfiltration');
    click('btn-brief-back', 'backMenu');
    click('btn-resume', 'resume');
    click('btn-restart', 'restart');
    click('btn-pause-controls', 'howtoFromPause');
    click('btn-pause-menu', 'mainMenu');
    click('btn-mobile-pause', 'pause');
    click('btn-death-skip', 'skipDeath');
    click('btn-rage-mode', 'toggleRageMode');
    click('btn-streamer-safe', 'toggleStreamerSafe');
    click('btn-assist-medkit', function () { self._emit('acceptAssist', 'medkit'); });
    click('btn-assist-alarm', function () { self._emit('acceptAssist', 'alarm'); });
    click('btn-assist-cloak', function () { self._emit('acceptAssist', 'cloak'); });
    click('btn-next-level', 'nextLevel');
    click('btn-replay-level', 'replayLevel');
    click('btn-lc-menu', 'mainMenu');
    click('btn-go-restart', 'restartMission');
    click('btn-go-menu', 'mainMenu');
    click('btn-play-again', 'restartMission');
    click('btn-vic-menu', 'mainMenu');
    click('btn-vic-levels', 'levelSelect');

    var soundToggle = function () {
      self.audio.unlock();
      self.save.soundOn = !self.save.soundOn;
      NEON.Storage.update({ soundOn: self.save.soundOn });
      self.audio.setEnabled(self.save.soundOn);
      self.refreshSoundButtons();
      self.audio.play('click');
    };
    ['btn-sound', 'btn-pause-sound', 'btn-top-sound'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', soundToggle);
    });

    this.audio.setEnabled(this.save.soundOn);
    this.refreshSoundButtons();
    this.updateBestScoreDisplay();
    this.refreshModeButtons();
  }

  runStudioIntro(done) {
    var self = this;
    if (this._studioIntroPlayed) {
      if (done) done();
      return;
    }
    this._studioIntroPlayed = true;

    var intro = document.getElementById('studio-intro');
    var typed = document.getElementById('studio-typed-text');
    var cursor = intro ? intro.querySelector('.studio-intro__cursor') : null;
    var content = intro ? intro.querySelector('.studio-intro__content') : null;
    var studioName = 'AhadStudios';
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var typeSpeed = reduceMotion ? 35 : 105;
    var blankDelay = reduceMotion ? 80 : 250;
    var presentsDelay = reduceMotion ? 80 : 300;
    var holdDelay = reduceMotion ? 250 : 700;
    var exitDelay = reduceMotion ? 280 : 600;
    var charIndex = 0;

    function clearStudioTimer() {
      if (self._studioTimer) {
        clearTimeout(self._studioTimer);
        self._studioTimer = null;
      }
    }

    function schedule(fn, ms) {
      clearStudioTimer();
      self._studioTimer = setTimeout(fn, ms);
    }

    function finishIntro() {
      clearStudioTimer();
      if (intro) {
        intro.hidden = true;
        intro.style.display = 'none';
        intro.setAttribute('aria-hidden', 'true');
      }
      document.body.classList.remove('is-intro-playing');
      if (done) done();
    }

    function startExit() {
      if (cursor) cursor.classList.add('studio-intro__cursor--done');
      if (intro) intro.classList.add('studio-intro--complete');
      schedule(function () {
        if (intro) intro.classList.add('studio-intro--exit');
        schedule(finishIntro, exitDelay);
      }, reduceMotion ? 120 : 420);
    }

    function typeNext() {
      if (!typed) {
        startExit();
        return;
      }
      if (charIndex >= studioName.length) {
        schedule(startExit, holdDelay);
        return;
      }
      typed.textContent = studioName.slice(0, charIndex + 1);
      charIndex++;
      schedule(typeNext, typeSpeed);
    }

    document.body.classList.add('is-intro-playing');
    if (intro) {
      intro.hidden = false;
      intro.style.display = '';
      intro.classList.remove('studio-intro--complete', 'studio-intro--exit');
    }
    if (typed) typed.textContent = '';
    if (cursor) cursor.classList.remove('studio-intro__cursor--done');
    if (content) content.classList.remove('is-ready');

    schedule(function () {
      if (content) content.classList.add('is-ready');
      schedule(typeNext, presentsDelay);
    }, blankDelay);
  }

  revealMainMenuEntrance() {
    var self = this;
    var menu = this._screens.menu;
    var nav = document.getElementById('top-nav');
    if (this._menuRevealTimer) {
      clearTimeout(this._menuRevealTimer);
      this._menuRevealTimer = null;
    }
    document.body.classList.add('is-menu-revealing');
    if (nav) nav.classList.add('is-entering');
    if (menu) {
      menu.classList.add('is-entering');
      this._menuRevealTimer = setTimeout(function () {
        if (menu) menu.classList.remove('is-entering');
        if (nav) nav.classList.remove('is-entering');
        document.body.classList.remove('is-menu-revealing');
        self._menuRevealTimer = null;
      }, 950);
    }
  }

  /** @deprecated replaced by runStudioIntro — kept name for compatibility */
  runBootSequence(done) {
    this.runStudioIntro(done);
  }

  notify(text, type) {
    var stack = document.getElementById('notify-stack');
    if (!stack) return;
    var el = document.createElement('div');
    el.className = 'notify neo-toast' + (type ? ' ' + type : '');
    var icon = type === 'danger' ? '!' : type === 'success' ? '✓' : '★';
    el.innerHTML = '<span class="neo-toast__icon" aria-hidden="true">' + icon + '</span><span>' + text + '</span>';
    stack.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2800);
  }

  showLevelIntro(levelNum, name) {
    var el = document.getElementById('level-intro');
    var lv = document.getElementById('intro-level');
    var nm = document.getElementById('intro-name');
    if (lv) lv.textContent = 'LEVEL 0' + levelNum;
    if (nm) nm.textContent = name;
    if (el) {
      el.classList.add('active');
      setTimeout(function () {
        el.classList.remove('active');
      }, 1800);
    }
  }

  updateHud(data) {
    var set = function (id, val) {
      var el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('hud-level', data.levelLabel);
    set('hud-mission', data.missionName);
    set('hud-objective', data.objective);
    set('hud-objective-short', data.objectiveShort || data.objective);
    set('hud-score', String(data.score));
    set('hud-best', String(data.bestScore));
    set('hud-timer', data.timer);
    set('hud-devices', String(data.devices));
    set('alarm-status', data.alarmStatus);

    if (data.progressText) set('hud-progress', data.progressText);
    var objBar = document.getElementById('hud-obj-bar');
    if (objBar && typeof data.progressPct === 'number') {
      objBar.style.width = data.progressPct + '%';
    }

    var bar = document.getElementById('alarm-bar');
    if (bar) bar.style.width = data.alarm + '%';
    var meter = document.getElementById('alarm-meter');
    if (meter) meter.setAttribute('aria-valuenow', String(Math.round(data.alarm)));

    var alarmCard = document.getElementById('alarm-card');
    if (alarmCard) {
      var st = 'undetected';
      if (data.alarm >= 100) st = 'lockdown';
      else if (data.alarm >= 60) st = 'alert';
      else if (data.alarm >= 30) st = 'suspicious';
      alarmCard.setAttribute('data-status', st);
    }

    var sprint = document.getElementById('sprint-bar');
    if (sprint) sprint.style.width = data.sprint + '%';

    var hp = document.getElementById('health-bar');
    var hm = document.getElementById('health-meter');
    if (hp && data.health != null) {
      var pct = Math.max(0, Math.min(100, (data.health / (data.maxHealth || 100)) * 100));
      hp.style.width = pct + '%';
      if (hm) hm.setAttribute('aria-valuenow', String(Math.round(data.health)));
    }

    var lives = document.getElementById('hud-lives');
    if (lives) {
      var pips = lives.querySelectorAll('.life-pip');
      for (var i = 0; i < pips.length; i++) {
        if (i < data.lives) pips[i].classList.remove('empty');
        else pips[i].classList.add('empty');
      }
    }

    var prompt = document.getElementById('interact-prompt');
    if (prompt) {
      if (data.prompt) {
        var text = data.prompt;
        var isTouchUi = typeof window !== 'undefined' && window.innerWidth <= 767;
        if (isTouchUi) {
          text = text
            .replace(/^PRESS E TO COLLECT\s+/i, 'TAP INTERACT — ')
            .replace(/^PRESS E TO HACK\s+/i, 'TAP INTERACT — ')
            .replace(/^PRESS E TO EXTRACT$/i, 'TAP INTERACT — EXIT')
            .replace(/^PRESS E TO\s+/i, 'TAP INTERACT — ')
            .replace(/^\[E\]\s*/i, 'TAP INTERACT — ');
        } else if (text.indexOf('[E]') === -1 && text.indexOf('TAP INTERACT') === -1) {
          text = text.replace(/^PRESS E TO\s+/i, '[E] ');
        }
        prompt.textContent = text;
        prompt.classList.add('visible');
      } else {
        prompt.classList.remove('visible');
      }
    }

    var pu = document.getElementById('powerup-timer');
    if (pu) pu.textContent = data.powerupText || '';
  }

  showScoreBreakdown(breakdown) {
    var el = document.getElementById('score-breakdown');
    if (!el) return;
    var rows = [
      { label: 'BASE SCORE', value: breakdown.base, cls: 'neo-stat--cream' },
      { label: 'TIME BONUS', value: breakdown.time, cls: 'neo-stat--cyan' },
      { label: 'STEALTH BONUS', value: breakdown.stealth, cls: 'neo-stat--purple' },
      { label: 'HACK BONUS', value: breakdown.hack, cls: 'neo-stat--pink' },
      { label: 'LIFE BONUS', value: breakdown.life, cls: 'neo-stat--orange' },
      { label: 'TOTAL SCORE', value: breakdown.total, cls: 'neo-stat--lime neo-stat--total total total-score-card' }
    ];
    var html = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      html += '<div class="neo-stat score-card ' + r.cls + '">';
      html += '<span class="neo-stat__label">' + r.label + '</span>';
      html += '<span class="neo-stat__value score-value">' + r.value + '</span>';
      html += '</div>';
    }
    el.innerHTML = html;
  }

  showGameOver(score, best, meta) {
    var s = document.getElementById('go-score');
    var b = document.getElementById('go-best');
    var msg = document.getElementById('go-checkpoint-msg');
    var heading = document.getElementById('go-heading');
    if (s) s.textContent = String(score);
    if (b) b.textContent = String(best);
    meta = meta || {};
    if (msg) {
      if (meta.isRageReset) {
        msg.textContent = 'RAGE MODE RESET — RETURNING TO LEVEL 1';
      } else if (meta.checkpointLevel) {
        msg.textContent = 'CHECKPOINT LOST — RETURNING TO LEVEL ' +
          (meta.checkpointLevel < 10 ? '0' : '') + meta.checkpointLevel;
      } else {
        msg.textContent = 'Security locked the sector. Try a quieter approach.';
      }
    }
    if (heading) {
      heading.textContent = meta.isRageReset ? 'RAGE RUN ENDED' : 'MISSION FAILED';
    }
  }

  showDeathTaunt(data) {
    var overlay = document.getElementById('death-taunt-overlay');
    var card = document.getElementById('death-taunt-card');
    var title = document.getElementById('death-taunt-title');
    var message = document.getElementById('death-taunt-message');
    var badge = document.getElementById('death-taunt-badge');
    var lives = document.getElementById('death-taunt-lives');
    var level = document.getElementById('death-taunt-level');
    var countdown = document.getElementById('death-taunt-countdown');
    if (overlay) overlay.classList.add('active');
    if (card) card.setAttribute('data-cause', data.cause || 'GUARD');
    if (title) title.textContent = data.title || 'AGENT DOWN';
    if (message) message.textContent = data.message || '';
    if (badge) badge.textContent = data.cause || 'GUARD';
    if (lives) {
      lives.textContent = data.isRunEnd
        ? 'ALL LIVES LOST'
        : 'LIVES REMAINING: ' + data.lives;
    }
    if (level) {
      level.textContent = 'LEVEL ' + (data.level < 10 ? '0' : '') + data.level;
    }
    if (countdown) {
      countdown.textContent = data.isRunEnd
        ? 'PROCESSING FAILURE...'
        : 'RESPAWNING IN ' + (data.duration || 1.8).toFixed(1) + 's';
    }
    this.showScreen(null);
  }

  updateDeathTauntCountdown(remaining) {
    var countdown = document.getElementById('death-taunt-countdown');
    if (!countdown) return;
    if (countdown.textContent.indexOf('PROCESSING') !== -1) return;
    countdown.textContent = 'RESPAWNING IN ' + Math.max(0, remaining).toFixed(1) + 's';
  }

  hideDeathTaunt() {
    var overlay = document.getElementById('death-taunt-overlay');
    if (overlay) overlay.classList.remove('active');
  }

  toggleRageModeConfirm() {
    var save = this.save || NEON.Storage.load();
    if (save.gameMode === 'rage') {
      save.gameMode = 'standard';
      NEON.Storage.update({ gameMode: 'standard' });
      this.save = save;
      this.refreshModeButtons();
      this.notify('STANDARD MODE ENABLED', 'cyan');
      return;
    }
    var ok = typeof window !== 'undefined' &&
      window.confirm('RAGE MODE\n\nThree lives.\nOne run.\nNo checkpoint mercy.\nLose all lives and return to Level 1.\n\nEnable Rage Mode?');
    if (!ok) return;
    save.gameMode = 'rage';
    NEON.Storage.update({ gameMode: 'rage' });
    this.save = save;
    this.refreshModeButtons();
    this.notify('RAGE MODE ENABLED — ×2.5 SCORE', 'orange');
  }

  toggleStreamerSafe() {
    var save = this.save || NEON.Storage.load();
    save.streamerSafe = !save.streamerSafe;
    NEON.Storage.update({ streamerSafe: save.streamerSafe });
    this.save = save;
    this.refreshModeButtons();
    this.notify('STREAMER-SAFE TAUNTS: ' + (save.streamerSafe ? 'ON' : 'OFF'), 'purple');
  }

  refreshModeButtons() {
    var save = this.save || NEON.Storage.load();
    var rage = document.getElementById('btn-rage-mode');
    var safe = document.getElementById('btn-streamer-safe');
    if (rage) {
      rage.textContent = save.gameMode === 'rage' ? 'Rage Mode: ON' : 'Rage Mode: OFF';
      rage.setAttribute('aria-pressed', save.gameMode === 'rage' ? 'true' : 'false');
    }
    if (safe) {
      safe.textContent = 'Streamer-Safe: ' + (save.streamerSafe !== false ? 'ON' : 'OFF');
      safe.setAttribute('aria-pressed', save.streamerSafe !== false ? 'true' : 'false');
    }
  }

  showAssistOffer() {
    var el = document.getElementById('assist-offer');
    if (el) el.classList.add('active');
  }

  hideAssistOffer() {
    var el = document.getElementById('assist-offer');
    if (el) el.classList.remove('active');
  }

  flashDamage() {
    var el = document.getElementById('damage-flash');
    if (!el) return;
    el.classList.add('active');
    setTimeout(function () { el.classList.remove('active'); }, 180);
  }

  setAlarmFlash(on) {
    var el = document.getElementById('alarm-flash');
    if (!el) return;
    if (on) el.classList.add('active');
    else el.classList.remove('active');
  }


  showBriefing(levelNum) {
    this.showScreen('briefing');
    var diff = NEON.getDifficultySettings(levelNum);
    var num = document.getElementById('brief-mission-num');
    var dif = document.getElementById('brief-difficulty');
    var head = document.getElementById('brief-heading');
    var desc = document.getElementById('brief-desc');
    var threats = document.getElementById('brief-threats');
    if (num) num.textContent = 'MISSION ' + (levelNum < 10 ? '0' : '') + levelNum;
    if (dif) dif.textContent = diff.sector;
    if (head) head.textContent = (diff.milestone && diff.milestone.name) || diff.sector;
    if (desc) {
      desc.textContent = levelNum >= 15
        ? 'Armed security is active. Use cover, break line of sight, and watch for aiming lasers.'
        : 'Slip past patrols, grab the keycard, breach the terminal, and reach extraction.';
    }
    if (threats) {
      threats.innerHTML = '';
      (diff.threatBadges || []).forEach(function (b) {
        var s = document.createElement('span');
        s.className = 'neo-badge neo-badge--red';
        s.textContent = b;
        threats.appendChild(s);
      });
    }
  }

  refreshLevelSelect() {
    var self = this;
    this.save = NEON.Storage.load();
    var tabs = document.getElementById('level-tabs');
    var grid = document.getElementById('level-grid');
    if (!tabs || !grid) return;
    var ranges = [[1,20],[21,40],[41,60],[61,80],[81,100]];
    tabs.innerHTML = '';
    ranges.forEach(function (r, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-tab' + (idx === self._levelTab ? ' active' : '');
      btn.textContent = r[0] + '–' + r[1];
      btn.addEventListener('click', function () {
        self._levelTab = idx;
        self.refreshLevelSelect();
      });
      tabs.appendChild(btn);
    });
    var range = ranges[this._levelTab] || ranges[0];
    var unlocked = this.save.unlockedLevel || 1;
    var stats = this.save.levelStats || {};
    grid.innerHTML = '';
    for (var n = range[0]; n <= range[1]; n++) {
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'level-tile';
      var locked = n > unlocked;
      if (locked) tile.classList.add('locked');
      if (stats[String(n)]) tile.classList.add('done');
      tile.innerHTML = '<span>' + n + '</span>' +
        (stats[String(n)] && stats[String(n)].rank ? '<span class="rank">' + stats[String(n)].rank + '</span>' : '');
      tile.disabled = locked;
      tile.setAttribute('aria-label', locked ? 'Level ' + n + ' locked' : 'Play level ' + n);
      (function (level) {
        tile.addEventListener('click', function () {
          if (level <= (self.save.unlockedLevel || 1)) {
            self.audio.play('click');
            self._emit('selectLevel', level);
          }
        });
      })(n);
      grid.appendChild(tile);
    }
  }

  showVictory(score, best, time, rank, extra) {
    var s = document.getElementById('vic-score');
    var b = document.getElementById('vic-best');
    var tEl = document.getElementById('vic-time');
    var r = document.getElementById('vic-rank');
    if (s) s.textContent = String(score);
    if (b) b.textContent = String(best);
    if (tEl) tEl.textContent = time;
    if (r) r.textContent = rank.letter + ' — ' + rank.title;
  }

  setCursor(mode) {
    document.body.classList.remove('menu-cursor', 'game-cursor');
    document.body.classList.add(mode === 'game' ? 'game-cursor' : 'menu-cursor');
  }
};

export { NEON };
export default NEON;
