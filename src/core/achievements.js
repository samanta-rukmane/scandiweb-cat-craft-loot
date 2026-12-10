import { state } from "./state.js";
import { ACHIEVEMENTS } from "../config/achievements.js";
import { SKINS } from "../config/skins.js";
import { showToast } from "../ui/toast.js";
import { assetUrl } from "../config/paths.js";
import { playSound } from "../ui/sound.js";

const STATS = {
  totalClicks: () => state.stats.totalClicks,
  boxesOpened: () => state.stats.boxesOpened,
  totalTreats: () => state.stats.totalTreats,
  skinsOwned: () => state.ownedSkins.length,
  legendaryOwned: () =>
    state.ownedSkins.filter((id) => SKINS[id]?.rarity === "legendary").length,
  dailyStreak: () => state.dailyStreak,
  backgroundsBought: () => Math.max(0, state.ownedBackgrounds.length - 1),
  generatorLevels: () =>
    Object.values(state.generators).reduce((sum, level) => sum + level, 0),
  skillsLearned: () => state.skillTree.length,
  secretOwned: () =>
    state.ownedSkins.filter((id) => SKINS[id]?.rarity === "secret").length,
};

export function getStat(name) {
  return STATS[name]?.() ?? 0;
}

// state.achievements holds the ids whose reward was already claimed.
export function getAchievementState(achievement) {
  const current = Math.min(getStat(achievement.stat), achievement.target);
  const claimed = state.achievements.includes(achievement.id);
  const completed = claimed || current >= achievement.target;

  return {
    current,
    target: achievement.target,
    claimed,
    completed,
    ready: completed && !claimed,
  };
}

export function claimAchievement(id) {
  const achievement = ACHIEVEMENTS.find((item) => item.id === id);

  if (!achievement || !getAchievementState(achievement).ready) {
    return { ok: false };
  }

  const reward = achievement.reward ?? {};

  for (const [key, amount] of Object.entries(reward)) {
    if (Number.isFinite(state[key])) state[key] += amount;
  }

  state.stats.totalTreats += reward.treats ?? 0;
  state.achievements.push(achievement.id);

  return { ok: true, reward };
}

const achievementSound = new Audio(assetUrl("/sounds/achievement.mp3"));
achievementSound.volume = 1;

// ids that were already announced (or already waiting when the game loaded)
let announced = null;

export function notifyAchievements() {
  const ready = ACHIEVEMENTS.filter(
    (achievement) => getAchievementState(achievement).ready,
  );

  if (announced === null) {
    announced = new Set(ready.map((achievement) => achievement.id));
    return;
  }

  for (const achievement of ready) {
    if (announced.has(achievement.id)) continue;

    announced.add(achievement.id);
    showToast("Achievement unlocked!", achievement.name);

    playSound(achievementSound);
  }
}