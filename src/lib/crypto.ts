/**
 * All cryptography is performed locally with the Web Crypto API.
 * Nothing – not even the vault keys – ever leaves the device in plaintext.
 */

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const VERIFIER_PLAINTEXT = 'passage-verifier-v1'

export function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i])
  return btoa(binary)
}

export function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(length))
}

export function randomId(): string {
  return toBase64(randomBytes(16)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Derive an AES-GCM key from a password using PBKDF2-SHA256. */
export async function derivePasswordKey(
  password: string,
  salt: string,
  iterations: number,
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromBase64(salt), iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  )
}

/** Generate an extractable 256-bit AES-GCM key (a vault key). */
export async function generateDataKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
}

export async function encryptString(
  plaintext: string,
  key: CryptoKey,
): Promise<{ ciphertext: string; iv: string }> {
  const iv = randomBytes(12)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintext),
  )
  return { ciphertext: toBase64(new Uint8Array(encrypted)), iv: toBase64(iv) }
}

export async function decryptString(ciphertext: string, iv: string, key: CryptoKey): Promise<string> {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) },
    key,
    fromBase64(ciphertext),
  )
  return decoder.decode(decrypted)
}

export async function encryptKey(
  key: CryptoKey,
  wrappingKey: CryptoKey,
): Promise<{ ciphertext: string; iv: string }> {
  const raw = await crypto.subtle.exportKey('raw', key)
  return encryptString(toBase64(new Uint8Array(raw)), wrappingKey)
}

export async function decryptKey(
  ciphertext: string,
  iv: string,
  wrappingKey: CryptoKey,
): Promise<CryptoKey> {
  const rawB64 = await decryptString(ciphertext, iv, wrappingKey)
  return crypto.subtle.importKey('raw', fromBase64(rawB64), 'AES-GCM', true, ['encrypt', 'decrypt'])
}

/** Create a verifier that proves a derived key is correct without storing the password. */
export async function createVerifier(key: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
  return encryptString(VERIFIER_PLAINTEXT, key)
}

export async function checkVerifier(key: CryptoKey, ciphertext: string, iv: string): Promise<boolean> {
  try {
    return (await decryptString(ciphertext, iv, key)) === VERIFIER_PLAINTEXT
  } catch {
    return false
  }
}

export const KDF_ITERATIONS = 310_000
export const PIN_ITERATIONS = 120_000
