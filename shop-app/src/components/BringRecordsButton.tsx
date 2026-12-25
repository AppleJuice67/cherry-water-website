import { useRef } from "react"

import { importBackup, isEmpty } from "../db/service"
import { useConfirm } from "./ConfirmProvider"

// Choose a backup file and open its records in this app.
export default function BringRecordsButton({
  onError,
}: {
  onError: (message: string) => void
}) {
  const confirm = useConfirm()

  const fileInput = useRef<HTMLInputElement>(null)

  async function open(file: File) {
    onError("")

    try {
      // Something may have been entered since the button appeared.
      if (
        !(await isEmpty()) &&
        !(await confirm({
          title: "Replace your records?",
          message:
            "You have already entered some records here. The backup file replaces everything on this device.",
          confirmLabel: "Use the backup file",
          cancelLabel: "Keep my records",
          tone: "warning",
        }))
      )
        return

      await importBackup(await file.text())

      window.location.reload()
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "Could not open that file.")
    }
  }

  return (
    <>
      <button className="primary" onClick={() => fileInput.current?.click()}>
        Bring in my records
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]

          event.target.value = ""

          if (file) void open(file)
        }}
      />
    </>
  )
}
