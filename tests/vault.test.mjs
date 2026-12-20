import test from "node:test";
import assert from "node:assert/strict";
import {
  addEntry,
  createEmptyVault,
  deleteEntry,
  parseVault,
  searchEntries,
  serializeVault,
  updateEntry,
} from "../src/vault.js";

test("Einträge lassen sich anlegen, bearbeiten, suchen und löschen", () => {
  const vault = createEmptyVault();
  const entry = addEntry(vault, {
    title: "Example",
    username: "alice",
    password: "secret",
    url: "https://example.com",
    notes: "Wichtig",
  });
  assert.equal(vault.entries.length, 1);
  assert.ok(entry.id);

  updateEntry(vault, entry.id, { title: "Example aktualisiert" });
  assert.equal(vault.entries[0].title, "Example aktualisiert");
  assert.equal(searchEntries(vault, "alice").length, 1);
  assert.equal(searchEntries(vault, "Wichtig").length, 1);
  assert.equal(searchEntries(vault, "secret").length, 0);

  assert.equal(deleteEntry(vault, entry.id), true);
  assert.equal(vault.entries.length, 0);
  assert.equal(deleteEntry(vault, entry.id), false);
});

test("Vault-Serialisierung bleibt erhalten", () => {
  const vault = createEmptyVault();
  addEntry(vault, { title: "Example", username: "alice" });
  assert.deepEqual(parseVault(serializeVault(vault)), vault);
});

test("Ungültige Vault-Daten werden abgelehnt", () => {
  assert.throws(() => parseVault("{}"), /Ungültiges Vault-Format/);
  assert.throws(
    () => parseVault(JSON.stringify({ version: 1, entries: [{ title: "Ohne ID" }] })),
    /gültige ID/,
  );
});
