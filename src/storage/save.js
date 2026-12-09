import { state } from "../core/state.js";
import { BACKGROUNDS } from "../config/backgrounds.js";
import { SKINS } from "../config/skins.js";
import { SKILL_TREE } from "../config/skilltree.js";
import { SECRET_HINTS } from "../config/hints.js";
import { ACHIEVEMENTS } from "../config/achievements.js";
import { PUZZLE } from "../config/puzzle.js";

const NUMBER_FIELDS = ["treats", "dust", "energy", "clickLevel"];
const DEFAULT_STATS = { totalClicks: 0, boxesOpened: 0, totalTreats: 0 };
const SAVE_VERSION = 1;
const migrations = {};

function migrate(data) {
  let v = data.version ?? 1;
  while (v < SAVE_VERSION && migrations[v]) {
    data = migrations[v](data);
    v = data.version;
  }
  return data;
}

export function save() {
  if (
    NUMBER_FIELDS.some(
      (field) => !Number.isFinite(state[field]) || state[field] < 0,
    )
  ) {
    console.error("Game was not saved because a number is invalid.");
    return;
  }

  try {
    state.lastSeen = Date.now();

    localStorage.setItem("save", JSON.stringify(state));
  } catch (error) {
    console.error("Could not save game:", error);
  }
}

export function load() {
  try {
    const saved = localStorage.getItem("save");

    if (saved) {
      const savedData = JSON.parse(saved);

      if (
        savedData &&
        typeof savedData === "object" &&
        !Array.isArray(savedData)
      ) {
           Object.assign(state, migrate(savedData));
      }
    }
  } catch (error) {
    console.error("Could not load saved game:", error);
  }

  for (const field of NUMBER_FIELDS) {
    const value = Number(state[field]);

    state[field] = Number.isFinite(value) && value >= 0 ? value : 0;
  }

  if (
    !state.generators ||
    typeof state.generators !== "object" ||
    Array.isArray(state.generators)
  ) {
    state.generators = {};
  }

  for (const id of ["toy", "bowl", "bed"]) {
    const level = Number(state.generators[id] ?? 0);

    state.generators[id] = Number.isInteger(level) && level >= 0 ? level : 0;
  }

  if (!Array.isArray(state.ownedBackgrounds)) {
    state.ownedBackgrounds = ["cozy_room"];
  }

  state.ownedBackgrounds = [
    ...new Set(
      state.ownedBackgrounds.filter(
        (id) => typeof id === "string" && Object.hasOwn(BACKGROUNDS, id),
      ),
    ),
  ];

  if (!state.ownedBackgrounds.includes("cozy_room")) {
    state.ownedBackgrounds.unshift("cozy_room");
  }

  if (
    typeof state.equippedBackground !== "string" ||
    !Object.hasOwn(BACKGROUNDS, state.equippedBackground) ||
    !state.ownedBackgrounds.includes(state.equippedBackground)
  ) {
    state.equippedBackground = "cozy_room";
  }


  state.stats = {
    ...DEFAULT_STATS,
    ...(state.stats && typeof state.stats === "object" && !Array.isArray(state.stats)
      ? state.stats
      : {}),
  };

  for (const [key, defaultValue] of Object.entries(DEFAULT_STATS)) {
    const value = Number(state.stats[key]);

    state.stats[key] =
      Number.isFinite(value) && value >= 0 ? value : defaultValue;
  }


  state.ownedSkins = [
    ...new Set(
      (Array.isArray(state.ownedSkins) ? state.ownedSkins : []).filter(
        (id) => typeof id === "string" && Object.hasOwn(SKINS, id),
      ),
    ),
  ];
  if (!state.ownedSkins.includes("default")) state.ownedSkins.unshift("default");
  if (
  typeof state.equippedSkin !== "string" ||
  !Object.hasOwn(SKINS, state.equippedSkin) ||
  !state.ownedSkins.includes(state.equippedSkin)
) {
  state.equippedSkin = "default";
}

  if (
    typeof state.pendingReward !== "string" ||
    !Object.hasOwn(SKINS, state.pendingReward) ||
    state.pendingReward === "default"
  ) {
    state.pendingReward = null;
  }

  if (!["idle", "active", "cooldown"].includes(state.ragePhase)) {
    state.ragePhase = "idle";
  }

  const validAchievementIds = new Set(ACHIEVEMENTS.map((item) => item.id));

state.achievements = [
  ...new Set(
    (Array.isArray(state.achievements) ? state.achievements : []).filter(
      (id) => typeof id === "string" && validAchievementIds.has(id),
    ),
  ),
];
  const validSecretCatIds = new Set(PUZZLE.map((item) => item.id));

state.foundSecretCats = [
  ...new Set(
    (Array.isArray(state.foundSecretCats) ? state.foundSecretCats : []).filter(
      (id) => typeof id === "string" && validSecretCatIds.has(id),
    ),
  ),
];
  if (typeof state.lastDailyClaim !== "string") state.lastDailyClaim = "";


  if (!Array.isArray(state.skillTree)) {
  state.skillTree = [];
}

state.skillTree = [
  ...new Set(
    state.skillTree.filter(
      (id) => typeof id === "string" && Object.hasOwn(SKILL_TREE, id),
    ),
  ),
];


    if (
    !state.hintLevels ||
    typeof state.hintLevels !== "object" ||
    Array.isArray(state.hintLevels)
  ) {
    state.hintLevels = {};
  }

  for (const id of Object.keys(state.hintLevels)) {
    const level = Number(state.hintLevels[id]);
    const max = SECRET_HINTS[id]?.length ?? 0;

    state.hintLevels[id] =
      Number.isInteger(level) && level > 0 ? Math.min(level, max) : 0;
  }
}
