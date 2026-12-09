import { state } from "../core/state.js";
import { BACKGROUNDS } from "../config/backgrounds.js";
import { SKINS } from "../config/skins.js";
import { SECRET_HINTS } from "../config/hints.js";
import { SKILL_TREE } from "../config/skilltree.js";
import { RAGE } from "../config/balance.js";

const NUMBER_FIELDS = ["treats", "dust", "energy", "clickLevel"];
const DEFAULT_STATS = { totalClicks: 0, boxesOpened: 0, totalTreats: 0 };
const RAGE_PHASES = ["idle", "active", "cooldown"];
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

function nonNegativeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
}

let saveLocked = false;

export function save() {
  if (saveLocked) return;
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

export function parseSave(text) {
  let data;

  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "not-json" };
  }

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    !Array.isArray(data.ownedSkins) ||
    !Number.isFinite(Number(data.treats))
  ) {
    return { ok: false, reason: "not-save" };
  }

  if ((data.version ?? 1) > SAVE_VERSION) {
    return { ok: false, reason: "too-new" };
  }

  return { ok: true, data };
}

export function importSave(data) {
  try {
    localStorage.setItem("save", JSON.stringify(data));
  } catch (error) {
    console.error("Could not import save:", error);
    return false;
  }

  saveLocked = true;
  return true;
}

export function resetSave() {
  saveLocked = true;

  try {
    localStorage.removeItem("save");
  } catch (error) {
    console.error("Could not reset save:", error);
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
    state[field] = nonNegativeNumber(state[field]);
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
    ...(state.stats && typeof state.stats === "object" ? state.stats : {}),
  };

  state.ownedSkins = (
    Array.isArray(state.ownedSkins) ? state.ownedSkins : []
  ).filter((id) => typeof id === "string" && Object.hasOwn(SKINS, id));
  if (!state.ownedSkins.includes("default")) state.ownedSkins.unshift("default");
  if (!state.ownedSkins.includes(state.equippedSkin)) {
    state.equippedSkin = "default";
  }

  if (!Array.isArray(state.achievements)) state.achievements = [];
  if (!Array.isArray(state.foundSecretCats)) state.foundSecretCats = [];
  if (typeof state.lastDailyClaim !== "string") state.lastDailyClaim = "";

  state.skillTree = [
    ...new Set(
      (Array.isArray(state.skillTree) ? state.skillTree : []).filter(
        (id) => typeof id === "string" && Object.hasOwn(SKILL_TREE, id),
      ),
    ),
  ];

  state.rage = Math.min(nonNegativeNumber(state.rage), RAGE.max);
  if (!RAGE_PHASES.includes(state.ragePhase)) state.ragePhase = "idle";
  state.rageCooldownUntil = nonNegativeNumber(state.rageCooldownUntil);
  state.dailyStreak = Math.floor(nonNegativeNumber(state.dailyStreak));
  state.adReadyAt = nonNegativeNumber(state.adReadyAt);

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