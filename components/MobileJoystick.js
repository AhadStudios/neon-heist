"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_RADIUS = 48;
const DEAD_ZONE = 8;
const OUTER_SIZE = 96;
const KNOB_SIZE = 44;

function computeVector(dx, dy) {
  var distance = Math.hypot(dx, dy);
  if (distance < DEAD_ZONE) return { x: 0, y: 0, knobX: 0, knobY: 0 };
  var limited = Math.min(distance, MAX_RADIUS);
  var nx = dx / distance;
  var ny = dy / distance;
  var scale = limited / MAX_RADIUS;
  return {
    x: nx * scale,
    y: ny * scale,
    knobX: nx * limited,
    knobY: ny * limited
  };
}

function isInteractiveTarget(target) {
  if (!target || !target.closest) return false;
  return !!target.closest(
    "button, a, input, textarea, select, .screen.active, #hud, .mobile-action-controls, .mobile-pause-btn, #hacking-panel, #death-taunt-overlay"
  );
}

export default function MobileJoystick({ gameRef, enabled }) {
  const zoneRef = useRef(null);
  const pointerRef = useRef(null);
  const [visual, setVisual] = useState(null);

  const pushVector = useCallback(
    function (x, y) {
      var game = gameRef.current;
      if (game && game.input) game.input.setJoystick(x, y);
    },
    [gameRef]
  );

  const clearInput = useCallback(
    function () {
      pointerRef.current = null;
      var game = gameRef.current;
      if (game && game.input) game.input.clearJoystick();
      setVisual(null);
    },
    [gameRef]
  );

  useEffect(
    function () {
      if (!enabled) {
        clearInput();
        return undefined;
      }

      var zone = zoneRef.current;
      if (!zone) return undefined;

      function inMovementZone(clientX, clientY) {
        var rect = zone.getBoundingClientRect();
        if (
          clientX < rect.left ||
          clientX > rect.right ||
          clientY < rect.top ||
          clientY > rect.bottom
        ) {
          return false;
        }
        var relX = (clientX - rect.left) / rect.width;
        return relX <= 0.65;
      }

      function clampVisual(x, y, rect) {
        var pad = 52;
        var minX = rect.left + pad;
        var maxX = rect.right - pad;
        var minY = rect.top + 72;
        var maxY = rect.bottom - 180;
        return {
          x: Math.max(minX, Math.min(x, maxX)),
          y: Math.max(minY, Math.min(y, maxY))
        };
      }

      function movementBlocked() {
        if (!enabled) return true;
        var game = gameRef.current;
        if (game && game.state === "DEATH_TAUNT") return true;
        return false;
      }

      function onPointerDown(e) {
        if (movementBlocked()) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (isInteractiveTarget(e.target)) return;
        if (!inMovementZone(e.clientX, e.clientY)) return;
        if (pointerRef.current != null) return;

        pointerRef.current = {
          id: e.pointerId,
          originX: e.clientX,
          originY: e.clientY
        };

        var rect = zone.getBoundingClientRect();
        var pos = clampVisual(e.clientX, e.clientY, rect);
        setVisual({
          x: pos.x,
          y: pos.y,
          knobX: 0,
          knobY: 0,
          visible: true
        });

        try {
          zone.setPointerCapture(e.pointerId);
        } catch (err) {
          /* ignore */
        }
        e.preventDefault();
      }

      function onPointerMove(e) {
        if (!pointerRef.current || pointerRef.current.id !== e.pointerId) return;
        var dx = e.clientX - pointerRef.current.originX;
        var dy = e.clientY - pointerRef.current.originY;
        var vec = computeVector(dx, dy);
        pushVector(vec.x, vec.y);
        setVisual(function (prev) {
          if (!prev) return prev;
          return {
            ...prev,
            knobX: vec.knobX,
            knobY: vec.knobY,
            visible: true
          };
        });
        e.preventDefault();
      }

      function endPointer(e) {
        if (!pointerRef.current || pointerRef.current.id !== e.pointerId) return;
        clearInput();
        try {
          zone.releasePointerCapture(e.pointerId);
        } catch (err) {
          /* ignore */
        }
        e.preventDefault();
      }

      zone.addEventListener("pointerdown", onPointerDown);
      zone.addEventListener("pointermove", onPointerMove);
      zone.addEventListener("pointerup", endPointer);
      zone.addEventListener("pointercancel", endPointer);
      zone.addEventListener("lostpointercapture", endPointer);

      return function cleanup() {
        zone.removeEventListener("pointerdown", onPointerDown);
        zone.removeEventListener("pointermove", onPointerMove);
        zone.removeEventListener("pointerup", endPointer);
        zone.removeEventListener("pointercancel", endPointer);
        zone.removeEventListener("lostpointercapture", endPointer);
        clearInput();
      };
    },
    [enabled, clearInput, pushVector]
  );

  return (
    <>
      <div
        ref={zoneRef}
        className="mobile-movement-zone"
        aria-hidden={!enabled}
      />
      {visual && visual.visible && (
        <div
          className="mobile-joystick-visual"
          style={{
            left: visual.x - OUTER_SIZE / 2,
            top: visual.y - OUTER_SIZE / 2
          }}
          aria-hidden="true"
        >
          <div className="mobile-joystick-visual__ring" />
          <div
            className="mobile-joystick-visual__knob"
            style={{
              transform: `translate(${visual.knobX}px, ${visual.knobY}px)`
            }}
          />
        </div>
      )}
    </>
  );
}
