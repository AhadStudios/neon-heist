"use client";

export default function PauseMenu({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="pause-screen"
      role="dialog"
      aria-labelledby="pause-heading"
    >
      <div className="pause-card neo-card">
        <h2 className="panel-heading panel-heading--xl" id="pause-heading">
          PAUSED
        </h2>
        <p className="pause-summary">
          Mission suspended — security is still watching.
        </p>
        <div className="menu-buttons">
          <button
            type="button"
            className="neo-button neo-button--primary"
            id="btn-resume"
            aria-label="Resume"
          >
            Resume
          </button>
          <button
            type="button"
            className="neo-button neo-button--orange"
            id="btn-restart"
            aria-label="Restart Level"
          >
            Restart Level
          </button>
          <button
            type="button"
            className="neo-button neo-button--cyan"
            id="btn-pause-controls"
            aria-label="Controls"
          >
            Controls
          </button>
          <button
            type="button"
            className="neo-button neo-button--pink"
            id="btn-pause-sound"
            aria-label="Toggle sound"
          >
            Sound: ON
          </button>
          <button
            type="button"
            className="neo-button neo-button--secondary"
            id="btn-pause-menu"
            aria-label="Return to Main Menu"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
