const CHARACTER_SETS = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{};:,.<>?",
};

const CATEGORY_KEYS = Object.keys(CHARACTER_SETS);

function randomIndex(max) {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Sichere Zufallszahlen sind nicht verfügbar.");
  }
  const range = 0x100000000;
  const limit = range - (range % max);
  const buffer = new Uint32Array(1);
  let value;
  do {
    globalThis.crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

function pick(characters) {
  return characters[randomIndex(characters.length)];
}

export function generatePassword(options = {}) {
  const length = options.length ?? 16;
  const hasCategoryOptions = CATEGORY_KEYS.some((key) => Object.hasOwn(options, key));
  const enabled = CATEGORY_KEYS.filter((key) =>
    hasCategoryOptions ? options[key] === true : true,
  );
  if (!Number.isInteger(length) || length < 1) {
    throw new Error("Die Passwortlänge muss eine positive Ganzzahl sein.");
  }
  if (enabled.length === 0) {
    throw new Error("Mindestens eine Zeichenart auswählen.");
  }
  if (length < enabled.length) {
    throw new Error(`Die Passwortlänge muss mindestens ${enabled.length} sein.`);
  }
  const sets = enabled.map((key) => CHARACTER_SETS[key]);
  const allCharacters = sets.join("");
  const characters = sets.map(pick);
  while (characters.length < length) {
    characters.push(pick(allCharacters));
  }
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const other = randomIndex(index + 1);
    [characters[index], characters[other]] = [characters[other], characters[index]];
  }
  return characters.join("");
}
