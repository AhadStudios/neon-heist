"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function bindPointerButton(el, onDown, onUp) {
  if (!el) return function () {};
  function down(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
    onDown();
    el.classList.add("active");
  }
  function up(e) {
    e.preventDefault();
    e.stopPropagation();
    onUp();
    el.classList.remove("active");
    try {
      el.releasePointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
  }
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("lostpointercapture", up);
  return function cleanup() {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    el.removeEventListener("lostpointercapture", up);
  };
}

export default function TouchControls({ gameRef, showDirectionalButtons, enabled }) {
  const [isPhone, setIsPhone] = useState(false);
  const rootRef = useRef(null);

  useEffect(function () {
    if (typeof window === "undefined") return undefined;
    var mq = window.matchMedia("(max-width: 767px)");
    function sync() {
      setIsPhone(mq.matches);
    }
    sync();
    mq.addEventListener("change", sync);
    return function () {
      mq.removeEventListener("change", sync);
    };
  }, []);

  const getInput = useCallback(function () {
    var game = gameRef && gameRef.current;
    return game && game.input ? game.input : null;
  }, [gameRef]);

  useEffect(
    function () {
      if (!enabled || !isPhone) return undefined;
      var root = rootRef.current;
      if (!root) return undefined;

      var cleanups = [];
      var sprint = document.getElementById("touch-sprint");
      var interact = document.getElementById("touch-interact");
      var distract = document.getElementById("touch-distract");

      if (sprint) {
        cleanups.push(
          bindPointerButton(
            sprint,
            function () {
              var input = getInput();
              if (input) input.setSprint(true);
            },
            function () {
              var input = getInput();
              if (input) input.setSprint(false);
            }
          )
        );
      }

      if (interact) {
        cleanups.push(
          bindPointerButton(
            interact,
            function () {
              var input = getInput();
              if (input) input.touchInteractPressed = true;
            },
            function () {}
          )
        );
      }

      if (distract) {
        cleanups.push(
          bindPointerButton(
            distract,
            function () {
              var input = getInput();
              if (input) input.touchDistractPressed = true;
            },
            function () {}
          )
        );
      }

      return function () {
        for (var i = 0; i < cleanups.length; i++) cleanups[i]();
      };
    },
    [enabled, isPhone, getInput]
  );

  var showPad = showDirectionalButtons !== false && !isPhone;

  return (
    <div
      id="touch-controls"
      className="touch-controls"
      ref={rootRef}
      aria-hidden={!enabled || !isPhone ? "true" : "false"}
    >
      {showPad && (
        <div className="touch-pad mobile-movement-controls desktop-dpad">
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
      )}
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
