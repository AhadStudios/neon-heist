"use client";

export default function DeathTauntOverlay() {
  function stopBackdropDismiss(e) {
    e.stopPropagation();
  }

  return (
    <div
      className="screen death-overlay death-taunt-screen"
      id="death-taunt-overlay"
      role="dialog"
      aria-labelledby="death-taunt-message"
      aria-describedby="death-taunt-hint"
      aria-modal="true"
      onPointerDown={stopBackdropDismiss}
    >
      <div
        className="death-card"
        id="death-taunt-card"
        data-cause="GUARD"
        onPointerDown={stopBackdropDismiss}
      >
        <div className="death-card__top">
          <span className="death-card__cause" id="death-taunt-cause">
            GUARD CAPTURE
          </span>
          <span className="death-card__mode" id="death-taunt-mode">
            STANDARD RUN
          </span>
        </div>

        <p className="death-card__context" id="death-taunt-context">
          YOU GOT CAUGHT
        </p>

        <h2 className="death-card__taunt" id="death-taunt-message">
          Try harder, gang.
        </h2>

        <div className="death-card__stats" id="death-taunt-stats">
          <div className="death-stat">
            <span id="death-taunt-stat-1-label">LIVES</span>
            <strong id="death-taunt-stat-1-value">2</strong>
          </div>
          <div className="death-stat">
            <span id="death-taunt-stat-2-label">LEVEL</span>
            <strong id="death-taunt-stat-2-value">01 / 100</strong>
          </div>
          <div className="death-stat">
            <span id="death-taunt-stat-3-label">DEATHS HERE</span>
            <strong id="death-taunt-stat-3-value">1</strong>
          </div>
        </div>

        <p className="death-card__hint" id="death-taunt-hint">
          PRESS CONTINUE TO RESPAWN
        </p>

        <button
          type="button"
          className="death-card__continue"
          id="btn-death-skip"
        >
          RESPAWN
        </button>
      </div>
    </div>
  );
}
