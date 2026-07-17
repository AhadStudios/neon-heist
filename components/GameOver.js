"use client";

export default function GameOver({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="gameover-screen"
      role="dialog"
      aria-labelledby="go-heading"
    >
      <div className="result-wrap result-modal neo-card result-wrap--fail">
        <div className="fail-icon" aria-hidden="true">
          !
        </div>
        <span className="neo-badge neo-badge--red">CAUGHT</span>
        <h2 className="panel-heading" id="go-heading">
          MISSION FAILED
        </h2>
        <p className="fail-msg" id="go-checkpoint-msg">
          Security locked the sector. Try a quieter approach.
        </p>
        <div className="stat-chips">
          <div className="neo-stat neo-stat--cream">
            <span className="neo-stat__label">FINAL SCORE</span>
            <span className="neo-stat__value" id="go-score">
              0
            </span>
          </div>
          <div className="neo-stat neo-stat--yellow">
            <span className="neo-stat__label">BEST SCORE</span>
            <span className="neo-stat__value" id="go-best">
              0
            </span>
          </div>
        </div>
        <div className="btn-row result-actions">
          <button
            type="button"
            className="neo-button neo-button--primary"
            id="btn-go-restart"
            aria-label="Restart Mission"
          >
            Restart Mission
          </button>
          <button
            type="button"
            className="neo-button neo-button--secondary main-menu-button"
            id="btn-go-menu"
            aria-label="Main Menu"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
