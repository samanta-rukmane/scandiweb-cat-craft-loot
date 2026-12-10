import { assetUrl } from "../../config/paths.js";

function formatAmount(amount) {
  const text = Math.abs(amount).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

  return `${amount >= 0 ? "+" : "-"}${text}`;
}

export function showClickEffect(event, amount, isCrit) {
  const container = document.querySelector(".cat-container");

  if (!container) {
    return;
  }

  const rect = container.getBoundingClientRect();
  const effect = document.createElement("span");

  effect.classList.add("floating-treat");
  effect.classList.toggle("crit", Boolean(isCrit));

  if (typeof amount === "number") {
    const icon = document.createElement("img");
    icon.src = assetUrl("/icons/treats.svg");
    icon.alt = "";

    const value = document.createElement("span");
    value.textContent = isCrit
      ? `CRIT! ${formatAmount(amount)}`
      : formatAmount(amount);

    effect.append(icon, value);
  } else {
    effect.classList.add("is-text");
    effect.textContent = isCrit ? `CRIT! ${amount}` : amount;
  }

  effect.style.left = `${event.clientX - rect.left}px`;
  effect.style.top = `${event.clientY - rect.top}px`;

  container.appendChild(effect);

  effect.addEventListener("animationend", () => effect.remove(), {
    once: true,
  });
}