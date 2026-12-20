import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Button, TextField } from '../components/ui'
import { useVaultStore } from '../store/useVaultStore'

export function UnlockScreen() {
  const unlockPassword = useVaultStore((state) => state.unlockPassword)
  const unlockPin = useVaultStore((state) => state.unlockPin)
  const pinEnabled = useVaultStore((state) => state.pinEnabled)
  const busy = useVaultStore((state) => state.busy)
  const error = useVaultStore((state) => state.error)
  const clearError = useVaultStore((state) => state.clearError)
  const wipe = useVaultStore((state) => state.wipe)

  const [mode, setMode] = useState<'password' | 'pin'>(pinEnabled ? 'pin' : 'password')
  const [value, setValue] = useState('')
  const [visible, setVisible] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    clearError()
    try {
      if (mode === 'pin') {
        await unlockPin(value)
      } else {
        await unlockPassword(value)
      }
      setValue('')
    } catch {
      // Error is displayed from the store.
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-screen__glow" />
      <form className="auth-card auth-card--compact" onSubmit={handleSubmit}>
        <div className="brand brand--large">
          <span className="brand__mark"><ShieldCheck size={28} /></span>
          <span className="brand__name">Passage</span>
        </div>

        <div className="auth-card__intro">
          <h1>Willkommen zurück</h1>
          <p>Entsperre deinen Tresor, um auf deine Passwörter zuzugreifen.</p>
        </div>

        {mode === 'pin' ? (
          <>
            <TextField
              label="PIN"
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={value}
              onChange={(event) => setValue(event.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              autoFocus
            />
            <Button type="submit" full disabled={busy || value.length < 4}>
              {busy ? 'Entsperren …' : 'Entsperren'} <ArrowRight size={18} />
            </Button>
            {pinEnabled && (
              <button type="button" className="link-button" onClick={() => { setMode('password'); setValue(''); clearError() }}>
                Mit Master-Passwort entsperren
              </button>
            )}
          </>
        ) : (
          <>
            <TextField
              label="Master-Passwort"
              type={visible ? 'text' : 'password'}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Dein Master-Passwort"
              autoComplete="current-password"
              autoFocus
              trailing={
                <button type="button" className="field__action" onClick={() => setVisible(!visible)} aria-label={visible ? 'Verbergen' : 'Anzeigen'}>
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              }
            />
            <Button type="submit" full disabled={busy || !value}>
              {busy ? 'Entsperren …' : 'Entsperren'} <ArrowRight size={18} />
            </Button>
            {pinEnabled && (
              <button type="button" className="link-button" onClick={() => { setMode('pin'); setValue(''); clearError() }}>
                <Fingerprint size={16} /> Mit PIN entsperren
              </button>
            )}
          </>
        )}

        {error && <p className="form-error form-error--center">{error}</p>}

        <div className="auth-card__security">
          <LockKeyhole size={14} /> Ende-zu-Ende verschlüsselt auf deinem Gerät
        </div>

        <button
          type="button"
          className="link-button link-button--muted"
          onClick={() => {
            if (window.confirm('Alle Daten unwiderruflich löschen und neu einrichten?')) void wipe()
          }}
        >
          Tresor zurücksetzen
        </button>
      </form>
    </div>
  )
}
