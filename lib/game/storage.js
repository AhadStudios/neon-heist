import NEON from "./neon.js";
import "./config.js";

export function loadGameProgress() {
  return NEON.Storage.load();
}

export function saveGameProgress(progress) {
  NEON.Storage.save(progress);
  return progress;
}

export function resetGameProgress() {
  return NEON.Storage.resetProgress();
}

export function updateGameProgress(partial) {
  return NEON.Storage.update(partial);
}

export { NEON };
