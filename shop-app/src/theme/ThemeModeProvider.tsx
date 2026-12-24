import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { flushSync } from "react-dom"

import { ThemeProvider } from "@mui/material/styles"

import { buildTheme } from "../theme"
import { withWave } from "./waveTransition"

export type ThemeMode = "light" | "dark" | "auto"

type ThemeModeContextValue = {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
  resolved: "light" | "dark"
  toggleTheme: () => void
}

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null)

function getStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem("cw-theme")

    if (stored === "light" || stored === "dark" || stored === "auto") {
      return stored
    }
  } catch {
    return "auto"
  }

  return "auto"
}

function getSystemMode(): "light" | "dark" {
  return typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

export function useThemeMode(): ThemeModeContextValue {
  const value = useContext(ThemeModeContext)

  if (!value) {
    throw new Error("useThemeMode must be used inside ThemeModeProvider.")
  }

  return value
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getStoredMode)
  const [systemMode, setSystemMode] = useState<"light" | "dark">(getSystemMode)
  const resolved = mode === "auto" ? systemMode : mode

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode)

    try {
      localStorage.setItem("cw-theme", nextMode)
    } catch {
      // Theme selection still works for this page if storage is unavailable.
    }
  }, [])

  const toggleTheme = useCallback(() => {
    const next = resolved === "dark" ? "light" : "dark"

    void withWave(() => {
      document.documentElement.dataset.theme = next

      flushSync(() => setMode(next))
    })
  }, [resolved, setMode])

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return

    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const updateSystemMode = () => setSystemMode(media.matches ? "dark" : "light")

    updateSystemMode()
    media.addEventListener("change", updateSystemMode)

    return () => media.removeEventListener("change", updateSystemMode)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = resolved

    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )

    if (themeColor) themeColor.content = resolved === "dark" ? "#0f1628" : "#ffffff"
  }, [resolved])

  const value = useMemo(
    () => ({ mode, setMode, resolved, toggleTheme }),
    [mode, setMode, resolved, toggleTheme],
  )

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={buildTheme(resolved)}>{children}</ThemeProvider>
    </ThemeModeContext.Provider>
  )
}
