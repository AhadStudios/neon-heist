"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import StudioIntro from "@/components/StudioIntro";
import TopNavigation from "@/components/TopNavigation";
import MainMenu from "@/components/MainMenu";
import MissionBriefing from "@/components/MissionBriefing";
import HowToPlay from "@/components/HowToPlay";
import LevelSelect from "@/components/LevelSelect";
import GameCanvas from "@/components/GameCanvas";
import GameHUD from "@/components/GameHUD";
import HackingOverlay from "@/components/HackingOverlay";
import PauseMenu from "@/components/PauseMenu";
import LevelComplete from "@/components/LevelComplete";
import GameOver from "@/components/GameOver";
import VictoryScreen from "@/components/VictoryScreen";
import Notifications from "@/components/Notifications";
import TouchControls from "@/components/TouchControls";
import MobileJoystick from "@/components/MobileJoystick";
import DeathTauntOverlay from "@/components/DeathTauntOverlay";

export default function NeonHeistApp() {
  const [phase, setPhase] = useState("intro");
  const [appScreen, setAppScreen] = useState("main-menu");
  const [menuEntering, setMenuEntering] = useState(false);
  const [navEntering, setNavEntering] = useState(false);
  const [gameplayPhase, setGameplayPhase] = useState("");
  const [initError, setInitError] = useState(null);
  const gameRef = useRef(null);
  const introDoneRef = useRef(false);
  const enterTimerRef = useRef(null);

  const isPlaying = appScreen === "playing";
  const isImmersive =
    appScreen === "playing" ||
    appScreen === "paused" ||
    appScreen === "hacking";

  const handleIntroComplete = useCallback(() => {
    if (introDoneRef.current) return;
    introDoneRef.current = true;
    if (typeof document !== "undefined") {
      document.body.classList.remove("is-intro-playing");
      document.body.classList.add("is-menu-revealing");
    }
    setPhase("app");
    setMenuEntering(true);
    setNavEntering(true);
    setAppScreen("main-menu");
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (phase === "intro") {
      document.body.classList.add("is-intro-playing");
    }
    return function cleanup() {
      document.body.classList.remove("is-intro-playing");
      document.body.classList.remove("is-menu-revealing");
    };
  }, [phase]);

  useEffect(() => {
    if (!menuEntering) return undefined;
    const t = setTimeout(function () {
      setMenuEntering(false);
      setNavEntering(false);
      if (typeof document !== "undefined") {
        document.body.classList.remove("is-menu-revealing");
      }
    }, 950);
    return function cleanup() {
      clearTimeout(t);
    };
  }, [menuEntering]);

  useEffect(() => {
    if (enterTimerRef.current) {
      clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }

    let rafId = 0;

    if (isPlaying) {
      setGameplayPhase("");
      rafId = requestAnimationFrame(function () {
        setGameplayPhase("gameplay-entering");
        enterTimerRef.current = setTimeout(function () {
          setGameplayPhase("gameplay-active");
          enterTimerRef.current = null;
        }, 450);
      });
      if (gameRef.current && typeof gameRef.current.resize === "function") {
        requestAnimationFrame(function () {
          if (gameRef.current && typeof gameRef.current.resize === "function") {
            gameRef.current.resize();
          }
        });
      }
    } else {
      setGameplayPhase(isImmersive ? "gameplay-active" : "");
      if (gameRef.current && typeof gameRef.current.resize === "function") {
        requestAnimationFrame(function () {
          if (gameRef.current && typeof gameRef.current.resize === "function") {
            gameRef.current.resize();
          }
        });
      }
    }

    return function cleanup() {
      if (rafId) cancelAnimationFrame(rafId);
      if (enterTimerRef.current) {
        clearTimeout(enterTimerRef.current);
        enterTimerRef.current = null;
      }
    };
  }, [isPlaying, isImmersive]);

  const handleScreenChange = useCallback((name) => {
    if (!name) {
      setAppScreen("playing");
      return;
    }
    const map = {
      menu: "main-menu",
      briefing: "mission-briefing",
      howto: "how-to-play",
      levelSelect: "level-select",
      pause: "paused",
      hacking: "hacking",
      levelComplete: "level-complete",
      gameover: "game-over",
      victory: "victory",
      deathTaunt: "death-taunt"
    };
    setAppScreen(map[name] || name);
  }, []);

  const handleGameReady = useCallback(
    (game) => {
      gameRef.current = game;
      if (game.ui) {
        game.ui.onScreenChange = handleScreenChange;
        game.ui.refreshScreenRefs();
      }
      if (typeof game.resize === "function") {
        requestAnimationFrame(function () {
          game.resize();
        });
      }
    },
    [handleScreenChange]
  );

  if (initError) {
    return (
      <div className="studio-intro" role="alert">
        <div className="studio-intro__content is-ready">
          <p className="studio-intro__eyebrow">SYSTEM FAULT</p>
          <div className="studio-intro__brand">
            <span
              className="studio-intro__typed"
              style={{ fontSize: "clamp(1.6rem, 6vw, 3rem)" }}
            >
              NEON HEIST COULD NOT INITIALIZE
            </span>
          </div>
          <p style={{ marginTop: 18, fontWeight: 700 }}>
            Refresh the page and try again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {phase === "intro" && <StudioIntro onComplete={handleIntroComplete} />}

      {phase === "app" && (
        <div
          id="game-root"
          className={
            "neon-app" +
            (isPlaying ? " is-playing" : "") +
            (isImmersive ? " is-immersive" : "") +
            (gameplayPhase ? " " + gameplayPhase : "")
          }
          role="application"
          aria-label="Neon Heist game"
          data-app-screen={appScreen}
          data-game-state={appScreen}
        >
          <div className="bg-decor page-decoration" aria-hidden="true">
            <span className="deco star s1" />
            <span className="deco star s2" />
            <span className="deco star s3" />
            <span className="deco plus p1" />
            <span className="deco plus p2" />
            <span className="deco dot d1" />
            <span className="deco dot d2" />
            <span className="deco blob b1" />
            <span className="deco blob b2" />
            <span className="deco spark sp1" />
            <span className="deco spark sp2" />
          </div>

          <div className="app-shell">
            <TopNavigation entering={navEntering} />

            <div className="game-frame game-shell screen-container neo-card" id="game-frame">
              <div
                className="gameplay-canvas-container mobile-game-canvas-container"
                id="gameplay-canvas-container"
              >
                <GameCanvas
                  onReady={handleGameReady}
                  onError={setInitError}
                  gameOptions={{ onScreenChange: handleScreenChange }}
                />
              </div>

              <div
                className="fx-overlay damage-flash"
                id="damage-flash"
                aria-hidden="true"
              />
              <div
                className="fx-overlay alarm-flash"
                id="alarm-flash"
                aria-hidden="true"
              />

              <GameHUD />
              <Notifications />

              <div id="level-intro" aria-hidden="true">
                <div className="level-intro-card neo-card">
                  <div className="intro-level" id="intro-level">
                    LEVEL 01
                  </div>
                  <div className="intro-name" id="intro-name">
                    ENTRY SECTOR
                  </div>
                </div>
              </div>

              {/* All overlays stay mounted so the engine can find IDs and bind once.
                  Active visibility is toggled by the game via the `.active` class. */}
              <MainMenu
                entering={menuEntering}
                active={appScreen === "main-menu"}
              />
              <MissionBriefing active={appScreen === "mission-briefing"} />
              <HowToPlay active={appScreen === "how-to-play"} />
              <LevelSelect active={appScreen === "level-select"} />
              <PauseMenu active={appScreen === "paused"} />
              <HackingOverlay active={appScreen === "hacking"} />
              <LevelComplete active={appScreen === "level-complete"} />
              <GameOver active={appScreen === "game-over"} />
              <VictoryScreen active={appScreen === "victory"} />
              <DeathTauntOverlay />
              <div className="assist-offer neo-card" id="assist-offer" aria-hidden="true">
                <p className="assist-offer__title">TACTICAL ASSIST AVAILABLE</p>
                <div className="assist-offer__actions">
                  <button type="button" className="neo-button neo-button--lime" id="btn-assist-medkit">
                    Extra Medkit
                  </button>
                  <button type="button" className="neo-button neo-button--cyan" id="btn-assist-alarm">
                    Slower Alarm
                  </button>
                  <button type="button" className="neo-button neo-button--pink" id="btn-assist-cloak">
                    Cloak Charge
                  </button>
                </div>
              </div>
              <MobileJoystick
                gameRef={gameRef}
                enabled={
                  appScreen === "playing" &&
                  gameplayPhase === "gameplay-active"
                }
              />
              <TouchControls
                gameRef={gameRef}
                enabled={
                  (appScreen === "playing" || appScreen === "hacking") &&
                  appScreen !== "death-taunt"
                }
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
