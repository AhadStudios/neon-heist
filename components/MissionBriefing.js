"use client";

export default function MissionBriefing({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="briefing-screen"
      role="dialog"
      aria-labelledby="brief-heading"
    >
      <div className="brief-layout">
        <div className="brief-main neo-card">
          <span className="neo-badge neo-badge--purple" id="brief-mission-num">
            MISSION 01
          </span>
          <span className="neo-badge neo-badge--orange" id="brief-difficulty">
            TRAINING
          </span>
          <div className="threat-badges" id="brief-threats" />
          <h2 className="panel-heading" id="brief-heading">
            BLACK VAULT INFILTRATION
          </h2>
          <p className="brief-desc" id="brief-desc">
            Slip past patrols, grab the keycard, breach the terminal, and reach
            extraction before lockdown.
          </p>
          <div className="btn-row">
            <button
              type="button"
              className="neo-button neo-button--primary"
              id="btn-begin"
              aria-label="Begin Infiltration"
            >
              Begin Infiltration
            </button>
            <button
              type="button"
              className="neo-button neo-button--secondary"
              id="btn-brief-back"
              aria-label="Back to menu"
            >
              Back
            </button>
          </div>
        </div>
        <div className="brief-side">
          <div className="neo-card brief-card brief-card--lime">
            <h3>OBJECTIVES</h3>
            <ul className="check-list">
              <li>
                <span className="check-box" aria-hidden="true" />
                Find the access keycard
              </li>
              <li>
                <span className="check-box" aria-hidden="true" />
                Hack the security terminal
              </li>
              <li>
                <span className="check-box" aria-hidden="true" />
                Download the encrypted data
              </li>
              <li>
                <span className="check-box" aria-hidden="true" />
                Reach the extraction zone
              </li>
            </ul>
          </div>
          <div className="neo-card brief-card brief-card--pink">
            <h3>THREATS</h3>
            <ul className="check-list check-list--threat">
              <li>
                <span className="threat-dot" aria-hidden="true" />
                Armed patrol guards
              </li>
              <li>
                <span className="threat-dot" aria-hidden="true" />
                Rotating security cameras
              </li>
              <li>
                <span className="threat-dot" aria-hidden="true" />
                Laser detection zones
              </li>
              <li>
                <span className="threat-dot" aria-hidden="true" />
                Limited sprint energy
              </li>
            </ul>
          </div>
          <div className="neo-card brief-card brief-card--cyan">
            <h3>REWARD</h3>
            <p className="reward-line">
              Beat your best score & climb the ranks.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
