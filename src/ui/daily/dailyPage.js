import {
  DAILY_REWARDS,
  REWARD_ICONS,
  REWARD_LABELS,
  REWARD_TITLES,
} from "../../config/dailyrewards.js";
import { checkDailyCount, claimDaily } from "../../core/offline.js";
import { SKINS } from "../../config/skins.js";
import { assetUrl } from "../../config/paths.js";
import { save } from "../../storage/save.js";
import { showSkinReward } from "../skins/skinReward.js";
import { showLatestReward } from "../lootbox/boxPage.js";
import { showToast } from "../toast.js";

let lastSignature = "";
let onChangeCallback = null;

const byId = (id) => document.getElementById(id);

export function initDailyPage(onChange) {
  onChangeCallback = onChange;

  const days = byId("dailyDays");
  const claimButton = byId("dailyClaimBtn");
  const openButton = byId("openDailyBtn");

  if (!days || !claimButton || !openButton) {
    console.error("Daily rewards page elements not found!");
    return;
  }

  openButton.addEventListener("click", () => renderPage());
  claimButton.addEventListener("click", claim);

  renderPage();
}

// Called from render(): rebuilds the page only when something it shows changed.
export function refreshDailyPage() {
  const view = document.querySelector('[data-view="daily"]');

  if (!view || view.hidden) return;
  if (getSignature() === lastSignature) return;

  renderPage();
}

function getSignature() {
  const { claimedCount, todayIndex, canClaim } = checkDailyCount();
  return [claimedCount, todayIndex, canClaim].join("|");
}

function formatReward(key, value) {
  if (key === "box") return "Mystery box";

  return `${value.toLocaleString("en-US")} ${REWARD_LABELS[key] ?? key}`;
}

function setText(id, text) {
  const element = byId(id);
  if (element) element.textContent = text;
}

function renderPage() {
  const { claimedCount, todayIndex, canClaim } = checkDailyCount();
  const total = DAILY_REWARDS.length;

  renderHero(canClaim, todayIndex);

  const badge = byId("dailyBadge");
  if (badge) {
    badge.hidden = !canClaim;
    badge.textContent = `Day ${todayIndex + 1} is ready`;
  }

  setText("dailyProgressText", `${claimedCount} of ${total} rewards collected`);

  const fill = byId("dailyRoutineFill");
  if (fill) fill.style.width = `${(claimedCount / total) * 100}%`;

  const days = byId("dailyDays");
  if (days) {
    days.replaceChildren();

    DAILY_REWARDS.forEach((reward, index) => {
      const status =
        index < claimedCount
          ? "claimed"
          : index === todayIndex
            ? "today"
            : "future";

      days.appendChild(buildDayCard(index, reward, status));
    });
  }

  lastSignature = getSignature();
}

function renderHero(canClaim, todayIndex) {
  const icon = byId("dailyHeroIcon");
  const button = byId("dailyClaimBtn");
  const buttonIcon = byId("dailyClaimIcon");

  if (!canClaim) {
    setText("dailyHeroTag", "Claimed today");
    setText("dailyHeroTitle", "All done for today.\nSee you tomorrow.");
    setText("dailyClaimText", "Come back tomorrow");

    if (icon) icon.src = assetUrl("/icons/daily.svg");
    if (buttonIcon) buttonIcon.hidden = true;
    if (button) button.disabled = true;
    return;
  }

  const reward = DAILY_REWARDS[todayIndex];
  const [key, value] = Object.entries(reward)[0];

  setText(
    "dailyHeroTag",
    `Today's little gift · Day ${String(todayIndex + 1).padStart(2, "0")}`,
  );
  setText("dailyHeroTitle", REWARD_TITLES[key] ?? "A little something\nfor you.");
  setText(
    "dailyClaimText",
    key === "box" ? "Open Mystery box" : `Claim ${formatReward(key, value)}`,
  );

  const iconUrl = assetUrl(REWARD_ICONS[key] ?? "/icons/daily.svg");

  if (icon) icon.src = iconUrl;
  if (buttonIcon) {
    buttonIcon.src = iconUrl;
    buttonIcon.hidden = false;
  }
  if (button) button.disabled = false;
}

function buildDayCard(index, reward, status) {
  const card = document.createElement("article");
  card.classList.add("daily-day");
  card.dataset.status = status;

  const label = document.createElement("span");
  label.classList.add("daily-day-label");
  label.textContent = `Day ${String(index + 1).padStart(2, "0")}`;

  const rewards = document.createElement("div");
  rewards.classList.add("daily-day-rewards");

  for (const [key, value] of Object.entries(reward)) {
    const row = document.createElement("div");
    row.classList.add("daily-day-reward");

    const icon = document.createElement("img");
    icon.src = assetUrl(REWARD_ICONS[key] ?? "/icons/daily.svg");
    icon.alt = "";

    const text = document.createElement("span");
    text.textContent = formatReward(key, value);

    row.append(icon, text);
    rewards.append(row);
  }

  const footer = document.createElement("span");
  footer.classList.add("daily-day-footer");
  footer.textContent =
    status === "claimed"
      ? "✓ Claimed"
      : status === "today"
        ? "Today"
        : "Coming soon";

  card.append(label, rewards, footer);
  return card;
}

function claim() {
  const result = claimDaily();

  if (!result.ok) {
    if (result.reason === "box-busy") {
      showToast("Hold on", "Finish opening your current box first.");
    }
    return;
  }

  save();

  if (result.box) {
    const skin = SKINS[result.box.id];

    showLatestReward(result.box);

    if (skin && !result.box.duplicate) {
      showSkinReward({ ...skin, image: assetUrl(skin.img) });
    }
  }

  renderPage();

  if (typeof onChangeCallback === "function") onChangeCallback();
}