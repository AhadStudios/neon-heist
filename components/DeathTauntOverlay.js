"use client";

export default function DeathTauntOverlay({ active }) {
  return (
    <div
      className={"screen death-taunt-screen" + (active ? " active" : "")}
      id="death-taunt-overlay"
      role="dialog"
      aria-labelledby="death-taunt-title"
      aria-modal="true"
    >
      <div className="death-taunt-card neo-card" id="death-taunt-card" data-cause="GUARD">
        <span className="neo-badge death-taunt-badge" id="death-taunt-badge">
          GUARD
        </span>
        <h2 className="death-taunt-title panel-heading" id="death-taunt-title">
          GUARD CAPTURED YOU
        </h2>
        <p className="death-taunt-message" id="death-taunt-message">
          Try harder, gang.
        </p>
        <div className="death-taunt-meta">
          <span id="death-taunt-lives">LIVES REMAINING: 2</span>
          <span id="death-taunt-level">LEVEL 01</span>
        </div>
        <div className="death-taunt-countdown" id="death-taunt-countdown">
          RESPAWNING IN 1.8s
        </div>
        <button
          type="button"
          className="neo-button neo-button--primary death-taunt-skip"
          id="btn-death-skip"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
