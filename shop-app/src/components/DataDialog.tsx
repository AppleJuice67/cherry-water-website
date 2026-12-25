import { useRef, useState } from "react"

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  ToggleButton,
  Typography,
} from "@mui/material"

import { useConfirm } from "./ConfirmProvider"
import GlidingToggleGroup from "./GlidingToggleGroup"
import InstallGuide from "./InstallGuide"

import {
  importBackup,
  loadSampleData,
  resetAllData,
} from "../db/service"
import {
  canShareBackup,
  describeBackupTime,
  downloadBackupFile,
  shareBackupFile,
} from "./backupActions"
import { useBackupDue } from "./useBackupDue"
import { askToInstall, useInstallKind } from "../install"
import { useThemeMode, type ThemeMode } from "../theme/ThemeModeProvider"

// Back up, restore, demo, and reset the data stored on this device.

export default function DataDialog({
  open,
  onClose,
  onOpenSettings,
}: {
  open: boolean
  onClose: () => void
  onOpenSettings: () => void
}) {
  const confirm = useConfirm()

  const { mode, setMode } = useThemeMode()

  const { lastBackupAt } = useBackupDue()

  const fileInput = useRef<HTMLInputElement>(null)

  const installKind = useInstallKind()

  const [guideOpen, setGuideOpen] = useState(false)

  const [message, setMessage] = useState<{
    kind: "success" | "error"
    text: string
  } | null>(null)

  // Run a data action, then reload so every screen shows the new data.

  async function run(action: () => Promise<void>, success: string) {
    setMessage(null)

    try {
      await action()

      setMessage({ kind: "success", text: success })

      window.setTimeout(() => window.location.reload(), 700)
    } catch (error) {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Something went wrong.",
      })
    }
  }

  // Save the backup as a file, then show a short message.
  async function downloadBackup() {
    try {
      await downloadBackupFile()

      setMessage({ kind: "success", text: "Backup file downloaded." })
    } catch (error) {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not create backup.",
      })
    }
  }

  // Send the backup through the phone's share menu (Drive, Messenger, email...).
  async function shareBackup() {
    try {
      const result = await shareBackupFile()

      if (result === "shared") setMessage({ kind: "success", text: "Backup shared." })
    } catch (error) {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not share the backup.",
      })
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Backup & data</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div>
          <Typography sx={{ mb: 1, fontSize: 14, fontWeight: 600 }}>
            Appearance
          </Typography>
          <GlidingToggleGroup
            exclusive
            fullWidth
            value={mode}
            aria-label="Appearance"
            onChange={(_event, value: ThemeMode | null) => {
              if (value) setMode(value)
            }}
            sx={{ "& .MuiToggleButton-root": { minHeight: 44 } }}
          >
            <ToggleButton value="light" aria-label="Light">
              Light
            </ToggleButton>
            <ToggleButton value="dark" aria-label="Dark">
              Dark
            </ToggleButton>
            <ToggleButton value="auto" aria-label="Auto">
              Auto
            </ToggleButton>
          </GlidingToggleGroup>
        </div>

        <Button variant="outlined" onClick={onOpenSettings}>
          Prices & settings
        </Button>

        {installKind !== "installed" && installKind !== "none" && (
          <Button
            variant="outlined"
            onClick={() => {
              if (installKind === "prompt") void askToInstall()
              else setGuideOpen(true)
            }}
          >
            Install app
          </Button>
        )}
        <InstallGuide
          kind={installKind}
          open={guideOpen}
          onClose={() => setGuideOpen(false)}
        />

        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
          Your sales are saved on this device only. Download a backup
          regularly, and use it to move your data to another device.
        </Typography>

        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
          Last backup: {describeBackupTime(lastBackupAt)}
        </Typography>

        {canShareBackup() && (
          <Button variant="contained" onClick={shareBackup}>
            Share backup (Drive, Messenger, email)
          </Button>
        )}

        <Button
          variant={canShareBackup() ? "outlined" : "contained"}
          onClick={downloadBackup}
        >
          Download backup file
        </Button>

        <Button variant="outlined" onClick={() => fileInput.current?.click()}>
          Import backup
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0]

            event.target.value = ""

            if (!file) return

            if (
              !(await confirm({
                title: "Replace all data?",
                message:
                  "Importing replaces all sales, expenses, stock, prices and settings on this device with what is in the file. An older file also brings back its older prices.",
                confirmLabel: "Import backup",
                tone: "warning",
              }))
            )
              return

            await run(
              async () => importBackup(await file.text()),
              "Backup imported.",
            )
          }}
        />

        <Button
          variant="outlined"
          onClick={async () => {
            if (
              await confirm({
                title: "Load sample data?",
                message:
                  "Sample data replaces everything on this device, including your prices and settings. Download a backup first if you want to keep your records.",
                confirmLabel: "Load sample data",
                tone: "warning",
              })
            ) {
              void run(loadSampleData, "Sample data loaded.")
            }
          }}
        >
          Load sample data
        </Button>

        <Button
          variant="outlined"
          color="error"
          onClick={async () => {
            if (
              await confirm({
                title: "Erase all data?",
                message:
                  "This erases all sales, expenses, and stock counts on this device, and puts prices and settings back to how the app started. Download a backup first. It cannot be undone.",
                confirmLabel: "Hold to erase",
                tone: "danger",
                hold: true,
              })
            ) {
              void run(resetAllData, "All data erased.")
            }
          }}
        >
          Erase all data
        </Button>

        {message && <Alert severity={message.kind}>{message.text}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
