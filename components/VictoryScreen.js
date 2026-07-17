"use client";

export default function VictoryScreen({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="victory-screen"
      role="dialog"
      aria-labelledby="vic-heading"
    >
      <div className="result-wrap result-modal neo-card result-wrap--win">
        <span className="neo-badge neo-badge--ink">BLACK NETWORK BREACHED</span>
        <h2 className="panel-heading panel-heading--win" id="vic-heading">
          <span>HEIST</span>
          <span>COMPLETE</span>
        </h2>
        <div className="stat-chips">
          <div className="neo-stat neo-stat--lime neo-stat--lg">
            <span className="neo-stat__label">TOTAL SCORE</span>
            <span className="neo-stat__value" id="vic-score">
              0
            </span>
          </div>
          <div className="neo-stat neo-stat--purple">
            <span className="neo-stat__label">BEST</span>
            <span className="neo-stat__value" id="vic-best">
              0
            </span>
          </div>
          <div className="neo-stat neo-stat--cyan">
            <span className="neo-stat__label">TIME</span>
            <span className="neo-stat__value" id="vic-time">
              00:00
            </span>
          </div>
        </div>
        <div className="rank-display neo-card" id="vic-rank">
          RANK: S — GHOST OPERATIVE
        </div>
        <div className="btn-row result-actions">
          <button
            type="button"
            className="neo-button neo-button--primary"
            id="btn-play-again"
            aria-label="Play Again"
          >
            Play Again
          </button>
          <button
            type="button"
            className="neo-button neo-button--cyan"
            id="btn-vic-levels"
            aria-label="Level Select"
          >
            Level Select
          </button>
          <button
            type="button"
            className="neo-button neo-button--secondary main-menu-button"
            id="btn-vic-menu"
            aria-label="Main Menu"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
