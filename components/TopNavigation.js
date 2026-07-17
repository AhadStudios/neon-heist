"use client";

export default function TopNavigation({ entering }) {
  return (
    <header
      className={
        "top-nav top-navigation desktop-only-chrome neo-card" +
        (entering ? " is-entering" : "")
      }
      id="top-nav"
    >
      <div className="top-nav__brand nav-brand">
        <span className="top-nav__logo nav-brand-logo" aria-hidden="true">
          NH
        </span>
        <div className="top-nav__titles nav-brand-copy">
          <span className="neo-badge neo-badge--ink nav-brand-title">
            NEON HEIST
          </span>
          <span className="top-nav__section nav-brand-state" id="nav-section">
            Main Menu
          </span>
        </div>
      </div>
      <div className="top-nav__actions top-navigation-actions">
        <div
          className="neo-badge neo-badge--yellow top-nav__score"
          aria-label="Best score"
        >
          BEST <strong id="menu-best-score">0</strong>
        </div>
        <button
          type="button"
          className="neo-icon-button"
          id="btn-top-howto"
          aria-label="How to Play"
        >
          ?
        </button>
        <button
          type="button"
          className="neo-icon-button"
          id="btn-top-sound"
          aria-label="Toggle sound"
          aria-pressed="true"
        >
          🔊
        </button>
      </div>
    </header>
  );
}
