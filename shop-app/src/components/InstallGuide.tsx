import { useEffect, useState, type ReactNode } from "react"

import AddBoxOutlined from "@mui/icons-material/AddBoxOutlined"
import IosShareOutlined from "@mui/icons-material/IosShareOutlined"
import MoreHorizOutlined from "@mui/icons-material/MoreHorizOutlined"
import MoreVertOutlined from "@mui/icons-material/MoreVertOutlined"
import OpenInNewOutlined from "@mui/icons-material/OpenInNewOutlined"
import SaveAltOutlined from "@mui/icons-material/SaveAltOutlined"
import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined"
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material"

import { isEmpty } from "../db/service"
import { isIos, type InstallKind } from "../install"
import { canShareBackup, shareBackupFile } from "./backupActions"

function Step({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li>
      <i aria-hidden="true">{icon}</i>
      <div>{children}</div>
    </li>
  )
}

// Steps for devices where the app cannot open the install window itself.
export default function InstallGuide({
  kind,
  open,
  onClose,
}: {
  kind: InstallKind
  open: boolean
  onClose: () => void
}) {
  const [hasRecords, setHasRecords] = useState(false)

  const [message, setMessage] = useState<{
    kind: "success" | "error"
    text: string
  } | null>(null)

  useEffect(() => {
    if (!open) return

    setMessage(null)

    void isEmpty()
      .then((empty) => setHasRecords(!empty))
      .catch(() => setHasRecords(false))
  }, [open])

  async function saveRecords() {
    try {
      if ((await shareBackupFile()) === "shared")
        setMessage({ kind: "success", text: "Records saved. Go on to the next step." })
    } catch (error) {
      setMessage({
        kind: "error",
        text: error instanceof Error ? error.message : "Could not save your records.",
      })
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/`)

      setMessage({ kind: "success", text: "Link copied." })
    } catch {
      setMessage({
        kind: "error",
        text: `Could not copy. The address is ${window.location.host}`,
      })
    }
  }

  const ios = isIos()

  const saveStep = (
    <Step icon={<SaveAltOutlined />}>
      <b>Save your records first</b>
      <span>
        {ios
          ? "The new app starts empty. Tap the button, then choose Save to Files."
          : "The other browser starts empty. Tap the button and keep the file."}
      </span>
      <Button variant="contained" onClick={() => void saveRecords()}>
        Save my records
      </Button>
    </Step>
  )

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>
        {kind === "in-app" ? `Open in ${ios ? "Safari" : "Chrome"} first` : "Install the app"}
      </DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {kind === "in-app" ? (
          <>
            <p className="install-note">
              You opened this inside another app, such as Messenger. Apps can't be installed
              from here.
            </p>
            {hasRecords && !canShareBackup() && (
              <Alert severity="warning">
                You have records here, and they will not appear in the other browser. Keep this
                window until you have copied them.
              </Alert>
            )}
            <ol className="install-steps">
              {hasRecords && canShareBackup() && saveStep}
              {ios ? (
                <Step icon={<MoreHorizOutlined />}>
                  <b>Tap the ••• menu</b>
                  <span>Choose Open in browser, or Open in Safari.</span>
                </Step>
              ) : (
                <Step icon={<OpenInNewOutlined />}>
                  <b>Open in Chrome</b>
                  <Button
                    variant="contained"
                    href={`intent://${window.location.host}/#Intent;scheme=https;package=com.android.chrome;end`}
                  >
                    Open in Chrome
                  </Button>
                </Step>
              )}
              <Step icon={<AddBoxOutlined />}>
                <b>Tap Install app there</b>
                <span>
                  {ios
                    ? "If it did not open, copy the link and paste it in Safari."
                    : "If it did not open, copy the link and paste it in Chrome."}
                </span>
                <Button variant="outlined" onClick={() => void copyLink()}>
                  Copy link
                </Button>
              </Step>
            </ol>
          </>
        ) : ios ? (
          <ol className="install-steps">
            {hasRecords && saveStep}
            <Step icon={<IosShareOutlined />}>
              <b>Tap the Share button</b>
              <span>It is in the browser's bar. If you don't see it, tap ••• first.</span>
            </Step>
            <Step icon={<AddBoxOutlined />}>
              <b>Tap Add to Home Screen, then Add</b>
              <span>You may need to scroll down to find it.</span>
            </Step>
            <Step icon={<WaterDropOutlined />}>
              <b>Open Cherry Water from your home screen</b>
              <span>
                {hasRecords
                  ? "Tap Bring in my records and choose the file you saved. From then on, use only the app."
                  : "From then on, use only the app."}
              </span>
            </Step>
          </ol>
        ) : (
          <>
            <ol className="install-steps">
              <Step icon={<MoreVertOutlined />}>
                <b>Tap the browser's menu</b>
                <span>It is usually the three dots in a corner.</span>
              </Step>
              <Step icon={<AddBoxOutlined />}>
                <b>Tap Install app or Add to Home screen</b>
                <span>Your records will be in the app too.</span>
              </Step>
            </ol>
            <p className="install-note">
              Can't find it? The app may already be installed. Look for Cherry Water on your
              home screen.
            </p>
          </>
        )}
        {message && <Alert severity={message.kind}>{message.text}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
