import type {
  AuthConfig,
  Item,
  ItemData,
  StoredItem,
  Vault,
  VaultRecord,
} from '../types'
import { DEFAULT_SETTINGS, VAULT_COLORS } from '../types'
import {
  KDF_ITERATIONS,
  PIN_ITERATIONS,
  checkVerifier,
  createVerifier,
  decryptKey,
  decryptString,
  derivePasswordKey,
  encryptKey,
  encryptString,
  generateDataKey,
  randomBytes,
  randomId,
  toBase64,
} from './crypto'
import { storage } from './storage'

interface EncryptedItemPayload {
  favorite: boolean
  data: ItemData
}

export interface Session {
  wrappingKey: CryptoKey
  vaultKeys: Record<string, CryptoKey>
  auth: AuthConfig
  vaults: Vault[]
  items: Item[]
}

export function hasPin(auth: AuthConfig | null): boolean {
  return Boolean(auth?.pinSalt && auth.encryptedWrappingKeyByPin && auth.pinVerifier)
}

function toVault(record: VaultRecord): Vault {
  return {
    id: record.id,
    name: record.name,
    color: record.color,
    icon: record.icon,
    createdAt: record.createdAt,
  }
}

async function applyPin(auth: AuthConfig, wrappingKey: CryptoKey, pin: string): Promise<void> {
  const pinSalt = toBase64(randomBytes(16))
  const pinKey = await derivePasswordKey(pin, pinSalt, PIN_ITERATIONS)
  const wrapped = await encryptKey(wrappingKey, pinKey)
  const verifier = await createVerifier(pinKey)
  auth.pinSalt = pinSalt
  auth.pinIterations = PIN_ITERATIONS
  auth.pinVerifier = verifier.ciphertext
  auth.pinVerifierIv = verifier.iv
  auth.encryptedWrappingKeyByPin = wrapped.ciphertext
  auth.pinWrappingIv = wrapped.iv
}

function clearPin(auth: AuthConfig): void {
  delete auth.pinSalt
  delete auth.pinIterations
  delete auth.pinVerifier
  delete auth.pinVerifierIv
  delete auth.encryptedWrappingKeyByPin
  delete auth.pinWrappingIv
}

export async function setup(
  masterPassword: string,
  options: { pin?: string; vaultName?: string } = {},
): Promise<Session> {
  const salt = toBase64(randomBytes(16))
  const wrappingKey = await derivePasswordKey(masterPassword, salt, KDF_ITERATIONS)
  const verifier = await createVerifier(wrappingKey)

  const auth: AuthConfig = {
    version: 1,
    salt,
    kdfIterations: KDF_ITERATIONS,
    verifier: verifier.ciphertext,
    verifierIv: verifier.iv,
    autoLockMinutes: DEFAULT_SETTINGS.autoLockMinutes,
    createdAt: Date.now(),
  }
  if (options.pin) await applyPin(auth, wrappingKey, options.pin)

  const vaultId = randomId()
  const vaultKey = await generateDataKey()
  const wrappedKey = await encryptKey(vaultKey, wrappingKey)
  const vaultRecord: VaultRecord = {
    id: vaultId,
    name: options.vaultName?.trim() || 'Mein Tresor',
    color: VAULT_COLORS[0],
    icon: 'vault',
    encryptedKey: wrappedKey.ciphertext,
    keyIv: wrappedKey.iv,
    createdAt: Date.now(),
  }

  await storage.setAuth(auth)
  await storage.setVaults([vaultRecord])
  await storage.setItems([])
  await storage.setSettings(DEFAULT_SETTINGS)

  return {
    wrappingKey,
    vaultKeys: { [vaultId]: vaultKey },
    auth,
    vaults: [toVault(vaultRecord)],
    items: [],
  }
}

