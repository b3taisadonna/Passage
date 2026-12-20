import { create } from 'zustand'
import type { Item, ItemData, ItemType, Settings, Vault } from '../types'
import { DEFAULT_SETTINGS, VAULT_COLORS } from '../types'
import { randomId } from '../lib/crypto'
import { storage } from '../lib/storage'
import * as vault from '../lib/vault'
import type { Session } from '../lib/vault'

export type Status = 'loading' | 'setup' | 'locked' | 'unlocked'

interface VaultState {
  status: Status
  session: Session | null
  settings: Settings
  busy: boolean
  error: string | null
  pinEnabled: boolean
  selectedVaultId: string | null
  searchQuery: string
  typeFilter: ItemType | 'all'
  favoritesOnly: boolean

  bootstrap: () => Promise<void>
  setup: (masterPassword: string, pin?: string, vaultName?: string) => Promise<void>
  unlockPassword: (password: string) => Promise<void>
  unlockPin: (pin: string) => Promise<void>
  lock: () => void
  clearError: () => void

  addItem: (data: ItemData, vaultId: string) => Promise<Item>
  updateItem: (id: string, data: ItemData, vaultId?: string) => Promise<void>
  deleteItem: (id: string) => Promise<void>
  toggleFavorite: (id: string) => Promise<void>

  addVault: (name: string, color?: string, icon?: string) => Promise<void>
  editVault: (id: string, changes: Partial<Pick<Vault, 'name' | 'color' | 'icon'>>) => Promise<void>
  removeVault: (id: string) => Promise<void>

  enablePin: (pin: string) => Promise<void>
  disablePin: () => Promise<void>
  changePassword: (current: string, next: string, keepPin: boolean, pin?: string) => Promise<void>
  updateSettings: (changes: Partial<Settings>) => Promise<void>
  wipe: () => Promise<void>

  setSelectedVault: (id: string | null) => void
  setSearchQuery: (query: string) => void
  setTypeFilter: (filter: ItemType | 'all') => void
  setFavoritesOnly: (only: boolean) => void
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ein unbekannter Fehler ist aufgetreten.'
}

export const useVaultStore = create<VaultState>((set, get) => {
  const commitItems = async (items: Item[], session: Session): Promise<Partial<VaultState>> => {
    await vault.persistItems(items, session.vaultKeys)
    return { session: { ...session, items } }
  }

  return {
    status: 'loading',
    session: null,
    settings: DEFAULT_SETTINGS,
    busy: false,
    error: null,
    pinEnabled: false,
    selectedVaultId: null,
    searchQuery: '',
    typeFilter: 'all',
    favoritesOnly: false,

    bootstrap: async () => {
      try {
        const [auth, settings] = await Promise.all([storage.getAuth(), storage.getSettings()])
        set({
          status: auth ? 'locked' : 'setup',
          pinEnabled: vault.hasPin(auth),
          settings: { ...DEFAULT_SETTINGS, ...(settings ?? {}) },
        })
      } catch (error) {
        set({ error: errorMessage(error), status: 'setup' })
      }
    },

    setup: async (masterPassword, pin, vaultName) => {
      set({ busy: true, error: null })
      try {
        const session = await vault.setup(masterPassword, { pin, vaultName })
        set({ session, status: 'unlocked', busy: false, pinEnabled: Boolean(pin) })
      } catch (error) {
        set({ error: errorMessage(error), busy: false })
        throw error
      }
    },

    unlockPassword: async (password) => {
      set({ busy: true, error: null })
      try {
        const session = await vault.unlockWithPassword(password)
        set({ session, status: 'unlocked', busy: false })
      } catch (error) {
        set({ error: errorMessage(error), busy: false })
        throw error
      }
    },

    unlockPin: async (pin) => {
      set({ busy: true, error: null })
      try {
        const session = await vault.unlockWithPin(pin)
        set({ session, status: 'unlocked', busy: false })
      } catch (error) {
        set({ error: errorMessage(error), busy: false })
        throw error
      }
    },

    lock: () => {
      set({
        status: 'locked',
        session: null,
        searchQuery: '',
        typeFilter: 'all',
        favoritesOnly: false,
        error: null,
      })
    },

    clearError: () => set({ error: null }),

    addItem: async (data, vaultId) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const now = Date.now()
      const item: Item = {
        id: randomId(),
        vaultId,
        favorite: false,
        data,
        createdAt: now,
        updatedAt: now,
      }
      set(await commitItems([...session.items, item], session))
      return item
    },

    updateItem: async (id, data, vaultId) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const items = session.items.map((item) =>
        item.id === id
          ? { ...item, data, vaultId: vaultId ?? item.vaultId, updatedAt: Date.now() }
          : item,
      )
      set(await commitItems(items, session))
    },

    deleteItem: async (id) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      set(await commitItems(session.items.filter((item) => item.id !== id), session))
    },

    toggleFavorite: async (id) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const items = session.items.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite, updatedAt: Date.now() } : item,
      )
      set(await commitItems(items, session))
    },

    addVault: async (name, color = VAULT_COLORS[0], icon = 'vault') => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const result = await vault.createVault(name, color, icon, session)
      set({ session: result.session, selectedVaultId: result.vault.id })
    },

    editVault: async (id, changes) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const updated = await vault.updateVault(id, changes, session)
      set({ session: updated })
    },

    removeVault: async (id) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const updated = await vault.deleteVault(id, session)
      set({ session: updated, selectedVaultId: null })
    },

    enablePin: async (pin) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const auth = await vault.setPin(pin, session)
      set({ session: { ...session, auth }, pinEnabled: true })
    },

    disablePin: async () => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const auth = await vault.removePin(session)
      set({ session: { ...session, auth }, pinEnabled: false })
    },

    changePassword: async (current, next, keepPin, pin) => {
      const { session } = get()
      if (!session) throw new Error('Tresor ist gesperrt.')
      const auth = await vault.changeMasterPassword(current, next, session, keepPin, pin)
      set({ session: { ...session, auth }, pinEnabled: keepPin && Boolean(pin) })
    },

    updateSettings: async (changes) => {
      const settings = { ...get().settings, ...changes }
      await storage.setSettings(settings)
      set({ settings })
    },

    wipe: async () => {
      await vault.wipeAll()
      set({
        status: 'setup',
        session: null,
        pinEnabled: false,
        settings: DEFAULT_SETTINGS,
        selectedVaultId: null,
        searchQuery: '',
        typeFilter: 'all',
        favoritesOnly: false,
      })
    },

    setSelectedVault: (id) => set({ selectedVaultId: id }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    setTypeFilter: (filter) => set({ typeFilter: filter }),
    setFavoritesOnly: (only) => set({ favoritesOnly: only }),
  }
})
