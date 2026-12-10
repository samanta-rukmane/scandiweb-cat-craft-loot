const STORAGE_KEY = "catCraftMuted";

let muted = false;

try {
  muted = localStorage.getItem(STORAGE_KEY) === "true";
} catch {
  muted = false;
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = Boolean(value);

  try {
    localStorage.setItem(STORAGE_KEY, String(muted));
  } catch (error) {
    console.warn("Could not save the sound setting:", error);
  }

  renderSoundButton();
}

export function playSound(audio) {
  if (muted) return;

  audio.currentTime = 0;
  audio.play().catch((error) => {
    console.warn("Could not play sound:", error);
  });
}

function renderSoundButton() {
  const button = document.getElementById("soundBtn");
  if (!button) return;

  button.classList.toggle("is-muted", muted);
  button.setAttribute("aria-pressed", String(muted));
  button.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
}

export function initSoundToggle() {
  const button = document.getElementById("soundBtn");

  if (!button) {
    console.error("Sound button not found!");
    return;
  }

  button.addEventListener("click", () => setMuted(!muted));
  renderSoundButton();
}