async function loadSession(wrappingKey: CryptoKey, auth: AuthConfig): Promise<Session> {
  const records = (await storage.getVaults()) ?? []
  const vaultKeys: Record<string, CryptoKey> = {}
  const vaults: Vault[] = []

  for (const record of records) {
    try {
      vaultKeys[record.id] = await decryptKey(record.encryptedKey, record.keyIv, wrappingKey)
      vaults.push(toVault(record))
    } catch {
      // A vault whose key cannot be decrypted is silently skipped.
    }
  }

  const storedItems = (await storage.getItems()) ?? []
  const items: Item[] = []
  for (const stored of storedItems) {
    const key = vaultKeys[stored.vaultId]
    if (!key) continue
    try {
      const payload = JSON.parse(
        await decryptString(stored.ciphertext, stored.iv, key),
      ) as EncryptedItemPayload
      items.push({
        id: stored.id,
        vaultId: stored.vaultId,
        favorite: payload.favorite,
        data: payload.data,
        createdAt: stored.createdAt,
        updatedAt: stored.updatedAt,
      })
    } catch {
      // Skip damaged or tampered items instead of crashing the whole vault.
    }
  }

  return { wrappingKey, vaultKeys, auth, vaults, items }
}

export async function unlockWithPassword(password: string): Promise<Session> {
  const auth = await storage.getAuth()
  if (!auth) throw new Error('Noch kein Tresor eingerichtet.')
  const wrappingKey = await derivePasswordKey(password, auth.salt, auth.kdfIterations)
  if (!(await checkVerifier(wrappingKey, auth.verifier, auth.verifierIv))) {
    throw new Error('Falsches Master-Passwort.')
  }
  return loadSession(wrappingKey, auth)
}

export async function unlockWithPin(pin: string): Promise<Session> {
  const auth = await storage.getAuth()
  if (!auth || !hasPin(auth)) throw new Error('PIN ist nicht eingerichtet.')
  const pinKey = await derivePasswordKey(pin, auth.pinSalt!, auth.pinIterations ?? PIN_ITERATIONS)
  if (!(await checkVerifier(pinKey, auth.pinVerifier!, auth.pinVerifierIv!))) {
    throw new Error('Falsche PIN.')
  }
  const wrappingKey = await decryptKey(
    auth.encryptedWrappingKeyByPin!,
    auth.pinWrappingIv!,
    pinKey,
  )
  return loadSession(wrappingKey, auth)
}

export async function persistItems(
  items: Item[],
  vaultKeys: Record<string, CryptoKey>,
): Promise<void> {
  const stored: StoredItem[] = []
  for (const item of items) {
    const key = vaultKeys[item.vaultId]
    if (!key) continue
    const payload: EncryptedItemPayload = { favorite: item.favorite, data: item.data }
    const encrypted = await encryptString(JSON.stringify(payload), key)
    stored.push({
      id: item.id,
      vaultId: item.vaultId,
      iv: encrypted.iv,
      ciphertext: encrypted.ciphertext,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    })
  }
  await storage.setItems(stored)
}

export async function persistVaults(
  vaults: Vault[],
  vaultKeys: Record<string, CryptoKey>,
  wrappingKey: CryptoKey,
): Promise<void> {
  const records: VaultRecord[] = []
  for (const vault of vaults) {
    const key = vaultKeys[vault.id]
    if (!key) continue
    const wrapped = await encryptKey(key, wrappingKey)
    records.push({
      id: vault.id,
      name: vault.name,
      color: vault.color,
      icon: vault.icon,
      encryptedKey: wrapped.ciphertext,
      keyIv: wrapped.iv,
      createdAt: vault.createdAt,
    })
  }
  await storage.setVaults(records)
}

export async function setPin(pin: string, session: Session): Promise<AuthConfig> {
  const auth = { ...session.auth }
  await applyPin(auth, session.wrappingKey, pin)
  await storage.setAuth(auth)
  return auth
}

export async function removePin(session: Session): Promise<AuthConfig> {
  const auth = { ...session.auth }
  clearPin(auth)
  await storage.setAuth(auth)
  return auth
}

