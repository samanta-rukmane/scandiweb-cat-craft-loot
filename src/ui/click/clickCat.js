import { save } from "../../storage/save.js";
import { showClickEffect } from "./clickEffect.js";
import { clickCat, buyClick } from "../../core/economy.js";
import { notifyAchievements } from "../../core/achievements.js";
import { assetUrl } from "../../config/paths.js";
import { playSound } from "../sound.js";

const catMeow = new Audio(assetUrl("/sounds/cat_meow.mp3"));
catMeow.volume = 0.5;

let lastMeowTime = 0;

export function initClick(render) {
  const clickBtn = document.getElementById("clickBtn");

  if (clickBtn) {
    clickBtn.addEventListener("click", (event) => {
      window.setGameCursor?.("pointer");

      const now = Date.now();

      if (now - lastMeowTime >= 300) {
        lastMeowTime = now;
        playSound(catMeow);
      }

      const { amount, isCrit } = clickCat();
      showClickEffect(event, amount, isCrit);
      notifyAchievements();
      render();
    });
  }

  const buyClickBtn = document.getElementById("buyClickBtn");

  if (buyClickBtn) {
    buyClickBtn.addEventListener("click", () => {
      if (buyClick()) {
        save();
        render();
      }
    });
  }
}
