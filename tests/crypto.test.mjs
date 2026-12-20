import test from "node:test";
import assert from "node:assert/strict";
import {
  decryptVault,
  encryptVault,
  parseEnvelope,
  serializeEnvelope,
} from "../src/crypto.js";

const options = { iterations: 1000 };

test("Vault-Roundtrip und kein Klartext im Envelope", async () => {
  const envelope = await encryptVault("correct horse battery", "TOP-SECRET-PLAINTEXT", options);
  assert.equal(await decryptVault("correct horse battery", envelope), "TOP-SECRET-PLAINTEXT");
  assert.equal(JSON.stringify(envelope).includes("TOP-SECRET-PLAINTEXT"), false);
});

test("Falsche Passphrase wird abgelehnt", async () => {
  const envelope = await encryptVault("correct horse battery", "secret", options);
  await assert.rejects(
    () => decryptVault("wrong passphrase", envelope),
    /Vault konnte nicht entsperrt werden/,
  );
});

test("Manipulierte Ciphertext-Daten werden abgelehnt", async () => {
  const envelope = await encryptVault("correct horse battery", "secret", options);
  envelope.data = `${envelope.data[0] === "A" ? "B" : "A"}${envelope.data.slice(1)}`;
  await assert.rejects(
    () => decryptVault("correct horse battery", envelope),
    /Vault konnte nicht entsperrt werden/,
  );
});

test("Jede Speicherung verwendet neuen Salt und neuen IV", async () => {
  const first = await encryptVault("correct horse battery", "secret", options);
  const second = await encryptVault("correct horse battery", "secret", options);
  assert.notEqual(first.kdf.salt, second.kdf.salt);
  assert.notEqual(first.cipher.iv, second.cipher.iv);
});

test("Envelope-Serialisierung bleibt erhalten", async () => {
  const envelope = await encryptVault("correct horse battery", "secret", options);
  assert.deepEqual(parseEnvelope(serializeEnvelope(envelope)), envelope);
});
