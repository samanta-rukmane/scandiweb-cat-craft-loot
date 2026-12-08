import { assetUrl } from "../../config/paths.js";
import { SKILL_TREE } from "../../config/skilltree.js";
import { state } from "../../core/state.js";
import { hasSkill, canBuySkill, buySkill } from "../../core/skillTree.js";
import { save } from "../../storage/save.js";

const NODE = 88;
const COL = 170;
const ROW = 98;

const SVG_NS = "http://www.w3.org/2000/svg";

const COST_ICONS = {
  dust: "/icons/dust.svg",
  treats: "/icons/treats.svg",
};

const STATE_LABELS = {
  owned: "Learned",
  available: "Available to learn",
  locked: "Locked",
};

let selectedId = null;
let lastSignature = "";
let onChangeCallback = null;

const byId = (id) => document.getElementById(id);

export function initSkillTreePage(onChange) {
  onChangeCallback = onChange;

  const map = byId("skillTreeMap");
  const openButton = byId("openSkillTreeBtn");
  const buyButton = byId("skillBuyBtn");

  if (!map || !openButton || !buyButton) {
    console.error("Skill tree page elements not found!");
    return;
  }

  selectedId = pickDefaultSelection();

  openButton.addEventListener("click", () => renderPage());
  buyButton.addEventListener("click", buySelected);

  renderPage();
}

// Called from render(): rebuilds the page only when something it shows changed.
export function refreshSkillTreePage() {
  const view = document.querySelector('[data-view="skilltree"]');

  if (!view || view.hidden) return;
  if (getSignature() === lastSignature) return;

  renderPage();
}

function getSignature() {
  return [
    selectedId,
    state.skillTree.join(","),
    Math.floor(state.dust),
  ].join("|");
}

function isUnlocked(skill) {
  return !skill.parent || hasSkill(skill.parent);
}

function getNodeState(id) {
  if (hasSkill(id)) return "owned";

  const skill = SKILL_TREE[id];
  if (skill.wip) return "locked";

  return isUnlocked(skill) ? "available" : "locked";
}

function pickDefaultSelection() {
  const ids = Object.keys(SKILL_TREE);
  return ids.find((id) => getNodeState(id) === "available") ?? ids[0];
}

function setText(id, text) {
  const element = byId(id);
  if (element) element.textContent = text;
}

function renderPage() {
  const map = byId("skillTreeMap");
  if (!map) return;

  renderMap(map);
  renderPanel();
  renderSummary();

  lastSignature = getSignature();
}

function renderMap(map) {
  const nodes = Object.entries(SKILL_TREE);
  const maxCol = Math.max(...nodes.map(([, node]) => node.pos.col));
  const maxRow = Math.max(...nodes.map(([, node]) => node.pos.row));

  map.replaceChildren();
  map.style.width = `${maxCol * COL + NODE}px`;
  map.style.height = `${(maxRow - 1) * ROW + NODE}px`;

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "skill-lines");
  svg.setAttribute("aria-hidden", "true");

  for (const [id, node] of nodes) {
    const parent = node.parent ? SKILL_TREE[node.parent] : null;
    if (!parent) continue;

    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("class", "skill-line");
    line.dataset.state = getNodeState(id);
    line.setAttribute("x1", parent.pos.col * COL + NODE / 2);
    line.setAttribute("y1", (parent.pos.row - 1) * ROW + NODE / 2);
    line.setAttribute("x2", node.pos.col * COL + NODE / 2);
    line.setAttribute("y2", (node.pos.row - 1) * ROW + NODE / 2);
    svg.appendChild(line);
  }

  map.appendChild(svg);

  for (const [id, node] of nodes) {
    map.appendChild(buildNode(id, node));
  }
}

function buildCost(cost) {
  const wrapper = document.createElement("span");
  wrapper.classList.add("skill-cost");

  for (const [key, price] of Object.entries(cost)) {
    if (COST_ICONS[key]) {
      const icon = document.createElement("img");
      icon.src = assetUrl(COST_ICONS[key]);
      icon.alt = key;
      wrapper.append(icon);
    }

    const amount = document.createElement("span");
    amount.textContent = price.toLocaleString("en-US");
    wrapper.append(amount);
  }

  return wrapper;
}

