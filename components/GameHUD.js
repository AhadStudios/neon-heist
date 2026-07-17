"use client";

export default function GameHUD() {
  return (
    <div id="hud" className="mobile-hud" aria-live="polite">
      <div className="hud-card hud-tl mobile-hud__objective mobile-hud-top neo-card">
        <div className="hud-card__label" id="hud-level">
          LEVEL 01 / 100
        </div>
        <div className="hud-card__title" id="hud-mission">
          ENTRY SECTOR
        </div>
        <div className="hud-card__obj" id="hud-objective">
          Find the access keycard
        </div>
        <div className="hud-card__obj-short" id="hud-objective-short" aria-hidden="true">
          FIND KEYCARD
        </div>
        <div className="neo-progress neo-progress--sm hud-desktop-only">
          <div
            className="neo-progress__fill"
            id="hud-obj-bar"
            style={{ width: "0%" }}
          />
        </div>
        <div className="hud-card__meta hud-desktop-only" id="hud-progress">
          0 / 3
        </div>
      </div>

      <div
        className="hud-card hud-tc mobile-hud__security mobile-hud-top neo-card"
        id="alarm-card"
        data-status="undetected"
      >
        <div className="hud-card__label">SECURITY</div>
        <div className="alarm-status" id="alarm-status">
          UNDETECTED
        </div>
        <div
          className="neo-progress"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          id="alarm-meter"
        >
          <div className="neo-progress__fill alarm-bar" id="alarm-bar" />
        </div>
      </div>

      <div className="hud-card hud-tr mobile-hud__score mobile-hud-top neo-card">
        <div className="hud-stat">
          <span className="hud-stat__label">SCORE</span>
          <span className="hud-stat__value" id="hud-score">
            0
          </span>
        </div>
        <div className="hud-stat hud-best-stat">
          <span className="hud-stat__label">BEST</span>
          <span className="hud-stat__value" id="hud-best">
            0
          </span>
        </div>
        <div className="hud-stat">
          <span className="hud-stat__label">TIME</span>
          <span className="hud-stat__value" id="hud-timer">
            00:00
          </span>
        </div>
      </div>

      <button
        type="button"
        className="mobile-pause-btn"
        id="btn-mobile-pause"
        aria-label="Pause game"
      >
        <span aria-hidden="true">❚❚</span>
      </button>

      <div className="hud-card hud-bl mobile-hud__status mobile-player-status mobile-hud-bottom neo-card">
        <div className="health-row">
          <span className="hud-card__label">HP</span>
          <div
            className="health-bar-wrap"
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={100}
            id="health-meter"
          >
            <div className="health-bar" id="health-bar" />
          </div>
        </div>
        <div className="lives" id="hud-lives" aria-label="Lives remaining">
          <div className="life-pip" title="Life" />
          <div className="life-pip" title="Life" />
          <div className="life-pip" title="Life" />
        </div>
        <div className="distract-count">
          DEVICES <span id="hud-devices">3</span>
        </div>
        <div className="powerup-timer" id="powerup-timer" />
      </div>

      <div className="hud-bc mobile-interact-prompt">
        <div
          className="interact-prompt neo-card"
          id="interact-prompt"
          role="status"
        />
      </div>

      <div className="hud-card hud-br mobile-hud__sprint mobile-sprint-status mobile-hud-bottom neo-card">
        <div className="hud-card__label">SPRINT</div>
        <div
          className="neo-progress"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={100}
        >
          <div className="neo-progress__fill sprint-bar" id="sprint-bar" />
        </div>
      </div>
    </div>
  );
}
