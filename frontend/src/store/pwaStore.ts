import { create } from 'zustand'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

interface PwaState {
  deferredPrompt: BeforeInstallPromptEvent | null
  needRefresh: boolean
  isStandalone: boolean
  isIos: boolean
  canInstallPrompt: boolean
  setDeferredPrompt: (ev: BeforeInstallPromptEvent | null) => void
  setNeedRefresh: (v: boolean) => void
  setPlatformFlags: (flags: { isStandalone: boolean; isIos: boolean }) => void
  triggerInstall: () => Promise<boolean>
}

export const usePwaStore = create<PwaState>((set, get) => ({
  deferredPrompt: null,
  needRefresh: false,
  isStandalone: false,
  isIos: false,
  canInstallPrompt: false,

  setDeferredPrompt: (ev) =>
    set({ deferredPrompt: ev, canInstallPrompt: Boolean(ev) }),

  setNeedRefresh: (v) => set({ needRefresh: v }),

  setPlatformFlags: ({ isStandalone, isIos }) =>
    set({ isStandalone, isIos }),

  triggerInstall: async () => {
    const prompt = get().deferredPrompt
    if (!prompt) return false
    await prompt.prompt()
    const choice = await prompt.userChoice
    set({ deferredPrompt: null, canInstallPrompt: false })
    return choice.outcome === 'accepted'
  },
}))
