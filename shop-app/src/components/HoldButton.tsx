import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { Button } from "@mui/material"

export const HOLD_MS = 1000

const isPressKey = ({ key }: KeyboardEvent) => key === "Enter" || key === " "

// A button for things that cannot be undone. It fills up while it is held and only
// then answers, so one wrong tap does nothing. Letting go or sliding off empties it.
export default function HoldButton({
  onConfirm,
  onTooShort,
  children,
}: {
  onConfirm: () => void
  onTooShort: () => void
  children: ReactNode
}) {
  const [holding, setHolding] = useState(false)

  const timer = useRef<number | undefined>(undefined)

  // True from the start of a press until its click, which must not count as an answer.
  const pressed = useRef(false)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function start() {
    window.clearTimeout(timer.current)

    setHolding(true)

    timer.current = window.setTimeout(() => {
      timer.current = undefined

      onConfirm()
    }, HOLD_MS)
  }

  function stop() {
    // Nothing was being held, or it was held long enough.
    if (timer.current === undefined) return

    window.clearTimeout(timer.current)

    timer.current = undefined

    setHolding(false)

    onTooShort()
  }

  return (
    <Button
      variant="contained"
      color="error"
      disableRipple
      className={`hold-button ${holding ? "holding" : ""}`}
      style={{ "--hold": `${HOLD_MS}ms` } as React.CSSProperties}
      // Not darker under the mouse, so the fill stays easy to see.
      sx={{ flex: 1, "&:hover": { backgroundColor: "error.main" } }}
      onPointerDown={(event) => {
        if (event.button !== 0) return

        // A finger belongs to what it first touched, here often the label, even after it
        // slides away. Let go of it, so that sliding off the button is noticed.
        const touched = event.target as Element

        if (touched.hasPointerCapture(event.pointerId)) {
          touched.releasePointerCapture(event.pointerId)
        }

        pressed.current = true

        start()
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isPressKey(event)) return

        event.preventDefault()

        if (!event.repeat) start()
      }}
      onKeyUp={(event) => {
        if (!isPressKey(event)) return

        event.preventDefault()

        stop()
      }}
      onBlur={stop}
      onClick={(event) => {
        // A screen reader clicks without pressing and cannot hold, so its click counts.
        if (!pressed.current || event.detail === 0) onConfirm()

        pressed.current = false
      }}
    >
      <span>{children}</span>
    </Button>
  )
}
