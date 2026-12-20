import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Copy, ExternalLink, Eye, EyeOff, Pencil, Star, Trash2 } from 'lucide-react'
import { ItemIcon } from '../components/ItemIcon'
import { Button, IconButton, Modal } from '../components/ui'
import { copyWithAutoClear } from '../lib/clipboard'
import { maskValue } from '../lib/items'
import { toast } from '../store/useToastStore'
import { useVaultStore } from '../store/useVaultStore'

function DetailField({
  label,
  value,
  secret = false,
  multiline = false,
  onCopy,
  link,
}: {
  label: string
  value: string
  secret?: boolean
  multiline?: boolean
  onCopy?: () => void
  link?: string
}) {
  const [revealed, setRevealed] = useState(false)
  if (!value) return null

  const handleCopy = () => {
    if (onCopy) onCopy()
    else void copyWithAutoClear(value, useVaultStore.getState().settings.clipboardClearSeconds).then((ok) =>
      toast(ok ? `${label} kopiert` : 'Kopieren fehlgeschlagen'),
    )
  }

  return (
    <div className="detail-field">
      <span className="detail-field__label">{label}</span>
      <div className="detail-field__value">
        {multiline ? (
          <p className="detail-field__multiline">{value}</p>
        ) : (
          <span className={secret && !revealed ? 'is-secret' : ''}>
            {secret && !revealed ? maskValue(value) : value}
          </span>
        )}
        <span className="detail-field__actions">
          {secret && (
            <IconButton label={revealed ? 'Verbergen' : 'Anzeigen'} onClick={() => setRevealed(!revealed)}>
              {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
            </IconButton>
          )}
          <IconButton label={`${label} kopieren`} onClick={handleCopy}><Copy size={17} /></IconButton>
          {link && (
            <a className="icon-btn" href={link} target="_blank" rel="noreferrer" aria-label="Website öffnen">
              <ExternalLink size={17} />
            </a>
          )}
        </span>
      </div>
    </div>
  )
}

export function ItemDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const item = useVaultStore((state) => state.session?.items.find((entry) => entry.id === id))
  const vaults = useVaultStore((state) => state.session?.vaults ?? [])
  const toggleFavorite = useVaultStore((state) => state.toggleFavorite)
  const deleteItem = useVaultStore((state) => state.deleteItem)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (!item) {
    return (
      <div className="standalone-screen">
        <header className="screen-header">
          <IconButton label="Zurück" onClick={() => navigate(-1)}><ArrowLeft size={22} /></IconButton>
          <h1>Element</h1>
          <span />
        </header>
        <p className="empty-hint">Dieses Element existiert nicht mehr.</p>
      </div>
    )
  }

  const vault = vaults.find((entry) => entry.id === item.vaultId)
  const data = item.data

  const handleDelete = async () => {
    setDeleting(true)
    await deleteItem(item.id)
    toast('Element gelöscht')
    navigate('/')
  }

  return (
    <div className="standalone-screen">
      <header className="screen-header">
        <IconButton label="Zurück" onClick={() => navigate(-1)}><ArrowLeft size={22} /></IconButton>
        <h1>Details</h1>
        <IconButton label="Bearbeiten" onClick={() => navigate(`/item/${item.id}/edit`)}><Pencil size={19} /></IconButton>
      </header>

      <div className="screen screen--detail">
        <div className="detail-hero">
          <ItemIcon type={data.type} size="lg" />
          <div>
            <h2>{data.title || 'Ohne Titel'}</h2>
            <span className="detail-hero__meta">
              <span className="chip__dot" style={{ backgroundColor: vault?.color ?? '#8b8a97' }} />
              {vault?.name ?? 'Unbekannter Tresor'}
            </span>
          </div>
          <IconButton
            label={item.favorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
            className={item.favorite ? 'is-favorite' : ''}
            onClick={() => void toggleFavorite(item.id)}
          >
            <Star size={22} fill={item.favorite ? 'currentColor' : 'none'} />
          </IconButton>
        </div>

        <div className="detail-section">
          {data.type === 'login' && (
            <>
              <DetailField label="Benutzername" value={data.username} />
              <DetailField label="Passwort" value={data.password} secret />
              {data.websites.filter(Boolean).map((website, index) => (
                <DetailField key={index} label="Website" value={website} link={withProtocol(website)} />
              ))}
              <DetailField label="Notiz" value={data.note} multiline />
              {data.totpSecret && <DetailField label="TOTP-Schlüssel" value={data.totpSecret} secret />}
            </>
          )}
          {data.type === 'note' && <DetailField label="Notiz" value={data.content} multiline />}
          {data.type === 'alias' && (
            <>
              <DetailField label="Alias" value={data.alias} />
              <DetailField label="Weiterleiten an" value={data.forwardsTo} />
              <DetailField label="Notiz" value={data.note} multiline />
            </>
          )}
          {data.type === 'card' && (
            <>
              <DetailField label="Karteninhaber" value={data.holder} />
              <DetailField label="Kartennummer" value={data.number} secret />
              <DetailField label="Gültig bis" value={data.expiry} />
              <DetailField label="CVC" value={data.cvc} secret />
              <DetailField label="Notiz" value={data.note} multiline />
            </>
          )}
        </div>

        <div className="detail-meta">
          Erstellt am {new Date(item.createdAt).toLocaleDateString('de-DE')} ·
          Aktualisiert am {new Date(item.updatedAt).toLocaleDateString('de-DE')}
        </div>

        <Button variant="danger" full onClick={() => setConfirmDelete(true)}>
          <Trash2 size={17} /> Element löschen
        </Button>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Element löschen?">
        <p className="modal-text">
          „{data.title}“ wird unwiderruflich aus deinem Tresor gelöscht.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Abbrechen</Button>
          <Button variant="danger" disabled={deleting} onClick={() => void handleDelete()}>
            {deleting ? <Check size={17} /> : <Trash2 size={17} />} Löschen
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function withProtocol(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`
}
