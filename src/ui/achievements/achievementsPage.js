import { ACHIEVEMENTS } from "../../config/achievements.js";
import { state } from "../../core/state.js";
import { assetUrl } from "../../config/paths.js";
import {
  claimAchievement,
  getAchievementState,
} from "../../core/achievements.js";
import { save } from "../../storage/save.js";

const FILTERS = ["all", "ready", "progress", "completed"];

const REWARD_ICONS = {
  treats: "/icons/treats.svg",
  dust: "/icons/dust.svg",
};

const STATUS_LABELS = {
  claimed: "Completed",
  ready: "Reward ready",
  progress: "In progress",
};

let selectedFilter = "all";
let lastSignature = "";
let onChangeCallback = null;

const byId = (id) => document.getElementById(id);

export function initAchievementsPage(onChange) {
  onChangeCallback = onChange;

  const grid = byId("achGrid");
  const tabs = document.querySelectorAll(".ach-tab");
  const openButton = byId("openAchievementsBtn");

  if (!grid || tabs.length === 0 || !openButton) {
    console.error("Achievements page elements not found!");
    return;
  }

  openButton.addEventListener("click", () => renderPage());

  for (const tab of tabs) {
    tab.addEventListener("click", () => selectFilter(tab.dataset.filter));
  }

  renderPage();
}

// Called from render(): rebuilds the page only when something it shows changed.
export function refreshAchievementsPage() {
  const view = document.querySelector('[data-view="achievements"]');

  if (!view || view.hidden) return;
  if (getSignature() === lastSignature) return;

  renderPage();
}

function getSignature() {
  return [
    selectedFilter,
    state.achievements.join(","),
    ...ACHIEVEMENTS.map((item) => getAchievementState(item).current),
  ].join("|");
}

function selectFilter(filter) {
  if (!FILTERS.includes(filter)) return;

  selectedFilter = filter;

  for (const tab of document.querySelectorAll(".ach-tab")) {
    const active = tab.dataset.filter === filter;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  }

  renderPage();
}

function matches(filter, progress) {
  switch (filter) {
    case "ready":
      return progress.ready;
    case "progress":
      return !progress.completed;
    case "completed":
      return progress.completed;
    default:
      return true;
  }
}

function renderPage() {
  const grid = byId("achGrid");
  if (!grid) return;

  const items = ACHIEVEMENTS.map((achievement) => ({
    achievement,
    progress: getAchievementState(achievement),
  }));

  updateSummary(items);

  grid.replaceChildren();

  for (const { achievement, progress } of items) {
    if (matches(selectedFilter, progress)) {
      grid.appendChild(buildCard(achievement, progress));
    }
  }

  if (grid.children.length === 0) {
    const empty = document.createElement("p");
    empty.classList.add("ach-empty");
    empty.textContent = "Nothing here yet.";
    grid.appendChild(empty);
  }

  lastSignature = getSignature();
}

function updateSummary(items) {
  for (const element of document.querySelectorAll("[data-ach-count]")) {
    const filter = element.dataset.achCount;
    element.textContent = String(
      items.filter((item) => matches(filter, item.progress)).length,
    );
  }

  const total = items.length;
  const completed = items.filter((item) => item.progress.completed).length;
  const ready = items.filter((item) => item.progress.ready).length;

  const bannerText = byId("achBannerText");
  if (bannerText) {
    bannerText.textContent = `${completed} ${
      completed === 1 ? "milestone" : "milestones"
    } completed, and plenty more to purr-sue.`;
  }

  const bannerCount = byId("achBannerCount");
  if (bannerCount) bannerCount.textContent = `${completed} / ${total}`;

  const bannerFill = byId("achBannerFill");
  if (bannerFill) {
    bannerFill.style.width = `${total ? (completed / total) * 100 : 0}%`;
  }

  const badge = byId("achClaimBadge");
  if (badge) {
    badge.hidden = ready === 0;
    badge.textContent = `${ready} ${ready === 1 ? "reward" : "rewards"} to claim`;
  }
}

function buildCard(achievement, progress) {
  const status = progress.claimed
    ? "claimed"
    : progress.ready
      ? "ready"
      : "progress";

  const card = document.createElement("article");
  card.classList.add("ach-card");
  card.dataset.status = status;

  const head = document.createElement("div");
  head.classList.add("ach-head");

  const icon = document.createElement("div");
  icon.classList.add("ach-icon");

  if (achievement.img) {
    const image = document.createElement("img");
    image.src = assetUrl(achievement.img);
    image.alt = "";
    icon.append(image);
  }

  const title = document.createElement("div");
  title.classList.add("ach-title");

  const name = document.createElement("h3");
  name.classList.add("ach-name");
  name.textContent = achievement.name;

  const statusLabel = document.createElement("span");
  statusLabel.classList.add("ach-status");
  statusLabel.textContent = STATUS_LABELS[status];

  title.append(name, statusLabel);
  head.append(icon, title);

  const description = document.createElement("p");
  description.classList.add("ach-desc");
  description.textContent = achievement.desc;

  const bar = document.createElement("div");
  bar.classList.add("ach-bar");

  const fill = document.createElement("div");
  fill.classList.add("ach-fill");
  fill.style.width = `${(progress.current / progress.target) * 100}%`;
  bar.append(fill);

  const count = document.createElement("span");
  count.classList.add("ach-count");
  count.textContent =
    `${progress.current.toLocaleString("en-US")} / ` +
    `${progress.target.toLocaleString("en-US")} ${achievement.unit ?? ""}`.trim();

  const footer = document.createElement("div");
  footer.classList.add("ach-footer");

  footer.append(buildReward(achievement.reward));
  footer.append(buildButton(achievement, status));

  card.append(head, description, bar, count, footer);
  return card;
}

function buildReward(reward) {
  const wrapper = document.createElement("div");
  wrapper.classList.add("ach-reward");

  if (!reward) return wrapper;

  const label = document.createElement("span");
  label.classList.add("ach-reward-label");
  label.textContent = "Reward";
  wrapper.append(label);

  for (const [key, amount] of Object.entries(reward)) {
    const price = document.createElement("div");
    price.classList.add("price");

    if (REWARD_ICONS[key]) {
      const icon = document.createElement("img");
      icon.src = assetUrl(REWARD_ICONS[key]);
      icon.alt = key;
      price.append(icon);
    }

    const value = document.createElement("span");
    value.textContent = `+${amount.toLocaleString("en-US")}`;
    price.append(value);

    wrapper.append(price);
  }

  return wrapper;
}

function buildButton(achievement, status) {
  const button = document.createElement("button");
  button.type = "button";

  if (status === "claimed") {
    button.className = "btn-equipped";
    button.textContent = "✓ Claimed";
    button.setAttribute("aria-pressed", "true");
    return button;
  }

  if (status === "ready") {
    button.className = "btn-primary";
    button.textContent = "Claim reward";
    button.addEventListener("click", () => claim(achievement.id));
    return button;
  }

  button.className = "btn-secondary";
  button.textContent = "Keep going";
  button.disabled = true;
  return button;
}

function claim(id) {
  const result = claimAchievement(id);
  if (!result.ok) return;

  save();
  renderPage();

  if (typeof onChangeCallback === "function") onChangeCallback();
}