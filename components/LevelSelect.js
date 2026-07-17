"use client";

export default function LevelSelect({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="level-select-screen"
      role="dialog"
      aria-labelledby="ls-heading"
    >
      <div className="level-select-wrap neo-card">
        <span className="neo-badge">CAMPAIGN</span>
        <h2 className="panel-heading" id="ls-heading">
          LEVEL SELECT
        </h2>
        <div className="level-select-tabs" id="level-tabs" role="tablist" />
        <div
          className="level-grid"
          id="level-grid"
          role="listbox"
          aria-label="Levels"
        />
        <div className="btn-row">
          <button
            type="button"
            className="neo-button neo-button--secondary"
            id="btn-ls-back"
            aria-label="Back to menu"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
