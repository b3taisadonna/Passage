import {
  decryptVault,
  encryptVault,
  parseEnvelope,
  serializeEnvelope,
} from "./crypto.js";
import {
  addEntry,
  createEmptyVault,
  deleteEntry,
  parseVault,
  searchEntries,
  serializeVault,
  updateEntry,
} from "./vault.js";
import { generatePassword } from "./password.js";

const STORAGE_KEY = "passage.vault.v1";
const byId = (id) => document.getElementById(id);

const authScreen = byId("auth-screen");
const authTitle = byId("auth-title");
const authDescription = byId("auth-description");
const authError = byId("auth-error");
const setupForm = byId("setup-form");
const setupPassphrase = byId("setup-passphrase");
const setupConfirm = byId("setup-confirm");
const unlockForm = byId("unlock-form");
const unlockPassphrase = byId("unlock-passphrase");
const vaultScreen = byId("vault-screen");
const entriesList = byId("entries-list");
const emptyState = byId("empty-state");
const entryCount = byId("entry-count");
const searchInput = byId("search");
const entryDialog = byId("entry-dialog");
const entryForm = byId("entry-form");
const entryDialogTitle = byId("entry-dialog-title");
const entryTitleInput = byId("entry-title-input");
const entryUsername = byId("entry-username");
const entryUrl = byId("entry-url");
const entryPassword = byId("entry-password");
const entryNotes = byId("entry-notes");
const generatorDialog = byId("generator-dialog");
const generatorLength = byId("generator-length");
const generatorLengthValue = byId("generator-length-value");
const generatorOutput = byId("generator-output");
const generatorError = byId("generator-error");
const generatorUse = byId("generator-use");
const toast = byId("toast");

let envelope = null;
let storageError = "";
let vault = null;
let activePassphrase = null;
let editingId = null;
let activeFilter = "all";
let generatorTarget = null;
let toastTimer;

try {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    envelope = parseEnvelope(stored);
  }
} catch {
  storageError = "Der gespeicherte Vault ist beschädigt.";
}

function showAuthError(message = "") {
  authError.textContent = message;
  authError.hidden = !message;
}

function renderAuth() {
  const hasEnvelope = Boolean(envelope);
  setupForm.hidden = hasEnvelope;
  unlockForm.hidden = !hasEnvelope;
  authTitle.textContent = hasEnvelope ? "Vault entsperren" : "Vault erstellen";
  authDescription.textContent = hasEnvelope
    ? "Gib deine Master-Passphrase ein, um auf deine Einträge zuzugreifen."
    : "Schütze deinen lokalen Passwort-Tresor mit einer Master-Passphrase.";
  showAuthError(storageError);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

async function copyText(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    showToast(message);
  } catch {
    showToast("Kopieren ist nicht möglich.");
  }
}

async function persistVault() {
  envelope = await encryptVault(activePassphrase, serializeVault(vault));
  localStorage.setItem(STORAGE_KEY, serializeEnvelope(envelope));
  storageError = "";
}

function showVault() {
  authScreen.hidden = true;
  vaultScreen.hidden = false;
  renderEntries();
}

function lockVault() {
  vault = null;
  activePassphrase = null;
  editingId = null;
  vaultScreen.hidden = true;
  authScreen.hidden = false;
  unlockForm.reset();
  renderAuth();
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (content !== undefined) {
    node.textContent = content;
  }
  return node;
}

