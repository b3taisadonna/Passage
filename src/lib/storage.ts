import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import type { AuthConfig, Settings, StoredItem, VaultRecord } from '../types'

const PREFIX = 'passage:'

async function getValue(key: string): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const { value } = await Preferences.get({ key: PREFIX + key })
    return value
  }
  return window.localStorage.getItem(PREFIX + key)
}

async function setValue(key: string, value: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key: PREFIX + key, value })
    return
  }
  window.localStorage.setItem(PREFIX + key, value)
}

async function removeValue(key: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key: PREFIX + key })
    return
  }
  window.localStorage.removeItem(PREFIX + key)
}

async function readJson<T>(key: string): Promise<T | null> {
  const raw = await getValue(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  await setValue(key, JSON.stringify(value))
}

export const storage = {
  getAuth: () => readJson<AuthConfig>('auth'),
  setAuth: (auth: AuthConfig) => writeJson('auth', auth),
  getVaults: () => readJson<VaultRecord[]>('vaults'),
  setVaults: (vaults: VaultRecord[]) => writeJson('vaults', vaults),
  getItems: () => readJson<StoredItem[]>('items'),
  setItems: (items: StoredItem[]) => writeJson('items', items),
  getSettings: () => readJson<Settings>('settings'),
  setSettings: (settings: Settings) => writeJson('settings', settings),
  hasData: async () => (await getValue('auth')) !== null,
  wipe: async () => {
    await Promise.all(['auth', 'vaults', 'items', 'settings'].map((key) => removeValue(key)))
  },
}
