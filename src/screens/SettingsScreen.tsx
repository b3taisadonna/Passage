import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Fingerprint, KeyRound, Lock, Moon, ShieldCheck, Sun, Trash2 } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button, Modal, Segmented, TextField } from '../components/ui'
import { toast } from '../store/useToastStore'
import { useVaultStore } from '../store/useVaultStore'

export function SettingsScreen() {
  const navigate = useNavigate()
  const settings = useVaultStore((state) => state.settings)
  const updateSettings = useVaultStore((state) => state.updateSettings)
  const pinEnabled = useVaultStore((state) => state.pinEnabled)
  const enablePin = useVaultStore((state) => state.enablePin)
  const disablePin = useVaultStore((state) => state.disablePin)
  const changePassword = useVaultStore((state) => state.changePassword)
  const lock = useVaultStore((state) => state.lock)
  const wipe = useVaultStore((state) => state.wipe)
  const itemCount = useVaultStore((state) => state.session?.items.length ?? 0)
  const vaultCount = useVaultStore((state) => state.session?.vaults.length ?? 0)

  const [pinModal, setPinModal] = useState(false)
  const [pin, setPin] = useState('')
  const [passwordModal, setPasswordModal] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [newPin, setNewPin] = useState('')
  const [busy, setBusy] = useState(false)

  const savePin = async () => {
    if (!pinEnabled && !/^\d{4,8}$/.test(pin)) return
    setBusy(true)
    try {
      if (pinEnabled) await disablePin()
      else await enablePin(pin)
      toast(pinEnabled ? 'PIN deaktiviert' : 'PIN aktiviert')
      setPinModal(false)
      setPin('')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Fehler')
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async () => {
    if (newPassword.length < 8 || newPassword !== confirmPassword || !currentPassword) return
    setBusy(true)
    try {
      await changePassword(currentPassword, newPassword, pinEnabled, pinEnabled ? newPin : undefined)
      toast('Master-Passwort geändert')
      setPasswordModal(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNewPin('')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Fehler')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppShell>
      <div className="screen screen--settings">
        <h1 className="settings-title">Einstellungen</h1>

        <section className="settings-section">
          <h2>Sicherheit</h2>
          <div className="settings-group">
            <button className="settings-row" onClick={() => setPinModal(true)}>
              <span className="settings-row__icon"><Fingerprint size={19} /></span>
              <span className="settings-row__text">
                <strong>Schnellentsperrung mit PIN</strong>
                <small>{pinEnabled ? 'Aktiviert' : 'Nicht eingerichtet'}</small>
              </span>
              <span className={`status-pill ${pinEnabled ? 'is-on' : ''}`}>{pinEnabled ? 'An' : 'Aus'}</span>
            </button>

            <button className="settings-row" onClick={() => setPasswordModal(true)}>
              <span className="settings-row__icon"><KeyRound size={19} /></span>
              <span className="settings-row__text">
                <strong>Master-Passwort ändern</strong>
                <small>Verschlüsselt alle Tresore neu</small>
              </span>
            </button>

            <label className="settings-row settings-row--select">
              <span className="settings-row__icon"><Lock size={19} /></span>
              <span className="settings-row__text">
                <strong>Automatisch sperren</strong>
                <small>Nach Inaktivität</small>
              </span>
              <select
                value={settings.autoLockMinutes}
                onChange={(event) => void updateSettings({ autoLockMinutes: Number(event.target.value) })}
              >
                <option value={1}>1 Minute</option>
                <option value={5}>5 Minuten</option>
                <option value={15}>15 Minuten</option>
                <option value={30}>30 Minuten</option>
                <option value={0}>Nie</option>
              </select>
            </label>

            <button className="settings-row" onClick={lock}>
              <span className="settings-row__icon"><Lock size={19} /></span>
              <span className="settings-row__text"><strong>Jetzt sperren</strong></span>
            </button>
          </div>
        </section>

        <section className="settings-section">
          <h2>Darstellung</h2>
          <div className="settings-group settings-group--stacked">
            <div className="settings-row">
              <span className="settings-row__icon"><Moon size={19} /></span>
              <span className="settings-row__text"><strong>Design</strong></span>
            </div>
            <Segmented
              value={settings.theme}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: <><Sun size={14} /> Hell</> },
                { value: 'dark', label: <><Moon size={14} /> Dunkel</> },
              ]}
              onChange={(theme) => void updateSettings({ theme })}
            />
            <label className="settings-row settings-row--select">
              <span className="settings-row__icon"><ShieldCheck size={19} /></span>
              <span className="settings-row__text">
                <strong>Kopierte Daten löschen</strong>
                <small>Nach dieser Zeit aus der Zwischenablage</small>
              </span>
              <select
                value={settings.clipboardClearSeconds}
                onChange={(event) => void updateSettings({ clipboardClearSeconds: Number(event.target.value) })}
              >
                <option value={0}>Nie</option>
                <option value={15}>15 Sek.</option>
                <option value={30}>30 Sek.</option>
                <option value={60}>60 Sek.</option>
              </select>
            </label>
            <label className="settings-row">
              <span className="settings-row__text"><strong>Passwörter standardmäßig anzeigen</strong></span>
              <input
                type="checkbox"
                checked={settings.showPasswordByDefault}
                onChange={(event) => void updateSettings({ showPasswordByDefault: event.target.checked })}
              />
              <span className="switch" />
            </label>
          </div>
        </section>

        <section className="settings-section">
          <h2>Daten</h2>
          <div className="settings-group">
            <div className="settings-row">
              <span className="settings-row__icon"><ShieldCheck size={19} /></span>
              <span className="settings-row__text">
                <strong>{vaultCount} Tresore · {itemCount} Elemente</strong>
                <small>AES-256-GCM · PBKDF2-SHA256 · nur lokal gespeichert</small>
              </span>
            </div>
            <button
              className="settings-row settings-row--danger"
              onClick={() => {
                if (window.confirm('Alle Daten unwiderruflich löschen?')) void wipe().then(() => navigate('/'))
              }}
            >
              <span className="settings-row__icon"><Trash2 size={19} /></span>
              <span className="settings-row__text"><strong>Alle Daten löschen</strong></span>
            </button>
          </div>
        </section>

        <p className="settings-footer">Passage v0.1.0 · Ende-zu-Ende verschlüsselt</p>
      </div>

      <Modal open={pinModal} onClose={() => setPinModal(false)} title={pinEnabled ? 'PIN deaktivieren?' : 'PIN einrichten'}>
        {pinEnabled ? (
          <p className="modal-text">Die Schnellentsperrung mit PIN wird deaktiviert.</p>
        ) : (
          <TextField
            label="Neue PIN (4–8 Ziffern)"
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          />
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setPinModal(false)}>Abbrechen</Button>
          <Button variant={pinEnabled ? 'danger' : 'primary'} disabled={busy || (!pinEnabled && !/^\d{4,8}$/.test(pin))} onClick={() => void savePin()}>
            Bestätigen
          </Button>
        </div>
      </Modal>

      <Modal open={passwordModal} onClose={() => setPasswordModal(false)} title="Master-Passwort ändern">
        <TextField label="Aktuelles Passwort" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        <TextField label="Neues Passwort" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        <TextField label="Neues Passwort bestätigen" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        {newPassword && newPassword !== confirmPassword && <p className="form-error">Passwörter stimmen nicht überein.</p>}
        {pinEnabled && (
          <TextField label="Neue PIN (4–8 Ziffern)" type="password" inputMode="numeric" value={newPin} onChange={(event) => setNewPin(event.target.value.replace(/\D/g, ''))} />
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setPasswordModal(false)}>Abbrechen</Button>
          <Button disabled={busy || !currentPassword || newPassword.length < 8 || newPassword !== confirmPassword || (pinEnabled && !/^\d{4,8}$/.test(newPin))} onClick={() => void savePassword()}>
            Ändern
          </Button>
        </div>
      </Modal>
    </AppShell>
  )
}
