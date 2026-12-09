import { state } from "../core/state.js";
import { parseSave, importSave, resetSave } from "../storage/save.js";

const MAX_FILE_SIZE = 1_000_000;

const MESSAGES = {
  "not-json": "This file is not valid JSON.",
  "not-save": "This file does not look like a Cat Craft & Loot save.",
  "too-new": "This save comes from a newer version of the game.",
  "too-big": "This file is too big to be a save.",
};

const byId = (id) => document.getElementById(id);

function setMessage(text) {
  const element = byId("saveMessage");
  if (element) element.textContent = text;
}

function confirmAction({ title, text, yesLabel }) {
  const dialog = byId("saveConfirmDialog");
  const yes = byId("saveConfirmYes");
  const no = byId("saveConfirmNo");

  byId("saveConfirmTitle").textContent = title;
  byId("saveConfirmText").textContent = text;
  yes.textContent = yesLabel;

  return new Promise((resolve) => {
    const onYes = () => dialog.close("yes");
    const onNo = () => dialog.close("no");

    dialog.addEventListener(
      "close",
      () => {
        yes.removeEventListener("click", onYes);
        no.removeEventListener("click", onNo);
        resolve(dialog.returnValue === "yes");
      },
      { once: true },
    );

    yes.addEventListener("click", onYes);
    no.addEventListener("click", onNo);

    dialog.returnValue = "";
    dialog.showModal();
  });
}

function exportSave() {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `cat-craft-loot-save-${new Date().toISOString().slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setMessage("Save file downloaded.");
}

async function handleImport(input) {
  const file = input.files?.[0];
  input.value = "";

  if (!file) return;

  if (file.size > MAX_FILE_SIZE) {
    setMessage(MESSAGES["too-big"]);
    return;
  }

  const parsed = parseSave(await file.text());

  if (!parsed.ok) {
    setMessage(MESSAGES[parsed.reason]);
    return;
  }

  const confirmed = await confirmAction({
    title: "Import this save?",
    text: "Your current progress will be replaced by the file. This cannot be undone.",
    yesLabel: "Import",
  });

  if (!confirmed) return;

  if (!importSave(parsed.data)) {
    setMessage("Could not write the save to this browser.");
    return;
  }

  location.reload();
}

async function handleReset() {
  const confirmed = await confirmAction({
    title: "Reset all progress?",
    text: "Treats, dust, skins, backgrounds, skills and achievements will be deleted. Export a copy first if you may want it back.",
    yesLabel: "Delete everything",
  });

  if (!confirmed) return;

  resetSave();
  location.reload();
}

export function initSaveTools() {
  const exportButton = byId("exportSaveBtn");
  const importButton = byId("importSaveBtn");
  const resetButton = byId("resetSaveBtn");
  const input = byId("importSaveInput");

  if (
    !exportButton ||
    !importButton ||
    !resetButton ||
    !input ||
    !byId("saveConfirmDialog")
  ) {
    console.error("Save tools elements not found!");
    return;
  }

  exportButton.addEventListener("click", exportSave);
  importButton.addEventListener("click", () => input.click());
  input.addEventListener("change", () => handleImport(input));
  resetButton.addEventListener("click", handleReset);
}