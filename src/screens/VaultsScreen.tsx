import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Pencil, Plus, Trash2, Vault as VaultIcon } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button, IconButton, Modal, TextField } from '../components/ui'
import { toast } from '../store/useToastStore'
import { useVaultStore } from '../store/useVaultStore'
import { VAULT_COLORS, VAULT_ICONS, type Vault } from '../types'

export function VaultsScreen() {
  const navigate = useNavigate()
  const vaults = useVaultStore((state) => state.session?.vaults ?? [])
  const items = useVaultStore((state) => state.session?.items ?? [])
  const addVault = useVaultStore((state) => state.addVault)
  const editVault = useVaultStore((state) => state.editVault)
  const removeVault = useVaultStore((state) => state.removeVault)
  const setSelectedVault = useVaultStore((state) => state.setSelectedVault)

  const [editing, setEditing] = useState<Vault | 'new' | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState(VAULT_COLORS[0])
  const [icon, setIcon] = useState(VAULT_ICONS[0])
  const [deleting, setDeleting] = useState<Vault | null>(null)
  const [saving, setSaving] = useState(false)

  const openEditor = (vault: Vault | 'new') => {
    setEditing(vault)
    setName(vault === 'new' ? '' : vault.name)
    setColor(vault === 'new' ? VAULT_COLORS[vaults.length % VAULT_COLORS.length] : vault.color)
    setIcon(vault === 'new' ? 'vault' : vault.icon)
  }

  const handleSave = async () => {
    if (!name.trim() || saving) return
    setSaving(true)
    try {
      if (editing === 'new') {
        await addVault(name, color, icon)
        toast('Tresor erstellt')
      } else if (editing) {
        await editVault(editing.id, { name, color, icon })
        toast('Tresor gespeichert')
      }
      setEditing(null)
    } catch {
      toast('Speichern fehlgeschlagen')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    try {
      await removeVault(deleting.id)
      setDeleting(null)
      toast('Tresor gelöscht')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Löschen fehlgeschlagen')
      setDeleting(null)
    }
  }

  return (
    <AppShell>
      <div className="screen screen--vaults">
        <div className="list-header">
          <h2>Deine Tresore</h2>
          <span>{vaults.length}</span>
        </div>

        <div className="vault-list">
          {vaults.map((vault) => (
            <div key={vault.id} className="vault-card">
              <button
                className="vault-card__main"
                onClick={() => { setSelectedVault(vault.id); navigate('/') }}
              >
                <span className="vault-card__icon" style={{ backgroundColor: vault.color }}>
                  <VaultIcon size={22} />
                </span>
                <span className="vault-card__text">
                  <strong>{vault.name}</strong>
                  <small>{items.filter((item) => item.vaultId === vault.id).length} Elemente</small>
                </span>
                <ChevronRight size={18} />
              </button>
              <div className="vault-card__actions">
                <IconButton label="Bearbeiten" onClick={() => openEditor(vault)}><Pencil size={17} /></IconButton>
                <IconButton label="Löschen" onClick={() => setDeleting(vault)}><Trash2 size={17} /></IconButton>
              </div>
            </div>
          ))}
        </div>

        <Button variant="secondary" full onClick={() => openEditor('new')}>
          <Plus size={18} /> Neuen Tresor erstellen
        </Button>

        <p className="vaults-hint">
          Jeder Tresor hat einen eigenen Schlüssel. Elemente werden mit dem Schlüssel ihres Tresors
          verschlüsselt.
        </p>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Neuer Tresor' : 'Tresor bearbeiten'}>
        <TextField label="Name" value={name} onChange={(event) => setName(event.target.value)} placeholder="z. B. Arbeit" />
        <span className="field__label">Farbe</span>
        <div className="swatch-row">
          {VAULT_COLORS.map((entry) => (
            <button
              key={entry}
              className={`swatch ${color === entry ? 'is-active' : ''}`}
              style={{ backgroundColor: entry }}
              onClick={() => setColor(entry)}
              aria-label={`Farbe ${entry}`}
            >
              {color === entry && <Check size={15} />}
            </button>
          ))}
        </div>
        <span className="field__label">Symbol</span>
        <div className="icon-row">
          {VAULT_ICONS.map((entry) => (
            <button key={entry} className={icon === entry ? 'is-active' : ''} onClick={() => setIcon(entry)}>{entry}</button>
          ))}
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setEditing(null)}>Abbrechen</Button>
          <Button disabled={!name.trim() || saving} onClick={() => void handleSave()}>Speichern</Button>
        </div>
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Tresor löschen?">
        <p className="modal-text">
          Alle Elemente in „{deleting?.name}“ werden unwiderruflich gelöscht.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Abbrechen</Button>
          <Button variant="danger" onClick={() => void handleDelete()}><Trash2 size={16} /> Löschen</Button>
        </div>
      </Modal>
    </AppShell>
  )
}
