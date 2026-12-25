import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Typography,
} from "@mui/material"

import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlineOutlined"

import DeleteOutline from "@mui/icons-material/DeleteOutlined"

import WarningAmberOutlined from "@mui/icons-material/WarningAmberOutlined"

import HoldButton from "./HoldButton"

export type ConfirmOptions = {
  title: string

  // Short explanation shown under the title.
  message?: ReactNode

  // Facts to double-check, shown as label and value rows (customer, amount, ...).
  details?: { label: string; value: string }[]

  confirmLabel?: string

  cancelLabel?: string

  // danger: delete/void (red). success: good action (green). warning: replaces data (amber).
  tone?: "danger" | "success" | "warning"

  // The red button has to be held down. For records that cannot be brought back.
  hold?: boolean
}

type Confirm = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<Confirm | null>(null)

const tones = {
  danger: { background: "var(--danger-bg)", color: "var(--danger-text)", Icon: DeleteOutline },
  success: { background: "var(--ok-bg)", color: "var(--ok-text)", Icon: CheckCircleOutline },
  warning: { background: "var(--warn-bg)", color: "var(--warn-text)", Icon: WarningAmberOutlined },
} as const

// Ask for a yes/no answer with a styled dialog: `if (!(await confirm({...}))) return`.

export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext)

  if (!confirm) throw new Error("useConfirm must be used inside ConfirmProvider.")

  return confirm
}

// Provide the confirmation dialog to the whole app (replaces window.confirm).

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)

  const [options, setOptions] = useState<ConfirmOptions | null>(null)

  // The red button was tapped, not held.
  const [showHoldHint, setShowHoldHint] = useState(false)

  const resolver = useRef<((answer: boolean) => void) | null>(null)

  const confirm = useCallback<Confirm>((next) => {
    // A new question cancels any question that was still open.
    resolver.current?.(false)

    return new Promise<boolean>((resolve) => {
      resolver.current = resolve

      setOptions(next)

      setShowHoldHint(false)

      setOpen(true)
    })
  }, [])

  // Close the dialog and send the answer back to whoever asked.
  function answer(result: boolean) {
    resolver.current?.(result)

    resolver.current = null

    setOpen(false)
  }

  const tone = tones[options?.tone ?? "danger"]

  const confirmColor =
    options?.tone === "success" ? "success" : options?.tone === "warning" ? "warning" : "error"

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog
        open={open}
        onClose={() => answer(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{ paper: { sx: { borderRadius: 4, p: 1 } } }}
        aria-labelledby="confirm-title"
      >
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span
            aria-hidden="true"
            style={{
              display: "grid",
              width: 56,
              height: 56,
              placeItems: "center",
              borderRadius: "50%",
              background: tone.background,
              color: tone.color,
            }}
          >
            <tone.Icon sx={{ fontSize: 30 }} />
          </span>

          <Typography id="confirm-title" component="h2" sx={{ fontSize: 22, fontWeight: 700 }}>
            {options?.title}
          </Typography>

          {options?.message && (
            <Typography sx={{ fontSize: 15, color: "text.secondary" }}>
              {options.message}
            </Typography>
          )}

          {options?.details && options.details.length > 0 && (
            <dl
              style={{
                margin: 0,
                padding: "12px 16px",
                borderRadius: 12,
                background: "var(--surface-2)",
                display: "grid",
                gap: 8,
              }}
            >
              {options.details.map((detail) => (
                <div
                  key={detail.label}
                  style={{ display: "flex", justifyContent: "space-between", gap: 16 }}
                >
                  <dt style={{ color: "var(--muted)", fontSize: 14 }}>{detail.label}</dt>
                  <dd style={{ margin: 0, fontWeight: 700, textAlign: "right" }}>
                    {detail.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {options?.hold && (
            <Typography
              role="status"
              sx={{ minHeight: 21, fontSize: 14, fontWeight: 600, color: "var(--danger-text)" }}
            >
              {showHoldHint && "Keep holding the red button until it is full."}
            </Typography>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button variant="outlined" autoFocus onClick={() => answer(false)} sx={{ flex: 1 }}>
            {options?.cancelLabel ?? "Cancel"}
          </Button>
          {options?.hold ? (
            <HoldButton
              onConfirm={() => answer(true)}
              onTooShort={() => setShowHoldHint(true)}
            >
              {options.confirmLabel}
            </HoldButton>
          ) : (
            <Button
              variant="contained"
              color={confirmColor}
              onClick={() => answer(true)}
              sx={{ flex: 1 }}
            >
              {options?.confirmLabel ?? "Confirm"}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </ConfirmContext.Provider>
  )
}
