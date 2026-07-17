"use client";

export default function MainMenu({ entering, active }) {
  return (
    <div
      className={
        "screen main-menu-screen" +
        (active ? " active" : "") +
        (entering ? " is-entering" : "")
      }
      id="main-menu"
      role="dialog"
      aria-labelledby="logo-title"
    >
      <div className="menu-decoration-layer" aria-hidden="true">
        <span className="menu-orb menu-orb--a" />
        <span className="menu-orb menu-orb--b" />
        <span className="menu-orb menu-orb--c" />
        <span className="menu-orb menu-orb--d" />
        <span className="menu-dot menu-dot--1" />
        <span className="menu-dot menu-dot--2" />
        <span className="menu-dot menu-dot--3" />
        <span className="menu-dot menu-dot--4" />
      </div>
      <div className="menu-layout main-menu-content">
        <div className="menu-copy menu-left">
          <span className="neo-badge menu-badge">AN AHADSTUDIOS GAME</span>
          <h1 className="logo-title main-menu-title" id="logo-title">
            <span>NEON</span>
            <span>HEIST</span>
          </h1>
          <p className="logo-sub menu-subtitle">STEAL. HACK. ESCAPE.</p>
          <p className="menu-desc">
            Infiltrate the vault, crack the terminal, and extract the data
            before security locks you down.
          </p>
          <div className="menu-buttons menu-actions">
            <button
              type="button"
              className="neo-button neo-button--primary"
              id="btn-continue"
              aria-label="Continue"
            >
              Continue
            </button>
            <button
              type="button"
              className="neo-button neo-button--cyan"
              id="btn-level-select"
              aria-label="Level Select"
            >
              Level Select
            </button>
            <button
              type="button"
              className="neo-button neo-button--secondary"
              id="btn-howto"
              aria-label="How to Play"
            >
              How to Play
            </button>
            <button
              type="button"
              className="neo-button neo-button--pink"
              id="btn-sound"
              aria-label="Toggle sound"
              aria-pressed="true"
            >
              Sound: ON
            </button>
            <button
              type="button"
              className="neo-button neo-button--orange"
              id="btn-rage-mode"
              aria-label="Toggle Rage Mode"
            >
              Rage Mode: OFF
            </button>
            <button
              type="button"
              className="neo-button neo-button--pink"
              id="btn-streamer-safe"
              aria-label="Toggle streamer-safe taunts"
            >
              Streamer-Safe: ON
            </button>
            <button
              type="button"
              className="neo-button neo-button--orange"
              id="btn-new-game"
              aria-label="New Game"
            >
              New Game
            </button>
            <button
              type="button"
              className="neo-button neo-button--primary"
              id="btn-start"
              aria-label="Start Mission"
              hidden
            >
              Start Mission
            </button>
          </div>
        </div>
        <div className="menu-right">
          <div className="menu-hero neo-card menu-hero--pink agent-card">
            <div className="thief-sticker" aria-hidden="true">
              <div className="thief-sticker__body" />
              <div className="thief-sticker__visor" />
              <div className="thief-sticker__eye" />
              <div className="thief-sticker__bag" />
            </div>
            <span className="neo-badge neo-badge--ink sticker-label sticker-label--top">
              AGENT
            </span>
            <span className="neo-badge neo-badge--lime sticker-label sticker-label--bot">
              LVL 01
            </span>
            <span className="deco star hero-star" />
          </div>
        </div>
      </div>
    </div>
  );
}
