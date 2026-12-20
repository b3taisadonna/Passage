import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Toast } from './components/ui'
import { SetupScreen } from './screens/SetupScreen'
import { UnlockScreen } from './screens/UnlockScreen'
import { HomeScreen } from './screens/HomeScreen'
import { ItemDetailScreen } from './screens/ItemDetailScreen'
import { ItemEditorScreen } from './screens/ItemEditorScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { VaultsScreen } from './screens/VaultsScreen'
import { useVaultStore } from './store/useVaultStore'

function useTheme() {
  const theme = useVaultStore((state) => state.settings.theme)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = resolved
      document.querySelector('meta[name="theme-color"]')?.setAttribute(
        'content',
        resolved === 'dark' ? '#15141d' : '#6d4aff',
      )
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function useAutoLock() {
  const minutes = useVaultStore((state) => state.settings.autoLockMinutes)
  const lock = useVaultStore((state) => state.lock)
  useEffect(() => {
    if (minutes <= 0) return
    let timer: ReturnType<typeof setTimeout>
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(lock, minutes * 60_000)
    }
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }))
    reset()
    return () => {
      clearTimeout(timer)
      events.forEach((event) => window.removeEventListener(event, reset))
    }
  }, [minutes, lock])
}

export default function App() {
  const status = useVaultStore((state) => state.status)
  const bootstrap = useVaultStore((state) => state.bootstrap)
  const error = useVaultStore((state) => state.error)
  useTheme()

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  if (status === 'loading') {
    return (
      <div className="splash">
        <span className="brand__mark"><ShieldCheck size={34} /></span>
        <span>Passage</span>
      </div>
    )
  }

  if (status === 'setup') return <><SetupScreen /><Toast /></>
  if (status === 'locked') return <><UnlockScreen /><Toast /></>

  return (
    <>
      <HashRouter>
        <UnlockedRoutes />
      </HashRouter>
      <Toast />
      {error && <div className="global-error">{error}</div>}
    </>
  )
}

function UnlockedRoutes() {
  useAutoLock()
  return (
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/favorites" element={<HomeScreen favorites />} />
      <Route path="/vaults" element={<VaultsScreen />} />
      <Route path="/settings" element={<SettingsScreen />} />
      <Route path="/item/new" element={<ItemEditorScreen />} />
      <Route path="/item/:id/edit" element={<ItemEditorScreen />} />
      <Route path="/item/:id" element={<ItemDetailScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
