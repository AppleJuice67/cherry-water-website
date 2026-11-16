import { useEffect, useState, type ReactNode } from "react"

import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined"

import PointOfSaleOutlined from "@mui/icons-material/PointOfSaleOutlined"

import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined"

import SaveAltOutlined from "@mui/icons-material/SaveAltOutlined"

import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined"

import {
  isEmpty,
  loadSampleData,
  snoozeBackupReminder,
} from "../db/service"

import type { Page } from "../types"

import DataDialog from "./DataDialog"
import ThemeToggle from "./ThemeToggle"
import { backupNow } from "./backupActions"
import { useBackupDue } from "./useBackupDue"

const navItems = [
  { label: "Dashboard", icon: AssessmentOutlined },

  { label: "New Order", icon: PointOfSaleOutlined },

  { label: "Sales History", icon: ReceiptLongOutlined },

  { label: "Inventory", icon: Inventory2Outlined },

  { label: "Expenses", icon: PaymentsOutlined },
] as const satisfies readonly { label: Page; icon: unknown }[]

// Show the brand, the main navigation pills, today's date, and the account.

function TopNav({
  page,
  onNavigate,
}: {
  page: Page
  onNavigate: (page: Page) => void
}) {
  const [dataOpen, setDataOpen] = useState(false)

  const { due } = useBackupDue()

  const currentDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",

    month: "long",

    day: "numeric",

    year: "numeric",
  }).format(new Date())

  return (
    <header className="topnav">
      <button
        className="brand"
        onClick={() => onNavigate("Dashboard")}
        aria-label="Go to dashboard"
      >
        <span className="brand-mark">
          <WaterDropOutlined sx={{ fontSize: 22, color: "var(--brand-mark-icon)" }} />
        </span>
        <span className="brand-name">Cherry Water</span>
      </button>

      <nav className="topnav-links" aria-label="Main">
        {navItems.map((item) => {
          const isActive = item.label === page

          const NavIcon = item.icon

          return (
            <button
              key={item.label}
              className={`nav-pill ${isActive ? "active" : ""}`}
              onClick={() => onNavigate(item.label)}
              aria-current={isActive ? "page" : undefined}
            >
              <NavIcon sx={{ fontSize: 20, flexShrink: 0 }} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="topnav-end">
        <ThemeToggle />
        <span className="date">{currentDate}</span>
        <button
          className={`backup-button ${due ? "due" : ""}`}
          onClick={() => setDataOpen(true)}
          aria-label={due ? "Backup and data. A backup is due." : "Backup and data"}
        >
          <SaveAltOutlined sx={{ fontSize: 20 }} />
          <span>Backup</span>
        </button>
      </div>
      <DataDialog open={dataOpen} onClose={() => setDataOpen(false)} />
    </header>
  )
}

// After closing time, remind the cashier to back up if anything changed.
function BackupBanner() {
  const { due } = useBackupDue()

  const [error, setError] = useState("")

  if (!due) return null

  return (
    <div className="backup-banner" role="alert">
      <span>
        It&apos;s closing time. Back up today&apos;s sales so they are safe if this device is
        lost or cleared.
      </span>
      <button
        className="primary"
        onClick={() =>
          void backupNow()
            .then(() => setError(""))
            .catch((caught: unknown) =>
              setError(caught instanceof Error ? caught.message : "Backup failed."),
            )
        }
      >
        Back up now
      </button>
      <button
        onClick={() =>
          void snoozeBackupReminder(60).catch((caught: unknown) =>
            setError(
              caught instanceof Error
                ? caught.message
                : "Could not snooze the backup reminder.",
            ),
          )
        }
      >
        Remind me in 1 hour
      </button>
      {error && <span className="backup-error">{error}</span>}
    </div>
  )
}

// Offer sample data on a brand-new, empty copy of the app.

function StartBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let dismissed = false

    try {
      dismissed = localStorage.getItem("cw-start-dismissed") === "1"
    } catch {
      // Storage may be blocked; show the banner anyway.
    }

    if (dismissed) return

    void isEmpty().then(setVisible)
  }, [])

  if (!visible) return null

  return (
    <div className="start-banner" role="status">
      <span>New here? Load sample data to explore, or start recording sales.</span>
      <button
        onClick={() => void loadSampleData().then(() => window.location.reload())}
      >
        Load sample data
      </button>
      <button
        onClick={() => {
          try {
            localStorage.setItem("cw-start-dismissed", "1")
          } catch {
            // Ignore blocked storage.
          }

          setVisible(false)
        }}
      >
        Dismiss
      </button>
    </div>
  )
}

// Wrap each page with the shared top navigation.

export default function AppLayout({
  page,

  onNavigate,

  children,
}: {
  page: Page

  onNavigate: (page: Page) => void

  children: ReactNode
}) {
  return (
    <div className="app-shell">
      <TopNav page={page} onNavigate={onNavigate} />
      <div className="workspace">
        <BackupBanner />
        <StartBanner />
        {children}
      </div>
    </div>
  )
}
