import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Fingerprint, ShieldCheck } from 'lucide-react'
import { Button, TextField } from '../components/ui'
import { estimateStrength } from '../lib/password'
import { useVaultStore } from '../store/useVaultStore'

export function SetupScreen() {
  const setup = useVaultStore((state) => state.setup)
  const busy = useVaultStore((state) => state.busy)
  const error = useVaultStore((state) => state.error)
  const clearError = useVaultStore((state) => state.clearError)

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const [usePin, setUsePin] = useState(false)
  const [pin, setPin] = useState('')

  const strength = estimateStrength(password)
  const canSubmit =
    password.length >= 8 && password === confirm && (!usePin || /^\d{4,8}$/.test(pin)) && !busy

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return
    clearError()
    try {
      await setup(password, usePin ? pin : undefined)
    } catch {
      // Error is displayed from the store.
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-screen__glow" />
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="brand brand--large">
          <span className="brand__mark"><ShieldCheck size={28} /></span>
          <span className="brand__name">Passage</span>
        </div>

        <div className="auth-card__intro">
          <h1>Dein Passwort, nur für dich.</h1>
          <p>
            Passage verschlüsselt alle deine Daten direkt auf diesem Gerät. Niemand sonst – auch
            wir nicht – kann sie lesen.
          </p>
        </div>

        <TextField
          label="Master-Passwort"
          type={visible ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mindestens 8 Zeichen"
          autoComplete="new-password"
          trailing={
            <button type="button" className="field__action" onClick={() => setVisible(!visible)} aria-label={visible ? 'Verbergen' : 'Anzeigen'}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />

        <div className="strength">
          <div className="strength__bars">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={step <= strength.score ? 'is-filled' : ''}
                style={{ backgroundColor: step <= strength.score ? strength.color : undefined }}
              />
            ))}
          </div>
          <span style={{ color: strength.color }}>{strength.label}</span>
        </div>

        <TextField
          label="Master-Passwort bestätigen"
          type={visible ? 'text' : 'password'}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Passwort wiederholen"
          autoComplete="new-password"
        />
        {confirm && password !== confirm && (
          <p className="form-error">Die Passwörter stimmen nicht überein.</p>
        )}

        <label className="toggle-row">
          <span className="toggle-row__icon"><Fingerprint size={18} /></span>
          <span className="toggle-row__text">
            <strong>Schnellentsperrung mit PIN</strong>
            <small>4–8 Ziffern für den schnellen Zugriff</small>
          </span>
          <input type="checkbox" checked={usePin} onChange={(event) => setUsePin(event.target.checked)} />
          <span className="switch" />
        </label>

        {usePin && (
          <TextField
            label="PIN"
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
            placeholder="z. B. 1234"
          />
        )}

        {error && <p className="form-error form-error--center">{error}</p>}

        <Button type="submit" full disabled={!canSubmit}>
          {busy ? 'Tresor wird erstellt …' : 'Tresor erstellen'} <ArrowRight size={18} />
        </Button>

        <p className="auth-card__footer">
          Dein Master-Passwort wird nirgends gespeichert. Wenn du es vergisst, kann dein Tresor
          nicht wiederhergestellt werden.
        </p>
      </form>
    </div>
  )
}
