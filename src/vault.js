function text(value) {
  return typeof value === "string" ? value : "";
}

export function normalizeEntry(entry) {
  if (!entry || typeof entry.id !== "string" || entry.id.length === 0) {
    throw new Error("Eintrag ohne gültige ID.");
  }
  const now = new Date().toISOString();
  return {
    id: entry.id,
    title: text(entry.title),
    username: text(entry.username),
    password: text(entry.password),
    url: text(entry.url),
    notes: text(entry.notes),
    createdAt: text(entry.createdAt) || now,
    updatedAt: text(entry.updatedAt) || now,
  };
}

export function createEmptyVault() {
  return { version: 1, entries: [] };
}

export function parseVault(serialized) {
  const value = typeof serialized === "string" ? JSON.parse(serialized) : serialized;
  if (!value || value.version !== 1 || !Array.isArray(value.entries)) {
    throw new Error("Ungültiges Vault-Format.");
  }
  return { version: 1, entries: value.entries.map(normalizeEntry) };
}

export function serializeVault(vault) {
  return JSON.stringify(parseVault(vault));
}

export function createEntry(input) {
  const now = new Date().toISOString();
  return normalizeEntry({
    ...input,
    id: globalThis.crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
}

export function addEntry(vault, input) {
  const entry = createEntry(input);
  vault.entries.push(entry);
  return entry;
}

export function updateEntry(vault, id, input) {
  const index = vault.entries.findIndex((entry) => entry.id === id);
  if (index === -1) {
    throw new Error("Eintrag nicht gefunden.");
  }
  const current = vault.entries[index];
  const updated = normalizeEntry({
    ...current,
    ...input,
    id: current.id,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  });
  vault.entries[index] = updated;
  return updated;
}

export function deleteEntry(vault, id) {
  const index = vault.entries.findIndex((entry) => entry.id === id);
  if (index === -1) {
    return false;
  }
  vault.entries.splice(index, 1);
  return true;
}

export function searchEntries(vault, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...vault.entries];
  }
  return vault.entries.filter((entry) =>
    [entry.title, entry.username, entry.url, entry.notes].some((value) =>
      value.toLowerCase().includes(normalized),
    ),
  );
}