export async function changeMasterPassword(
  currentPassword: string,
  newPassword: string,
  session: Session,
  keepPin: boolean,
  pin?: string,
): Promise<AuthConfig> {
  const currentKey = await derivePasswordKey(
    currentPassword,
    session.auth.salt,
    session.auth.kdfIterations,
  )
  if (!(await checkVerifier(currentKey, session.auth.verifier, session.auth.verifierIv))) {
    throw new Error('Das aktuelle Master-Passwort ist falsch.')
  }

  const records = (await storage.getVaults()) ?? []
  const newSalt = toBase64(randomBytes(16))
  const newWrappingKey = await derivePasswordKey(newPassword, newSalt, KDF_ITERATIONS)
  const newRecords: VaultRecord[] = []
  for (const record of records) {
    const vaultKey = await decryptKey(record.encryptedKey, record.keyIv, currentKey)
    const wrapped = await encryptKey(vaultKey, newWrappingKey)
    newRecords.push({ ...record, encryptedKey: wrapped.ciphertext, keyIv: wrapped.iv })
  }

  const verifier = await createVerifier(newWrappingKey)
  const auth: AuthConfig = {
    ...session.auth,
    salt: newSalt,
    kdfIterations: KDF_ITERATIONS,
    verifier: verifier.ciphertext,
    verifierIv: verifier.iv,
  }
  clearPin(auth)
  if (keepPin && pin) await applyPin(auth, newWrappingKey, pin)

  await storage.setAuth(auth)
  await storage.setVaults(newRecords)
  session.wrappingKey = newWrappingKey
  return auth
}

export async function createVault(
  name: string,
  color: string,
  icon: string,
  session: Session,
): Promise<{ vault: Vault; key: CryptoKey; session: Session }> {
  const id = randomId()
  const key = await generateDataKey()
  const wrapped = await encryptKey(key, session.wrappingKey)
  const record: VaultRecord = {
    id,
    name: name.trim() || 'Neuer Tresor',
    color,
    icon,
    encryptedKey: wrapped.ciphertext,
    keyIv: wrapped.iv,
    createdAt: Date.now(),
  }
  const vaults = [...session.vaults, toVault(record)]
  const vaultKeys = { ...session.vaultKeys, [id]: key }
  await storage.setVaults(
    await Promise.all(
      vaults.map(async (v): Promise<VaultRecord> => {
        const wrappedKey = await encryptKey(vaultKeys[v.id], session.wrappingKey)
        return {
          id: v.id,
          name: v.name,
          color: v.color,
          icon: v.icon,
          encryptedKey: wrappedKey.ciphertext,
          keyIv: wrappedKey.iv,
          createdAt: v.createdAt,
        }
      }),
    ),
  )
  return { vault: toVault(record), key, session: { ...session, vaults, vaultKeys } }
}

export async function deleteVault(vaultId: string, session: Session): Promise<Session> {
  const vaults = session.vaults.filter((v) => v.id !== vaultId)
  if (vaults.length === 0) throw new Error('Der letzte Tresor kann nicht gelöscht werden.')
  const vaultKeys = { ...session.vaultKeys }
  delete vaultKeys[vaultId]
  const items = session.items.filter((i) => i.vaultId !== vaultId)
  await persistVaults(vaults, vaultKeys, session.wrappingKey)
  await persistItems(items, vaultKeys)
  return { ...session, vaults, vaultKeys, items }
}

export async function updateVault(
  vaultId: string,
  changes: Partial<Pick<Vault, 'name' | 'color' | 'icon'>>,
  session: Session,
): Promise<Session> {
  const vaults = session.vaults.map((v) => (v.id === vaultId ? { ...v, ...changes } : v))
  await persistVaults(vaults, session.vaultKeys, session.wrappingKey)
  return { ...session, vaults }
}

export async function wipeAll(): Promise<void> {
  await storage.wipe()
}
