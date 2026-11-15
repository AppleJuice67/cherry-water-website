import { exportBackup, markBackedUp } from "../db/service"

// The backup file name, with today's date.
function backupFileName() {
  return `cherry-water-backup-${new Date().toLocaleDateString("en-CA")}.json`
}

// True on phones and tablets that can send a file through the share menu
// (Google Drive, Messenger, email, ...).
export function canShareBackup(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    window.matchMedia?.("(pointer: coarse)").matches === true
  )
}

// Save the backup as a file in the Downloads folder.
export async function downloadBackupFile(): Promise<void> {
  const blob = new Blob([await exportBackup()], { type: "application/json" })

  const link = document.createElement("a")

  link.href = URL.createObjectURL(blob)

  link.download = backupFileName()

  link.click()

  URL.revokeObjectURL(link.href)

  await markBackedUp()
}

// Send the backup through the phone's share menu. Returns "cancelled" if the
// person closed the menu without sending.
export async function shareBackupFile(): Promise<"shared" | "cancelled"> {
  const file = new File([await exportBackup()], backupFileName(), {
    type: "application/json",
  })

  if (!navigator.canShare?.({ files: [file] })) {
    await downloadBackupFile()

    return "shared"
  }

  try {
    await navigator.share({ files: [file], title: "Cherry Water backup" })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "cancelled"
    }

    throw error
  }

  await markBackedUp()

  return "shared"
}

// Back up in the best way for this device: share menu on phones and tablets,
// a downloaded file everywhere else.
export async function backupNow(): Promise<"shared" | "cancelled" | "downloaded"> {
  if (canShareBackup()) return shareBackupFile()

  await downloadBackupFile()

  return "downloaded"
}

// Describe a time like "today, 5:42 PM", "yesterday, 5:42 PM", or "Nov 3, 5:42 PM".
export function describeBackupTime(iso: string | null): string {
  if (!iso) return "never"

  const date = new Date(iso)

  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })

  const today = new Date()

  const yesterday = new Date()

  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) return `today, ${time}`

  if (date.toDateString() === yesterday.toDateString()) return `yesterday, ${time}`

  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time}`
}
