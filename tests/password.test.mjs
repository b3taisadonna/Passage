import test from "node:test";
import assert from "node:assert/strict";
import { generatePassword } from "../src/password.js";

test("Standardgenerator erfüllt Länge und Zeichenarten", () => {
  const password = generatePassword({ length: 32 });
  assert.equal(password.length, 32);
  assert.match(password, /[a-z]/);
  assert.match(password, /[A-Z]/);
  assert.match(password, /[0-9]/);
  assert.match(password, /[^a-zA-Z0-9]/);
});

test("Nur ausgewählte Zeichenarten werden verwendet", () => {
  const password = generatePassword({
    length: 24,
    lowercase: true,
    uppercase: false,
    numbers: true,
    symbols: false,
  });
  assert.match(password, /^[a-z0-9]+$/);
  assert.match(password, /[a-z]/);
  assert.match(password, /[0-9]/);
});

test("Ungültige Generator-Optionen werden abgelehnt", () => {
  assert.throws(
    () => generatePassword({ length: 1, lowercase: true, uppercase: true, numbers: false, symbols: false }),
    /mindestens 2/,
  );
  assert.throws(
    () => generatePassword({ lowercase: false, uppercase: false, numbers: false, symbols: false }),
    /Mindestens eine Zeichenart/,
  );
  assert.throws(() => generatePassword({ length: 0 }), /positive Ganzzahl/);
});
