"use client";

export default function LevelComplete({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="level-complete-screen"
      role="dialog"
      aria-labelledby="lc-heading"
    >
      <div className="result-wrap result-modal neo-card">
        <span className="neo-badge neo-badge--lime">EXTRACTION SUCCESS</span>
        <h2 className="panel-heading" id="lc-heading">
          LEVEL COMPLETE
        </h2>
        <div className="score-breakdown score-grid" id="score-breakdown" />
        <div className="btn-row result-actions">
          <button
            type="button"
            className="neo-button neo-button--primary"
            id="btn-next-level"
            aria-label="Next Level"
          >
            Next Level
          </button>
          <button
            type="button"
            className="neo-button neo-button--orange"
            id="btn-replay-level"
            aria-label="Replay Level"
          >
            Replay
          </button>
          <button
            type="button"
            className="neo-button neo-button--secondary main-menu-button"
            id="btn-lc-menu"
            aria-label="Main Menu"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
