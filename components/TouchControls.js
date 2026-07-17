"use client";

export default function TouchControls() {
  return (
    <div id="touch-controls" className="touch-controls" aria-hidden="true">
      <div className="touch-pad mobile-movement-controls">
        <button
          type="button"
          className="touch-btn touch-up"
          data-dir="up"
          aria-label="Move up"
        >
          ▲
        </button>
        <button
          type="button"
          className="touch-btn touch-down"
          data-dir="down"
          aria-label="Move down"
        >
          ▼
        </button>
        <button
          type="button"
          className="touch-btn touch-left"
          data-dir="left"
          aria-label="Move left"
        >
          ◀
        </button>
        <button
          type="button"
          className="touch-btn touch-right"
          data-dir="right"
          aria-label="Move right"
        >
          ▶
        </button>
      </div>
      <div className="touch-actions mobile-action-controls">
        <button
          type="button"
          className="touch-btn touch-btn--lime"
          id="touch-interact"
          aria-label="Interact"
        >
          E
        </button>
        <button
          type="button"
          className="touch-btn touch-btn--cyan"
          id="touch-sprint"
          aria-label="Sprint"
        >
          SPRINT
        </button>
        <button
          type="button"
          className="touch-btn touch-btn--orange"
          id="touch-distract"
          aria-label="Throw distraction"
        >
          NOISE
        </button>
      </div>
    </div>
  );
}
