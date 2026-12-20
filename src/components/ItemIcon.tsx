import { AtSign, CreditCard, FileText, KeyRound } from 'lucide-react'
import type { ItemType } from '../types'

const CONFIG: Record<ItemType, { icon: typeof KeyRound; color: string; label: string }> = {
  login: { icon: KeyRound, color: '#6d4aff', label: 'Login' },
  note: { icon: FileText, color: '#0b8f6f', label: 'Sichere Notiz' },
  alias: { icon: AtSign, color: '#e2622b', label: 'Alias' },
  card: { icon: CreditCard, color: '#cf4a86', label: 'Kreditkarte' },
}

export function itemTypeLabel(type: ItemType): string {
  return CONFIG[type].label
}

export function ItemIcon({ type, size = 'md' }: { type: ItemType; size?: 'sm' | 'md' | 'lg' }) {
  const { icon: Icon, color } = CONFIG[type]
  return (
    <span className={`item-icon item-icon--${size}`} style={{ backgroundColor: color }}>
      <Icon size={size === 'lg' ? 26 : size === 'sm' ? 15 : 19} strokeWidth={2} />
    </span>
  )
}
