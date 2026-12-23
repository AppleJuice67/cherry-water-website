import { useEffect, useState } from "react"

import { backupReminder, getBackupStatus, type BackupReminder } from "../db/service"

// Tell a screen whether the backup reminder is due and why, rechecking every minute
// and right after a backup is made or snoozed.
export function useBackupDue() {
  const [state, setState] = useState<{
    reminder: BackupReminder
    lastBackupAt: string | null
    changesSince: string | null
  }>({ reminder: null, lastBackupAt: null, changesSince: null })

  useEffect(() => {
    let active = true

    const check = async () => {
      try {
        const status = await getBackupStatus()

        if (active) {
          setState({
            reminder: backupReminder(status),
            lastBackupAt: status.lastBackupAt,
            changesSince: status.changesSince ?? status.lastChangeAt,
          })
        }
      } catch {
        // If storage is unavailable there is nothing to remind about.
      }
    }

    void check()

    const timer = window.setInterval(check, 60_000)

    window.addEventListener("cw-backup-changed", check)

    window.addEventListener("focus", check)

    return () => {
      active = false

      window.clearInterval(timer)

      window.removeEventListener("cw-backup-changed", check)

      window.removeEventListener("focus", check)
    }
  }, [])

  return { ...state, due: state.reminder !== null }
}
