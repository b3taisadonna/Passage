import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { House, Plus, Settings, Star, Vault } from 'lucide-react'
import { IconButton } from './ui'
import { ShieldCheck } from 'lucide-react'

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const path = location.pathname

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark"><ShieldCheck size={19} /></span>
          <span className="brand__name">Passage</span>
        </div>
        <IconButton label="Einstellungen" onClick={() => navigate('/settings')}>
          <Settings size={20} />
        </IconButton>
      </header>

      <div className="app-shell__content">{children}</div>

      <button className="fab" onClick={() => navigate('/item/new')} aria-label="Neues Element">
        <Plus size={26} />
      </button>

      <nav className="bottom-nav">
        <button className={path === '/' ? 'is-active' : ''} onClick={() => navigate('/')}>
          <House size={21} /> <span>Start</span>
        </button>
        <button className={path === '/favorites' ? 'is-active' : ''} onClick={() => navigate('/favorites')}>
          <Star size={21} /> <span>Favoriten</span>
        </button>
        <button className={path === '/vaults' ? 'is-active' : ''} onClick={() => navigate('/vaults')}>
          <Vault size={21} /> <span>Tresore</span>
        </button>
        <button className={path === '/settings' ? 'is-active' : ''} onClick={() => navigate('/settings')}>
          <Settings size={21} /> <span>Einstellungen</span>
        </button>
      </nav>
    </div>
  )
}
