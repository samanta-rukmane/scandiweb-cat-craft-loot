import { renderEnergyBar } from "../loot/energy.js";
import { state } from "../core/state.js";
import { getClickCost, getClickPower, getCps } from "../core/economy.js";
import { renderGenerators } from "../ui/generators.js";
import { renderRageBar } from "./rageBar.js";
import { renderMainStatus } from "./mainStatus.js";
import { refreshSkinsPage } from "./skins/skinsPage.js";
import { renderBoxPage } from "./lootbox/boxPage.js";
import { refreshShop } from "./shop.js";
import { refreshAchievementsPage } from "./achievements/achievementsPage.js";
import { refreshDailyPage } from "./daily/dailyPage.js";
import { refreshSkillTreePage } from "./skillTree/skillTreePage.js";

export function render() {
  document.getElementById("hudTreats").textContent = Math.floor(
    state.treats,
  ).toLocaleString("en-US");

  document.getElementById("hudDust").textContent =
    state.dust.toLocaleString("en-US");

  renderEnergyBar();

  document.getElementById("lifetimeClicks").textContent = (
    state.stats?.totalClicks ?? 0
  ).toLocaleString("en-US");

  document.querySelector(".clicker-cost").textContent = getClickCost();

  document.querySelector(".click-level").textContent = state.clickLevel;

  document.querySelectorAll(".click-power").forEach((el) => {
    el.textContent = Number(getClickPower().toFixed(2));
  });

  document.getElementById("buyClickBtn").disabled =
    state.treats < getClickCost();

    renderBoxPage();

  let secondsLeft = Math.ceil((state.adReadyAt - Date.now()) / 1000);

  document.getElementById("watchAddBtn").disabled = secondsLeft > 0;

  const totalCpsElement = document.getElementById("totalCps");

  if (totalCpsElement) {
    totalCpsElement.textContent = getCps().toLocaleString(undefined, {
      maximumFractionDigits: 2,
    });
  }
  renderMainStatus();
  renderRageBar();
  renderGenerators();
  refreshSkinsPage();
  refreshSkinsPage();
  refreshShop();
  refreshAchievementsPage();
  refreshDailyPage();
  refreshSkillTreePage();
}