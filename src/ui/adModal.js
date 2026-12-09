import { state } from "../core/state.js";
import { addEnergy } from "../loot/energy.js";
import { AD_REWARD_ENERGY, AD_COOLDOWN_SECONDS } from "../config/balance.js";

export function initAdModal(onChange) {
  const btn = document.getElementById("watchAddBtn");
  const dialog = document.getElementById("adDialog");
  const video = document.getElementById("adVideo");

  if (!btn || !dialog || !video) {
    console.error("Ad modal elements not found!");
    return;
  }

  let isWatching = false;

  function closeAd() {
    isWatching = false;
    video.pause();
    if (dialog.open) dialog.close();
  }

  btn.addEventListener("click", () => {
    if (Date.now() < state.adReadyAt) {
      return;
    }
    isWatching = true;
    dialog.showModal();
    video.currentTime = 0;
    video.play().catch((error) => {
      console.warn("Could not play ad video:", error);
      closeAd();
    });
  });

  video.addEventListener("ended", () => {
    if (!isWatching) {
      return;
    }
    closeAd();
    addEnergy(AD_REWARD_ENERGY);
    state.adReadyAt = Date.now() + AD_COOLDOWN_SECONDS * 1000;
    onChange();
  });

  video.addEventListener("error", () => {
    if (!isWatching) {
      return;
    }
    console.error("Ad video failed to load:", video.src);
    closeAd();
  });

  dialog.addEventListener("cancel", (e) => {
    if (isWatching) e.preventDefault();
  });
}