export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall back to the legacy approach below (e.g. on file:// origins).
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

let clearTimer: ReturnType<typeof setTimeout> | undefined

export function copyWithAutoClear(text: string, seconds: number): Promise<boolean> {
  if (clearTimer) clearTimeout(clearTimer)
  if (seconds > 0) {
    clearTimer = setTimeout(() => {
      void copyToClipboard('').catch(() => undefined)
    }, seconds * 1000)
  }
  return copyToClipboard(text)
}
