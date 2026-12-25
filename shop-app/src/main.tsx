import React from "react"
import ReactDOM from "react-dom/client"
import { CssBaseline } from "@mui/material"
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs"
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider"
import "@fontsource/inter-tight/400.css"
import "@fontsource/inter-tight/500.css"
import "@fontsource/inter-tight/600.css"
import "@fontsource/inter-tight/700.css"
import "@fontsource/space-grotesk/500.css"
import "@fontsource/space-grotesk/700.css"
import App from "./App"
import { ConfirmProvider } from "./components/ConfirmProvider"
import "./index.css"
import { listenForInstall } from "./install"
import { startTapRipples } from "./motion/motion"
import { ThemeModeProvider } from "./theme/ThemeModeProvider"

listenForInstall()

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeModeProvider>
      <CssBaseline />
      {/* Share the date adapter so MUI pickers use consistent parsing and formatting. */}
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ConfirmProvider>
          <App />
        </ConfirmProvider>
      </LocalizationProvider>
    </ThemeModeProvider>
  </React.StrictMode>,
)

startTapRipples()

const splash = document.getElementById("splash")

if (splash) {
  const wait = Math.max(0, 700 - performance.now())

  window.setTimeout(() => {
    splash.classList.add("hide")

    window.setTimeout(() => splash.remove(), 400)
  }, wait)
}

// Ask the browser to keep our data safe from automatic cleanup.
void navigator.storage?.persist?.()

// Make the app work offline by registering the service worker (production only).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js")
  })
}
