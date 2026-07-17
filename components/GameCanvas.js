"use client";

import { useEffect, useRef } from "react";

/**
 * Mounts the canvas game engine once. Keeps mutable engine in a ref.
 */
export default function GameCanvas({ onReady, onError, gameOptions }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const startedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas || startedRef.current) return undefined;
    startedRef.current = true;

    (async function boot() {
      try {
        const mod = await import("@/lib/game/game.js");
        const Game = mod.default;
        if (cancelled || !canvas) return;
        const game = new Game(canvas, {
          skipIntro: true,
          reactMode: true,
          ...(gameOptions || {})
        });
        if (cancelled) {
          if (typeof game.destroy === "function") game.destroy();
          return;
        }
        gameRef.current = game;
        game.start({ skipIntro: true });
        if (onReady) onReady(game);
      } catch (err) {
        console.error("NEON HEIST failed to initialize", err);
        if (onError) onError(err);
      }
    })();

    return function cleanup() {
      cancelled = true;
      if (gameRef.current && typeof gameRef.current.destroy === "function") {
        gameRef.current.destroy();
      }
      gameRef.current = null;
      startedRef.current = false;
    };
    // intentionally mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      id="game-canvas"
      ref={canvasRef}
      width={960}
      height={640}
      aria-label="Neon Heist playfield"
      style={{ touchAction: "none" }}
    />
  );
}
