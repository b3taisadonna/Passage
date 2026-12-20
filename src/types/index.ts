export type ItemType = 'login' | 'note' | 'alias' | 'card'

export type ItemData =
  | {
      type: 'login'
      title: string
      username: string
      password: string
      websites: string[]
      note: string
      totpSecret: string
    }
  | {
      type: 'note'
      title: string
      content: string
    }
  | {
      type: 'alias'
      title: string
      alias: string
      forwardsTo: string
      note: string
    }
  | {
      type: 'card'
      title: string
      holder: string
      number: string
      expiry: string
      cvc: string
      note: string
    }

export interface Item {
  id: string
  vaultId: string
  favorite: boolean
  data: ItemData
  createdAt: number
  updatedAt: number
}

export interface Vault {
  id: string
  name: string
  color: string
  icon: string
  createdAt: number
}

/** Raw, encrypted representation of a vault as it lives on disk. */
export interface VaultRecord {
  id: string
  name: string
  color: string
  icon: string
  encryptedKey: string
  keyIv: string
  createdAt: number
}

/** Raw, encrypted representation of an item as it lives on disk. */
export interface StoredItem {
  id: string
  vaultId: string
  iv: string
  ciphertext: string
  createdAt: number
  updatedAt: number
}

export interface AuthConfig {
  version: number
  salt: string
  kdfIterations: number
  verifier: string
  verifierIv: string
  pinSalt?: string
  pinIterations?: number
  pinVerifier?: string
  pinVerifierIv?: string
  encryptedWrappingKeyByPin?: string
  pinWrappingIv?: string
  autoLockMinutes: number
  createdAt: number
}

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  autoLockMinutes: number
  clipboardClearSeconds: number
  showPasswordByDefault: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  autoLockMinutes: 5,
  clipboardClearSeconds: 30,
  showPasswordByDefault: false,
}

export const VAULT_COLORS = [
  '#6d4aff',
  '#0b6efd',
  '#e04f8b',
  '#e2622b',
  '#1a9e5c',
  '#c2a126',
  '#7d5ba6',
  '#2aa7a0',
]

export const VAULT_ICONS = ['vault', 'briefcase', 'home', 'shield', 'star', 'user', 'lock', 'heart']
