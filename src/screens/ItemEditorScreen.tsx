import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Eye, EyeOff, RefreshCw, Save, Sparkles } from 'lucide-react'
import { ItemIcon, itemTypeLabel } from '../components/ItemIcon'
import { Button, IconButton, Modal, TextField, TextAreaField } from '../components/ui'
import { DEFAULT_GENERATOR_OPTIONS, generateAlias, generatePassword, type GeneratorOptions } from '../lib/password'
import { toast } from '../store/useToastStore'
import { useVaultStore } from '../store/useVaultStore'
import type { ItemData, ItemType } from '../types'

const TYPES: ItemType[] = ['login', 'note', 'alias', 'card']

export function ItemEditorScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const existing = useVaultStore((state) => state.session?.items.find((item) => item.id === id))
  const vaults = useVaultStore((state) => state.session?.vaults ?? [])
  const addItem = useVaultStore((state) => state.addItem)
  const updateItem = useVaultStore((state) => state.updateItem)
  const [saving, setSaving] = useState(false)
  const [generatorOpen, setGeneratorOpen] = useState(false)
  const [genOptions, setGenOptions] = useState<GeneratorOptions>(DEFAULT_GENERATOR_OPTIONS)
  const [generated, setGenerated] = useState(() => generatePassword(DEFAULT_GENERATOR_OPTIONS))

  const [type, setType] = useState<ItemType>(existing?.data.type ?? 'login')
  const [title, setTitle] = useState(existing?.data.title ?? '')
  const [vaultId, setVaultId] = useState(existing?.vaultId ?? vaults[0]?.id ?? '')
  const [username, setUsername] = useState(existing?.data.type === 'login' ? existing.data.username : '')
  const [password, setPassword] = useState(existing?.data.type === 'login' ? existing.data.password : '')
  const [websites, setWebsites] = useState(existing?.data.type === 'login' ? existing.data.websites.join('\n') : '')
  const [note, setNote] = useState(existing && 'note' in existing.data ? existing.data.note : '')
  const [totpSecret, setTotpSecret] = useState(existing?.data.type === 'login' ? existing.data.totpSecret : '')
  const [content, setContent] = useState(existing?.data.type === 'note' ? existing.data.content : '')
  const [alias, setAlias] = useState(existing?.data.type === 'alias' ? existing.data.alias : '')
  const [forwardsTo, setForwardsTo] = useState(existing?.data.type === 'alias' ? existing.data.forwardsTo : '')
  const [holder, setHolder] = useState(existing?.data.type === 'card' ? existing.data.holder : '')
  const [number, setNumber] = useState(existing?.data.type === 'card' ? existing.data.number : '')
  const [expiry, setExpiry] = useState(existing?.data.type === 'card' ? existing.data.expiry : '')
  const [cvc, setCvc] = useState(existing?.data.type === 'card' ? existing.data.cvc : '')
  const [reveal, setReveal] = useState(false)

  const buildData = (): ItemData => {
    switch (type) {
      case 'login':
        return {
          type: 'login',
          title: title.trim(),
          username: username.trim(),
          password,
          websites: websites.split('\n').map((site) => site.trim()).filter(Boolean),
          note: note.trim(),
          totpSecret: totpSecret.trim(),
        }
      case 'note':
        return { type: 'note', title: title.trim(), content }
      case 'alias':
        return {
          type: 'alias',
          title: title.trim(),
          alias: alias.trim(),
          forwardsTo: forwardsTo.trim(),
          note: note.trim(),
        }
      case 'card':
        return {
          type: 'card',
          title: title.trim(),
          holder: holder.trim(),
          number: number.trim(),
          expiry: expiry.trim(),
          cvc: cvc.trim(),
          note: note.trim(),
        }
    }
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim() || !vaultId || saving) return
    setSaving(true)
    try {
      const data = buildData()
      if (existing) {
        await updateItem(existing.id, data, vaultId)
        toast('Element gespeichert')
        navigate(`/item/${existing.id}`)
      } else {
        const item = await addItem(data, vaultId)
        toast('Element erstellt')
        navigate(`/item/${item.id}`)
      }
    } catch {
      toast('Speichern fehlgeschlagen')
      setSaving(false)
    }
  }

  return (
    <div className="standalone-screen">
      <header className="screen-header">
        <IconButton label="Zurück" onClick={() => navigate(-1)}><ArrowLeft size={22} /></IconButton>
        <h1>{existing ? 'Element bearbeiten' : 'Neues Element'}</h1>
        <span />
      </header>

      <form className="screen screen--editor" onSubmit={handleSave}>
        {!existing && (
          <div className="type-picker">
            {TYPES.map((entry) => (
              <button
                key={entry}
                type="button"
                className={type === entry ? 'is-active' : ''}
                onClick={() => setType(entry)}
              >
                <ItemIcon type={entry} size="sm" />
                <span>{itemTypeLabel(entry)}</span>
              </button>
            ))}
          </div>
        )}

        <TextField label="Titel" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="z. B. GitHub" autoFocus />

        <label className="field">
          <span className="field__label">Tresor</span>
          <span className="field__control">
            <select value={vaultId} onChange={(event) => setVaultId(event.target.value)}>
              {vaults.map((vault) => <option key={vault.id} value={vault.id}>{vault.name}</option>)}
            </select>
          </span>
        </label>

        {type === 'login' && (
          <>
            <TextField label="Benutzername" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="E-Mail oder Benutzername" autoComplete="off" />
            <div className="password-input">
              <TextField
                label="Passwort"
                type={reveal ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Passwort"
                autoComplete="off"
                trailing={
                  <IconButton label={reveal ? 'Verbergen' : 'Anzeigen'} onClick={() => setReveal(!reveal)}>
                    {reveal ? <EyeOff size={18} /> : <Eye size={18} />}
                  </IconButton>
                }
              />
              <Button type="button" variant="secondary" className="password-input__generate" onClick={() => setGeneratorOpen(true)}>
                <Sparkles size={16} /> Generieren
              </Button>
            </div>
            <TextAreaField label="Websites (eine pro Zeile)" value={websites} onChange={(event) => setWebsites(event.target.value)} placeholder="https://beispiel.de" />
            <TextField label="TOTP-Schlüssel (optional)" value={totpSecret} onChange={(event) => setTotpSecret(event.target.value)} placeholder="Für 2FA-Codes" />
            <TextAreaField label="Notiz" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Zusätzliche Informationen" />
          </>
        )}

        {type === 'note' && (
          <TextAreaField label="Notiz" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Deine geheime Notiz …" className="field--tall" />
        )}

        {type === 'alias' && (
          <>
            <div className="password-input">
              <TextField label="Alias" value={alias} onChange={(event) => setAlias(event.target.value)} placeholder="name@alias.passage.me" />
              <Button type="button" variant="secondary" className="password-input__generate" onClick={() => setAlias(generateAlias())}>
                <RefreshCw size={16} /> Neu
              </Button>
            </div>
            <TextField label="Weiterleiten an" value={forwardsTo} onChange={(event) => setForwardsTo(event.target.value)} placeholder="Deine echte E-Mail-Adresse" />
            <TextAreaField label="Notiz" value={note} onChange={(event) => setNote(event.target.value)} />
          </>
        )}

        {type === 'card' && (
          <>
            <TextField label="Karteninhaber" value={holder} onChange={(event) => setHolder(event.target.value)} />
            <TextField label="Kartennummer" value={number} onChange={(event) => setNumber(event.target.value)} inputMode="numeric" placeholder="1234 5678 9012 3456" />
            <div className="field-row">
              <TextField label="Gültig bis" value={expiry} onChange={(event) => setExpiry(event.target.value)} placeholder="MM/JJ" />
              <TextField label="CVC" value={cvc} onChange={(event) => setCvc(event.target.value)} inputMode="numeric" placeholder="123" />
            </div>
            <TextAreaField label="Notiz" value={note} onChange={(event) => setNote(event.target.value)} />
          </>
        )}

        <div className="editor-actions">
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Abbrechen</Button>
          <Button type="submit" disabled={!title.trim() || !vaultId || saving}>
            {saving ? <Check size={17} /> : <Save size={17} />} Speichern
          </Button>
        </div>
      </form>

      <Modal open={generatorOpen} onClose={() => setGeneratorOpen(false)} title="Passwort generieren">
        <div className="generator-preview">{generated}</div>
        <label className="field">
          <span className="field__label">Länge: {genOptions.length}</span>
          <span className="field__control">
            <input type="range" min={8} max={64} value={genOptions.length} onChange={(event) => setGenOptions({ ...genOptions, length: Number(event.target.value) })} />
          </span>
        </label>
        <div className="generator-options">
          {(['uppercase', 'lowercase', 'digits', 'symbols', 'avoidAmbiguous'] as const).map((key) => (
            <label key={key} className="toggle-row toggle-row--compact">
              <span className="toggle-row__text">
                <strong>{{ uppercase: 'Großbuchstaben', lowercase: 'Kleinbuchstaben', digits: 'Zahlen', symbols: 'Symbole', avoidAmbiguous: 'Ähnliche Zeichen vermeiden' }[key]}</strong>
              </span>
              <input type="checkbox" checked={genOptions[key]} onChange={(event) => setGenOptions({ ...genOptions, [key]: event.target.checked })} />
              <span className="switch" />
            </label>
          ))}
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setGenerated(generatePassword(genOptions))}><RefreshCw size={16} /> Neu</Button>
          <Button onClick={() => { setPassword(generated); setGeneratorOpen(false); toast('Passwort übernommen') }}>Übernehmen</Button>
        </div>
      </Modal>
    </div>
  )
}
