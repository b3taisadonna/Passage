import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Search, Star, X } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { ItemIcon, itemTypeLabel } from '../components/ItemIcon'
import { EmptyState, IconButton } from '../components/ui'
import { itemMatches, itemSubtitle } from '../lib/items'
import { useVaultStore } from '../store/useVaultStore'
import type { Item, ItemType } from '../types'

const FILTERS: { value: ItemType | 'all'; label: string }[] = [
  { value: 'all', label: 'Alle' },
  { value: 'login', label: 'Logins' },
  { value: 'note', label: 'Notizen' },
  { value: 'alias', label: 'Aliase' },
  { value: 'card', label: 'Karten' },
]

function ItemRow({ item, onClick }: { item: Item; onClick: () => void }) {
  const toggleFavorite = useVaultStore((state) => state.toggleFavorite)
  return (
    <div className="item-row" onClick={onClick} role="button" tabIndex={0} onKeyDown={(event) => event.key === 'Enter' && onClick()}>
      <ItemIcon type={item.data.type} />
      <div className="item-row__text">
        <strong>{item.data.title || 'Ohne Titel'}</strong>
        <span>{itemSubtitle(item.data)}</span>
      </div>
      <IconButton
        label={item.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
        className={item.favorite ? 'is-favorite' : ''}
        onClick={(event) => { event.stopPropagation(); void toggleFavorite(item.id) }}
      >
        <Star size={18} fill={item.favorite ? 'currentColor' : 'none'} />
      </IconButton>
      <ChevronRight size={17} className="item-row__chevron" />
    </div>
  )
}

export function HomeScreen({ favorites = false }: { favorites?: boolean }) {
  const navigate = useNavigate()
  const items = useVaultStore((state) => state.session?.items ?? [])
  const vaults = useVaultStore((state) => state.session?.vaults ?? [])
  const selectedVaultId = useVaultStore((state) => state.selectedVaultId)
  const setSelectedVault = useVaultStore((state) => state.setSelectedVault)
  const searchQuery = useVaultStore((state) => state.searchQuery)
  const setSearchQuery = useVaultStore((state) => state.setSearchQuery)
  const typeFilter = useVaultStore((state) => state.typeFilter)
  const setTypeFilter = useVaultStore((state) => state.setTypeFilter)

  const visibleItems = useMemo(
    () =>
      items
        .filter((item) => (favorites ? item.favorite : true))
        .filter((item) => (selectedVaultId ? item.vaultId === selectedVaultId : true))
        .filter((item) => (typeFilter === 'all' ? true : item.data.type === typeFilter))
        .filter((item) => itemMatches(item, searchQuery))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [items, favorites, selectedVaultId, typeFilter, searchQuery],
  )

  return (
    <AppShell>
      <div className="screen screen--list">
        <div className="search-bar">
          <Search size={18} />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Passwörter durchsuchen"
            aria-label="Suchen"
          />
          {searchQuery && (
            <IconButton label="Suche löschen" onClick={() => setSearchQuery('')}><X size={17} /></IconButton>
          )}
        </div>

        {!favorites && (
          <>
            <div className="chip-row">
              <button className={`chip ${!selectedVaultId ? 'is-active' : ''}`} onClick={() => setSelectedVault(null)}>
                Alle Tresore
              </button>
              {vaults.map((vault) => (
                <button
                  key={vault.id}
                  className={`chip ${selectedVaultId === vault.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedVault(vault.id)}
                >
                  <span className="chip__dot" style={{ backgroundColor: vault.color }} />
                  {vault.name}
                </button>
              ))}
            </div>

            <div className="chip-row chip-row--types">
              {FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  className={`chip chip--outline ${typeFilter === filter.value ? 'is-active' : ''}`}
                  onClick={() => setTypeFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </>
        )}

        <div className="list-header">
          <h2>{favorites ? 'Favoriten' : 'Alle Elemente'}</h2>
          <span>{visibleItems.length}</span>
        </div>

        {visibleItems.length === 0 ? (
          <EmptyState
            icon={<Search size={30} />}
            title="Nichts gefunden"
            text={favorites ? 'Markiere Elemente mit dem Stern, um sie hier zu sehen.' : 'Passe deine Suche oder Filter an.'}
          />
        ) : (
          <div className="item-list">
            {visibleItems.map((item) => (
              <ItemRow key={item.id} item={item} onClick={() => navigate(`/item/${item.id}`)} />
            ))}
          </div>
        )}

        <p className="list-footer">Verschlüsselt gespeichert · {itemTypeLabel('login')} & mehr</p>
      </div>
    </AppShell>
  )
}
