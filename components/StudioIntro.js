"use client";

import { useEffect, useState } from "react";

const STUDIO_NAME = "AhadStudios";

export default function StudioIntro({ onComplete }) {
  const [typed, setTyped] = useState("");
  const [ready, setReady] = useState(false);
  const [cursorDone, setCursorDone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    function clear() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function schedule(fn, ms) {
      clear();
      timer = setTimeout(fn, ms);
    }

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const typeSpeed = reduceMotion ? 35 : 105;
    const blankDelay = reduceMotion ? 80 : 250;
    const presentsDelay = reduceMotion ? 80 : 300;
    const holdDelay = reduceMotion ? 250 : 700;
    const exitDelay = reduceMotion ? 280 : 600;

    let charIndex = 0;

    function finish() {
      if (cancelled) return;
      setExiting(false);
      if (onComplete) onComplete();
    }

    function startExit() {
      if (cancelled) return;
      setCursorDone(true);
      setComplete(true);
      schedule(function () {
        if (cancelled) return;
        setExiting(true);
        schedule(finish, exitDelay);
      }, reduceMotion ? 120 : 420);
    }

    function typeNext() {
      if (cancelled) return;
      if (charIndex >= STUDIO_NAME.length) {
        schedule(startExit, holdDelay);
        return;
      }
      charIndex += 1;
      setTyped(STUDIO_NAME.slice(0, charIndex));
      schedule(typeNext, typeSpeed);
    }

    schedule(function () {
      if (cancelled) return;
      setReady(true);
      schedule(typeNext, presentsDelay);
    }, blankDelay);

    return function cleanup() {
      cancelled = true;
      clear();
    };
  }, [onComplete]);

  const rootClass = [
    "studio-intro",
    complete ? "studio-intro--complete" : "",
    exiting ? "studio-intro--exit" : ""
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} aria-label="AhadStudios introduction">
      <div className="studio-intro__background" aria-hidden="true">
        <span className="studio-intro__orb studio-intro__orb--a" />
        <span className="studio-intro__orb studio-intro__orb--b" />
        <span className="studio-intro__orb studio-intro__orb--c" />
        <span className="studio-intro__star studio-intro__star--1" />
        <span className="studio-intro__star studio-intro__star--2" />
        <span className="studio-intro__dot studio-intro__dot--1" />
        <span className="studio-intro__dot studio-intro__dot--2" />
        <span className="studio-intro__plus studio-intro__plus--1" />
        <span className="studio-intro__plus studio-intro__plus--2" />
      </div>
      <div className={"studio-intro__content" + (ready ? " is-ready" : "")}>
        <p className="studio-intro__eyebrow">PRESENTS</p>
        <div className="studio-intro__brand">
          <span className="studio-intro__typed">{typed}</span>
          <span
            className={
              "studio-intro__cursor" +
              (cursorDone ? " studio-intro__cursor--done" : "")
            }
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
