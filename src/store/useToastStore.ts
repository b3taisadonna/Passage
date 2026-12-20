import { create } from 'zustand'

interface ToastState {
  message: string | null
  show: (message: string) => void
  hide: () => void
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  hide: () => set({ message: null }),
}))

let hideTimer: ReturnType<typeof setTimeout> | undefined

export function toast(message: string): void {
  useToastStore.getState().show(message)
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => useToastStore.getState().hide(), 2400)
}
