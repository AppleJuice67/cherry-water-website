import { useEffect, useRef, useState, type ReactNode } from "react"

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

import { glideHighlight } from "../motion/motion"
import { useOnChange } from "../motion/useMotion"

import { askToInstall, isInstalledApp, useInstallKind } from "../install"
import BringRecordsButton from "./BringRecordsButton"
import { useConfirm } from "./ConfirmProvider"
import DataDialog from "./DataDialog"
import InstallGuide from "./InstallGuide"
import ThemeToggle from "./ThemeToggle"
import { backupNow, describeBackupTime } from "./backupActions"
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
  onOpenSettings,
}: {
  page: Page
  onNavigate: (page: Page) => void
  onOpenSettings: () => void
}) {
  const [dataOpen, setDataOpen] = useState(false)

  const { due } = useBackupDue()

  const linksRef = useRef<HTMLElement>(null)

  // Glide the highlight from the last page's button to the new one.
  useOnChange(page, (previous) => {
    const [from, to] = [previous, page].map((label) =>
      linksRef.current?.querySelector<HTMLElement>(`[data-page="${label}"]`),
    )

    glideHighlight(from, to)
  })

  const today = new Date()

  const currentDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",

    month: "long",

    day: "numeric",

    year: "numeric",
  }).format(today)

  // Shown instead where the full date would push the menu off the screen.
  const shortDate = new Intl.DateTimeFormat("en-US", {
    weekday: "short",

    month: "short",

    day: "numeric",
  }).format(today)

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

      <nav ref={linksRef} className="topnav-links" aria-label="Main">
        {navItems.map((item) => {
          const isActive = item.label === page

          const NavIcon = item.icon

          return (
            <button
              key={item.label}
              data-page={item.label}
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
        <span className="date date-full">{currentDate}</span>
        <span className="date date-short">{shortDate}</span>
        <button
          className={`backup-button ${due ? "due" : ""}`}
          onClick={() => setDataOpen(true)}
          aria-label={due ? "Backup and data. A backup is due." : "Backup and data"}
        >
          <SaveAltOutlined sx={{ fontSize: 20 }} />
          <span>Backup</span>
        </button>
      </div>
      <DataDialog
        open={dataOpen}
        onClose={() => setDataOpen(false)}
        onOpenSettings={() => {
          setDataOpen(false)

          onOpenSettings()
        }}
      />
    </header>
  )
}

// Remind the cashier to back up at closing time, or later if that was missed.
function BackupBanner() {
  const { reminder, changesSince } = useBackupDue()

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

// Offer to install the app until the person installs it or says not now.

function InstallBanner({ onDismiss }: { onDismiss: () => void }) {
  const kind = useInstallKind()

  const [guideOpen, setGuideOpen] = useState(false)

  if (kind === "installed") {
    return (
      <div className="start-banner install-banner" role="status">
        <span>
          Installed. Open Cherry Water from your home screen or desktop. Your records are
          there too.
        </span>
        <button onClick={onDismiss}>OK</button>
      </div>
    )
  }

  return (
    <div className="start-banner install-banner" role="status">
      <span>
        Install Cherry Water on this device. It opens like any other app and works without
        internet.
      </span>
      <button
        className="primary"
        onClick={() => {
          if (kind === "prompt") void askToInstall()
          else setGuideOpen(true)
        }}
      >
        Install app
      </button>
      <button onClick={onDismiss}>Not now</button>
      <InstallGuide kind={kind} open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}

// Show at most one of the two welcome messages, so a new person has one thing to decide.

function WelcomeBanners() {
  const kind = useInstallKind()

  const { reminder } = useBackupDue()

  const [dismissed, setDismissed] = useState(() => {
    // The installed app itself has nothing to install.
    if (isInstalledApp()) return true

    try {
      return localStorage.getItem("cw-install-dismissed") === "1"
    } catch {
      return false
    }
  })

  const canInstall = kind !== "none" && kind !== "menu"

  if (dismissed || !canInstall || reminder) return <StartBanner />

  return (
    <InstallBanner
      onDismiss={() => {
        try {
          localStorage.setItem("cw-install-dismissed", "1")
        } catch {
          // Ignore blocked storage.
        }

        setDismissed(true)
      }}
    />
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
      {isInstalledApp() ? (
        <>
          <span>Already have records? Bring them in from your backup file.</span>
          <BringRecordsButton onError={setError} />
        </>
      ) : (
        <span>New here? Load sample data to explore, or start recording sales.</span>
      )}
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

// Wrap each page with the shared top navigation.

export default function AppLayout({
  page,

  onNavigate,

  onOpenSettings,

  children,
}: {
  page: Page

  onNavigate: (page: Page) => void

  onOpenSettings: () => void

  children: ReactNode
}) {
  return (
    <div className="app-shell">
      <TopNav page={page} onNavigate={onNavigate} onOpenSettings={onOpenSettings} />
      <div className="workspace">
        <BackupBanner />
        <WelcomeBanners />
        {children}
      </div>
    </div>
  )
}
