import type { Item, ItemData } from '../types'

export function itemSubtitle(data: ItemData): string {
  switch (data.type) {
    case 'login':
      return data.username || data.websites[0] || 'Kein Benutzername'
    case 'note': {
      const firstLine = data.content.split('\n').find((line) => line.trim()) ?? ''
      return firstLine || 'Leere Notiz'
    }
    case 'alias':
      return data.alias || 'Kein Alias'
    case 'card':
      return data.number ? `•••• ${data.number.replace(/\s/g, '').slice(-4)}` : data.holder || 'Kreditkarte'
  }
}

export function itemMatches(item: Item, query: string): boolean {
  if (!query.trim()) return true
  const needle = query.trim().toLowerCase()
  const data = item.data
  const haystack: string[] = [data.title]
  switch (data.type) {
    case 'login':
      haystack.push(data.username, data.note, ...data.websites, data.password)
      break
    case 'note':
      haystack.push(data.content)
      break
    case 'alias':
      haystack.push(data.alias, data.forwardsTo, data.note)
      break
    case 'card':
      haystack.push(data.holder, data.number, data.expiry, data.note)
      break
  }
  return haystack.some((value) => value.toLowerCase().includes(needle))
}

export function maskValue(value: string): string {
  return '•'.repeat(Math.min(24, Math.max(8, value.length)))
}
