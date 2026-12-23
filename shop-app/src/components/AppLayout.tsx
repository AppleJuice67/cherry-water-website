import { useEffect, useState, type ReactNode } from "react"

import AssessmentOutlined from "@mui/icons-material/AssessmentOutlined"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined"

import PointOfSaleOutlined from "@mui/icons-material/PointOfSaleOutlined"

import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined"

import SettingsOutlined from "@mui/icons-material/SettingsOutlined"

import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined"

import {
  isEmpty,
  loadSampleData,
  snoozeBackupReminder,
  type BackupReminder,
} from "../db/service"

import type { Page } from "../types"

import { useConfirm } from "./ConfirmProvider"
import { backupNow, describeBackupTime } from "./backupActions"
import { useBackupDue } from "./useBackupDue"

const navItems = [
  { label: "New Order", icon: PointOfSaleOutlined },

  { label: "Sales History", icon: ReceiptLongOutlined },

  { label: "Dashboard", icon: AssessmentOutlined },

  { label: "Inventory", icon: Inventory2Outlined },

  { label: "Expenses", icon: PaymentsOutlined },

  // On phones this one moves from the bottom bar to the top bar.
  { label: "Settings", icon: SettingsOutlined },
] as const satisfies readonly { label: Page; icon: unknown }[]

function formatToday(today: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
    new Date(`${today}T00:00:00Z`),
  )
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <WaterDropOutlined sx={{ fontSize: 22, color: "var(--brand-mark-icon)" }} />
    </span>
  )
}

// A rail on the left of tablets and computers, and a bar at the bottom of phones.

function MainNav({
  page,
  today,
  backupDue,
  onNavigate,
}: {
  page: Page
  today: string
  backupDue: boolean
  onNavigate: (page: Page) => void
}) {
  return (
    <div className="nav-rail">
      <BrandMark />

      <nav className="nav-items" aria-label="Main">
        {navItems.map(({ label, icon: NavIcon }) => {
          const isActive = label === page

          const isDue = label === "Settings" && backupDue

          return (
            <button
              key={label}
              className={`nav-item ${isActive ? "active" : ""} ${label === "Settings" ? "nav-settings" : ""}`}
              onClick={() => onNavigate(label)}
              aria-current={isActive ? "page" : undefined}
              aria-label={isDue ? "Settings. A backup is due." : undefined}
            >
              <span className={`nav-icon ${isDue ? "due" : ""}`}>
                <NavIcon sx={{ fontSize: 24 }} />
              </span>
              <span>
                {label === "Sales History" ? (
                  <>
                    Sales<span className="nav-long"> History</span>
                  </>
                ) : (
                  label
                )}
              </span>
            </button>
          )
        })}
      </nav>

      <span className="nav-date">
        {formatToday(today, { weekday: "short" })}
        <strong>{formatToday(today, { month: "short", day: "numeric" })}</strong>
      </span>
    </div>
  )
}

// The top of the screen on phones, where the bottom bar has no room for Settings.

function PhoneBar({
  page,
  today,
  backupDue,
  onNavigate,
}: {
  page: Page
  today: string
  backupDue: boolean
  onNavigate: (page: Page) => void
}) {
  return (
    <header className="phone-bar">
      <BrandMark />
      <span className="brand-name">Cherry Water</span>
      <span className="phone-date">
        {formatToday(today, { weekday: "short", month: "short", day: "numeric" })}
      </span>
      <button
        className={`phone-settings ${page === "Settings" ? "active" : ""}`}
        onClick={() => onNavigate("Settings")}
        aria-current={page === "Settings" ? "page" : undefined}
        aria-label={backupDue ? "Settings. A backup is due." : "Settings"}
      >
        <span className={`nav-icon ${backupDue ? "due" : ""}`}>
          <SettingsOutlined sx={{ fontSize: 24 }} />
        </span>
      </button>
    </header>
  )
}

// Remind the cashier to back up at closing time, or later if that was missed.
function BackupBanner({
  reminder,
  changesSince,
}: {
  reminder: BackupReminder
  changesSince: string | null
}) {
  const [error, setError] = useState("")

  if (!reminder) return null

  return (
    <div className="backup-banner" role="alert">
      <span>
        {reminder === "closing"
          ? "It's closing time. Back up today's sales so they are safe if this device is lost or cleared."
          : `Records since ${describeBackupTime(changesSince)} are not backed up. Back up now so they are safe if this device is lost or cleared.`}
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
  const confirm = useConfirm()

  const [visible, setVisible] = useState(false)

  const [error, setError] = useState("")

  // The banner can still be open after the first records were entered, so check
  // again and ask before replacing anything real.
  async function loadSample() {
    setError("")

    try {
      if (
        !(await isEmpty()) &&
        !(await confirm({
          title: "Replace your records?",
          message:
            "You have already entered some records. Sample data replaces everything on this device and cannot be undone.",
          confirmLabel: "Load sample data",
          cancelLabel: "Keep my records",
          tone: "warning",
        }))
      )
        return

      await loadSampleData()

      window.location.reload()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load sample data.")
    }
  }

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
      <button onClick={() => void loadSample()}>Load sample data</button>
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
      {error && <span className="backup-error">{error}</span>}
    </div>
  )
}

// Wrap each page with the navigation and the reminders.

export default function AppLayout({
  page,

  today,

  onNavigate,

  children,
}: {
  page: Page

  today: string

  onNavigate: (page: Page) => void

  children: ReactNode
}) {
  const { due, reminder, changesSince } = useBackupDue()

  const nav = { page, today, backupDue: due, onNavigate }

  return (
    <div className="app-shell">
      <PhoneBar {...nav} />
      <MainNav {...nav} />
      <div className="workspace">
        <BackupBanner reminder={reminder} changesSince={changesSince} />
        <StartBanner />
        {children}
      </div>
    </div>
  )
}
