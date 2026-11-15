import React from "react"
import ReactDOM from "react-dom/client"
import { CssBaseline, ThemeProvider } from "@mui/material"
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
import theme from "./theme"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {/* Share the date adapter so MUI pickers use consistent parsing and formatting. */}
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ConfirmProvider>
          <App />
        </ConfirmProvider>
      </LocalizationProvider>
    </ThemeProvider>
  </React.StrictMode>,
)

// Ask the browser to keep our data safe from automatic cleanup.
void navigator.storage?.persist?.()

// Make the app work offline by registering the service worker (production only).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js")
  })
}
