import { useSyncExternalStore } from "react"

// How this device can install the app:
// - prompt: the browser can show its own install window (Chrome and Edge)
// - ios: iPhone and iPad, where the person must use the Share menu
// - in-app: opened inside Messenger, Facebook and similar, which cannot install apps
// - menu: Android without an install window right now, so only the browser menu can do it
// - installed: this is the installed app, or it was just installed
// - none: this browser cannot install apps
export type InstallKind = "prompt" | "ios" | "in-app" | "menu" | "installed" | "none"

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function isIos(userAgent = navigator.userAgent, touchPoints = navigator.maxTouchPoints) {
  // An iPad says it is a Mac, but no Mac has a touch screen.
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
}

export function isInAppBrowser(userAgent = navigator.userAgent) {
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|\bLine\/|TikTok|musical_ly|; wv\)/.test(userAgent)
}

// True when this window is the installed app, not a browser tab.
export function isInstalledApp(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

let promptEvent: InstallPromptEvent | null = null

let justInstalled = false

const listeners = new Set<() => void>()

const changed = () => listeners.forEach((listener) => listener())

// The browser announces this once, soon after the page opens, so listen from the start.
export function listenForInstall() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()

    promptEvent = event as InstallPromptEvent

    changed()
  })

  window.addEventListener("appinstalled", () => {
    promptEvent = null

    justInstalled = true

    changed()
  })
}

function installKind(): InstallKind {
  if (justInstalled || isInstalledApp()) return "installed"

  if (isInAppBrowser()) return "in-app"

  if (promptEvent) return "prompt"

  if (isIos()) return "ios"

  return /Android/.test(navigator.userAgent) ? "menu" : "none"
}

export function useInstallKind(): InstallKind {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)

    return () => listeners.delete(listener)
  }, installKind)
}

// Open the browser's own install window. It can be used only once per announcement.
export async function askToInstall(): Promise<void> {
  const event = promptEvent

  if (!event) return

  await event.prompt()

  await event.userChoice

  promptEvent = null

  changed()
}