function buildNode(id, skill) {
  const nodeState = getNodeState(id);
  const selected = id === selectedId;

  const button = document.createElement("button");
  button.type = "button";
  button.classList.add("skill-node");
  button.classList.toggle("is-selected", selected);
  button.dataset.id = id;
  button.dataset.state = nodeState;
  button.setAttribute("aria-pressed", String(selected));
  button.setAttribute("aria-label", `${skill.name}, ${STATE_LABELS[nodeState]}`);
  button.style.left = `${skill.pos.col * COL}px`;
  button.style.top = `${(skill.pos.row - 1) * ROW}px`;

  if (skill.img) {
    const image = document.createElement("img");
    image.classList.add("skill-node-img");
    image.src = assetUrl(skill.img);
    image.alt = "";
    button.append(image);
  }

  const name = document.createElement("span");
  name.classList.add("skill-node-name");
  name.textContent = skill.name;
  button.append(name, buildCost(skill.cost));

  if (skill.wip) {
    const badge = document.createElement("span");
    badge.classList.add("skill-node-wip");
    badge.textContent = "WIP";
    button.append(badge);
  }

  button.addEventListener("click", () => selectSkill(id));
  return button;
}

function selectSkill(id) {
  selectedId = id;

  for (const node of document.querySelectorAll(".skill-node")) {
    const selected = node.dataset.id === id;
    node.classList.toggle("is-selected", selected);
    node.setAttribute("aria-pressed", String(selected));
  }

  renderPanel();
  lastSignature = getSignature();
}

function renderPanel() {
  const skill = SKILL_TREE[selectedId];
  if (!skill) return;

  const nodeState = getNodeState(selectedId);

  const panel = byId("skillPanel");
  if (panel) panel.dataset.state = nodeState;

  const comingSoon = Boolean(skill.wip) && nodeState !== "owned";

  setText(
    "skillPanelStatus",
    comingSoon ? "Coming soon" : STATE_LABELS[nodeState],
  );
  setText("skillPanelName", skill.name);

  const parent = skill.parent ? SKILL_TREE[skill.parent] : null;
  const needsParent =
    nodeState === "locked" && parent && !hasSkill(skill.parent);

  setText(
    "skillPanelDesc",
    needsParent ? `${skill.desc}. Needs ${parent.name} first.` : skill.desc,
  );

  const icon = byId("skillPanelIcon");
  if (icon) {
    icon.hidden = !skill.img;
    if (skill.img) icon.src = assetUrl(skill.img);
  }

  const cost = byId("skillPanelCost");
  if (cost) {
    cost.replaceChildren();
    cost.hidden = nodeState === "owned";

    for (const [key, price] of Object.entries(skill.cost)) {
      cost.append(buildCostLine(key, price));
    }
  }

  const button = byId("skillBuyBtn");
  if (!button) return;

  button.hidden = nodeState === "owned";

  if (comingSoon) {
    button.disabled = true;
    button.textContent = "Coming soon";
  } else if (nodeState === "locked") {
    button.disabled = true;
    button.textContent = "Locked";
  } else if (canBuySkill(selectedId)) {
    button.disabled = false;
    button.textContent = "Buy";
  } else {
    button.disabled = true;
    button.textContent = missingText(skill);
  }
}

function buildCostLine(key, price) {
  const line = document.createElement("div");
  line.classList.add("skill-cost-line");

  if (COST_ICONS[key]) {
    const icon = document.createElement("img");
    icon.src = assetUrl(COST_ICONS[key]);
    icon.alt = "";
    line.append(icon);
  }

  const text = document.createElement("span");
  text.textContent = `${price.toLocaleString("en-US")} ${key}`;
  line.append(text);

  return line;
}

function missingText(skill) {
  const missing = Object.entries(skill.cost).find(
    ([key, price]) => state[key] < price,
  );

  if (!missing) return "Buy";

  const [key, price] = missing;
  return `Need ${Math.ceil(price - state[key])} more ${key}`;
}

function renderSummary() {
  const ids = Object.keys(SKILL_TREE);
  const tiers = Math.max(...ids.map((id) => SKILL_TREE[id].pos.row));
  const learned = ids.filter((id) => hasSkill(id)).length;

  setText("skillCount", `${ids.length} skills · ${tiers} tiers`);
  setText("skillProgress", `${learned} / ${ids.length} skills learned`);

  const badge = byId("skillBadge");
  if (badge) badge.hidden = !ids.some((id) => canBuySkill(id));
}

function buySelected() {
  if (!selectedId || !buySkill(selectedId)) return;

  save();
  renderPage();

  if (typeof onChangeCallback === "function") onChangeCallback();
}