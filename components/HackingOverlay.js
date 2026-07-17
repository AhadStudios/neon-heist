"use client";

export default function HackingOverlay({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="hacking-panel"
      role="dialog"
      aria-labelledby="hack-title"
    >
      <div className="hack-card neo-card">
        <div className="hack-header">
          <span className="neo-badge neo-badge--pink">MINI-GAME</span>
          <h2 id="hack-title">CRACK THE CODE</h2>
          <p>Repeat the security sequence</p>
        </div>
        <div className="hack-timer-row">
          <div className="neo-progress neo-progress--thick">
            <div
              className="neo-progress__fill hack-timer-bar"
              id="hack-timer-bar"
            />
          </div>
          <span className="neo-badge neo-badge--orange" id="hack-attempts-badge">
            TRIES <span id="hack-mistakes">0</span>/3
          </span>
        </div>
        <div
          className="hack-sequence"
          id="hack-sequence"
          aria-label="Target sequence"
        />
        <div
          className="hack-buttons"
          id="hack-buttons"
          role="group"
          aria-label="Symbol buttons"
        />
        <div className="hack-meta">
          <span className="neo-badge">
            PROGRESS <span id="hack-progress">0</span>/
            <span id="hack-length">4</span>
          </span>
        </div>
      </div>
    </div>
  );
}
