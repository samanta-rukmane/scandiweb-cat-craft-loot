const percent = (value) => `${Math.round(value * 100)}%`;

const FORMATTERS = {
  cpsMultiplier: (v) => `+${percent(v - 1)} treats / sec`,
  toyCpsMultiplier: (v) =>
    v >= 2 ? `Toy treats ×${v}` : `+${percent(v - 1)} Toy treats`,
  bowlCpsMultiplier: (v) =>
    v >= 2 ? `Bowl treats ×${v}` : `+${percent(v - 1)} Bowl treats`,
  bedCpsMultiplier: (v) =>
    v >= 2 ? `Bed treats ×${v}` : `+${percent(v - 1)} Bed treats`,
  clickDiscount: (v) => `−${percent(v)} Clicker upgrade cost`,
  generatorDiscount: (v) => `−${percent(v)} generator cost`,
  negativeBubbleReduction: (v) => `−${percent(v)} losses from bad bubbles`,
  positiveBubbleChanceBonus: (v) => `−${percent(v)} chance of bad bubbles`,
  goldenCatSpawnChanceBonus: (v) => `+${percent(v)} Golden Cat chance`,
  duplicateDustMultiplier: (v) => `+${percent(v - 1)} dust from duplicates`,
};

export function getBonusLines(skin) {
  const lines = [];

  for (const [key, value] of Object.entries(skin.bonuses ?? {})) {
    const format = FORMATTERS[key];

    if (!format || typeof value !== "number") {
      console.warn("No text for skin bonus:", key);
      continue;
    }

    lines.push(format(value));
  }

  return lines;
}