function actionButton(label, action, id, className = "") {
  const button = element("button", className, label);
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function createEntryCard(entry) {
  const card = element("article", "entry-card");
  const header = element("div", "entry-header");
  const icon = element("div", "entry-icon", (entry.title || "?").charAt(0).toUpperCase());
  const titleBlock = element("div");
  titleBlock.append(element("h3", "", entry.title || "Ohne Titel"));
  if (entry.username) {
    titleBlock.append(element("p", "muted", entry.username));
  }
  const actions = element("div", "entry-actions");
  actions.append(
    actionButton("Bearbeiten", "edit", entry.id),
    actionButton("Löschen", "delete", entry.id, "danger"),
  );
  header.append(icon, titleBlock, actions);
  card.append(header);

  if (entry.url) {
    const urlRow = element("p", "entry-url");
    const target = safeUrl(entry.url);
    if (target) {
      const link = element("a", "", entry.url);
      link.href = target;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      urlRow.append(link);
    } else {
      urlRow.textContent = entry.url;
    }
    card.append(urlRow);
  }

  const passwordRow = element("div", "password-row");
  passwordRow.append(
    element("code", "password-value", "••••••••"),
    actionButton("Anzeigen", "toggle-password", entry.id),
    actionButton("Kopieren", "copy-password", entry.id),
  );
  card.append(passwordRow);

  if (entry.notes) {
    card.append(element("p", "entry-notes", entry.notes));
  }
  return card;
}

function renderEntries() {
  if (!vault) {
    return;
  }
  const entries = searchEntries(vault, searchInput.value);
  if (activeFilter === "recent") {
    entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  entriesList.replaceChildren(...entries.map(createEntryCard));
  emptyState.hidden = entries.length > 0;
  entryCount.textContent = `${entries.length} ${entries.length === 1 ? "Eintrag" : "Einträge"}`;
}

function setFilter(filter) {
  activeFilter = filter;
  byId("filter-all").classList.toggle("active", filter === "all");
  byId("filter-recent").classList.toggle("active", filter === "recent");
  byId("vault-heading").textContent = filter === "recent" ? "Zuletzt bearbeitet" : "Alle Einträge";
  renderEntries();
}

function openEntryDialog(entry = null) {
  editingId = entry?.id ?? null;
  entryForm.reset();
  entryDialogTitle.textContent = entry ? "Eintrag bearbeiten" : "Neuer Eintrag";
  entryTitleInput.value = entry?.title ?? "";
  entryUsername.value = entry?.username ?? "";
  entryUrl.value = entry?.url ?? "";
  entryPassword.value = entry?.password ?? "";
  entryNotes.value = entry?.notes ?? "";
  entryDialog.showModal();
  entryTitleInput.focus();
}

function generatorOptions() {
  return {
    length: Number(generatorLength.value),
    lowercase: byId("gen-lowercase").checked,
    uppercase: byId("gen-uppercase").checked,
    numbers: byId("gen-numbers").checked,
    symbols: byId("gen-symbols").checked,
  };
}

function generateFromDialog() {
  generatorError.hidden = true;
  try {
    generatorOutput.value = generatePassword(generatorOptions());
  } catch (error) {
    generatorOutput.value = "";
    generatorError.textContent = error.message;
    generatorError.hidden = false;
  }
}

function openGenerator(target = null) {
  generatorTarget = target;
  generatorUse.hidden = !target;
  generatorOutput.value = "";
  generateFromDialog();
  generatorDialog.showModal();
}

setupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showAuthError();
  const passphrase = setupPassphrase.value;
  if (passphrase.length < 12) {
    showAuthError("Die Master-Passphrase muss mindestens 12 Zeichen haben.");
    return;
  }
  if (passphrase !== setupConfirm.value) {
    showAuthError("Die Passphrasen stimmen nicht überein.");
    return;
  }
  try {
    vault = createEmptyVault();
    activePassphrase = passphrase;
    await persistVault();
    setupForm.reset();
    showVault();
  } catch (error) {
    vault = null;
    activePassphrase = null;
    showAuthError(error.message);
  }
});

unlockForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showAuthError();
  try {
    const serialized = await decryptVault(unlockPassphrase.value, envelope);
    vault = parseVault(serialized);
    activePassphrase = unlockPassphrase.value;
    unlockForm.reset();
    showVault();
  } catch (error) {
    showAuthError(error.message);
  }
});

byId("vault-lock").addEventListener("click", lockVault);
byId("entry-add").addEventListener("click", () => openEntryDialog());
byId("generator-open").addEventListener("click", () => openGenerator());
byId("entry-generate").addEventListener("click", () => openGenerator(entryPassword));
searchInput.addEventListener("input", renderEntries);
byId("filter-all").addEventListener("click", () => setFilter("all"));
byId("filter-recent").addEventListener("click", () => setFilter("recent"));

entryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!vault) {
    return;
  }
  const input = {
    title: entryTitleInput.value.trim(),
    username: entryUsername.value.trim(),
    url: entryUrl.value.trim(),
    password: entryPassword.value,
    notes: entryNotes.value.trim(),
  };
  try {
    if (editingId) {
      updateEntry(vault, editingId, input);
    } else {
      addEntry(vault, input);
    }
    await persistVault();
    entryDialog.close();
    renderEntries();
    showToast("Eintrag gespeichert.");
  } catch (error) {
    showToast(error.message);
  }
});

entriesList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || !vault) {
    return;
  }
  const entry = vault.entries.find((item) => item.id === button.dataset.id);
  if (!entry) {
    return;
  }
  const action = button.dataset.action;
  if (action === "edit") {
    openEntryDialog(entry);
  } else if (action === "delete") {
    if (confirm(`Eintrag „${entry.title || "Ohne Titel"}“ löschen?`)) {
      deleteEntry(vault, entry.id);
      await persistVault();
      renderEntries();
      showToast("Eintrag gelöscht.");
    }
  } else if (action === "copy-password") {
    await copyText(entry.password, "Passwort kopiert.");
  } else if (action === "toggle-password") {
    const value = button.closest(".entry-card").querySelector(".password-value");
    const visible = button.dataset.visible === "true";
    value.textContent = visible ? "••••••••" : entry.password;
    button.dataset.visible = String(!visible);
    button.textContent = visible ? "Anzeigen" : "Verbergen";
  }
});

generatorLength.addEventListener("input", () => {
  generatorLengthValue.value = generatorLength.value;
});
byId("generator-generate").addEventListener("click", generateFromDialog);
byId("generator-copy").addEventListener("click", () => {
  if (generatorOutput.value) {
    copyText(generatorOutput.value, "Passwort kopiert.");
  }
});
generatorUse.addEventListener("click", () => {
  if (generatorTarget && generatorOutput.value) {
    generatorTarget.value = generatorOutput.value;
    generatorTarget.dispatchEvent(new Event("input", { bubbles: true }));
    generatorDialog.close();
  }
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => byId(button.dataset.close).close());
});

renderAuth();
