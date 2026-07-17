"use client";

export default function HowToPlay({ active }) {
  return (
    <div
      className={"screen" + (active ? " active" : "")}
      id="howto-screen"
      role="dialog"
      aria-labelledby="howto-heading"
    >
      <div className="howto-wrap neo-card">
        <span className="neo-badge">OPERATIONS MANUAL</span>
        <h2 className="panel-heading" id="howto-heading">
          HOW TO PLAY
        </h2>
        <div className="howto-grid">
          <div className="neo-card howto-card howto-card--cream">
            <h3>MOVEMENT</h3>
            <div className="keycap-row">
              <span className="neo-keycap">W</span>
              <span className="neo-keycap">A</span>
              <span className="neo-keycap">S</span>
              <span className="neo-keycap">D</span>
            </div>
            <p>Or use arrow keys</p>
          </div>
          <div className="neo-card howto-card howto-card--cyan">
            <h3>SPRINT</h3>
            <span className="neo-keycap neo-keycap--wide">SHIFT</span>
            <p>Drain energy to move faster</p>
          </div>
          <div className="neo-card howto-card howto-card--lime">
            <h3>INTERACT</h3>
            <span className="neo-keycap">E</span>
            <p>Collect, hack, extract</p>
          </div>
          <div className="neo-card howto-card howto-card--orange">
            <h3>DISTRACTION</h3>
            <span className="neo-keycap neo-keycap--wide">SPACE</span>
            <p>Throw a noise decoy</p>
          </div>
          <div className="neo-card howto-card howto-card--pink">
            <h3>PAUSE</h3>
            <span className="neo-keycap neo-keycap--wide">ESC</span>
            <p>Freeze the mission</p>
          </div>
          <div className="neo-card howto-card howto-card--purple">
            <h3>OBJECTIVE</h3>
            <ul className="mini-list">
              <li>Find keycard</li>
              <li>Hack terminal</li>
              <li>Steal data</li>
              <li>Reach extraction</li>
            </ul>
          </div>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className="neo-button neo-button--secondary"
            id="btn-howto-back"
            aria-label="Back to menu"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
