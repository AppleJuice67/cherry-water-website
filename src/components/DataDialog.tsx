import { useRef, useState } from "react"

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material"

import {
  exportBackup,
  importBackup,
  loadSampleData,
  resetAllData,
} from "../db/service"

// Back up, restore, demo, and reset the data stored on this device.

export default function DataDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)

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

  // Download all data as a single backup file.

  async function downloadBackup() {
    try {
      const blob = new Blob([await exportBackup()], { type: "application/json" })

      const link = document.createElement("a")

      link.href = URL.createObjectURL(blob)

      link.download = `cherry-water-backup-${new Date().toLocaleDateString("en-CA")}.json`

      link.click()

      URL.revokeObjectURL(link.href)

      setMessage({ kind: "success", text: "Backup file downloaded." })
    } catch (error) {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not create backup.",
      })
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Backup & data</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
          Your sales are saved on this device only. Download a backup
          regularly, and use it to move your data to another device.
        </Typography>

        <Button variant="contained" onClick={downloadBackup}>
          Download backup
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
              !window.confirm(
                "Importing replaces all sales, expenses, and stock on this device. Continue?",
              )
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
          onClick={() => {
            if (
              window.confirm(
                "Sample data replaces everything on this device. Continue?",
              )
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
          onClick={() => {
            if (
              window.confirm(
                "This erases all sales, expenses, and stock counts on this device. Download a backup first. Continue?",
              )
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
