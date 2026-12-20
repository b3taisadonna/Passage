const encoder = new TextEncoder();
const decoder = new TextDecoder();
const DEFAULT_ITERATIONS = 600000;
const VAULT_VERSION = 1;
const ASSOCIATED_DATA = encoder.encode("passage-vault-v1");

function cryptoApi() {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto ist nicht verfügbar. Bitte über localhost oder HTTPS öffnen.");
  }
  return globalThis.crypto;
}

function randomBytes(length) {
  return cryptoApi().getRandomValues(new Uint8Array(length));
}

export function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function deriveKey(passphrase, salt, iterations) {
  const api = cryptoApi();
  const material = await api.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return api.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptVault(passphrase, plaintext, options = {}) {
  if (typeof passphrase !== "string" || passphrase.length === 0) {
    throw new Error("Eine Passphrase ist erforderlich.");
  }
  const api = cryptoApi();
  const iterations = options.iterations ?? DEFAULT_ITERATIONS;
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await deriveKey(passphrase, salt, iterations);
  const ciphertext = await api.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: ASSOCIATED_DATA },
    key,
    encoder.encode(plaintext),
  );
  return {
    version: VAULT_VERSION,
    kdf: {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations,
      salt: bytesToBase64(salt),
    },
    cipher: {
      name: "AES-GCM",
      iv: bytesToBase64(iv),
    },
    data: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptVault(passphrase, envelope) {
  try {
    if (
      !envelope ||
      envelope.version !== VAULT_VERSION ||
      envelope.kdf?.name !== "PBKDF2" ||
      envelope.kdf?.hash !== "SHA-256" ||
      !Number.isInteger(envelope.kdf?.iterations) ||
      envelope.cipher?.name !== "AES-GCM"
    ) {
      throw new Error("Ungültiges Vault-Format");
    }
    const api = cryptoApi();
    const salt = base64ToBytes(envelope.kdf.salt);
    const iv = base64ToBytes(envelope.cipher.iv);
    const key = await deriveKey(passphrase, salt, envelope.kdf.iterations);
    const plaintext = await api.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: ASSOCIATED_DATA },
      key,
      base64ToBytes(envelope.data),
    );
    return decoder.decode(plaintext);
  } catch {
    throw new Error("Vault konnte nicht entsperrt werden. Passphrase prüfen.");
  }
}

export function serializeEnvelope(envelope) {
  return JSON.stringify(envelope);
}

export function parseEnvelope(value) {
  return JSON.parse(value);
}
