import { showView } from "./views.js";

export function initInstructions() {
  const backButton = document.getElementById("instructionsBackBtn");

  if (!backButton) {
    console.error("Instructions elements not found!");
    return;
  }

  backButton.addEventListener("click", () => showView("home"));
}