import { useEffect, useRef } from "react"

export type DoneOrder = { paid: boolean; change: number }

// Fill the order panel with water for a moment when an order is saved. The message at the
// top of the screen says the same in words, so this is hidden from screen readers. Taps go
// straight through it, and the next order can start right away.
export default function OrderDone({
  order,
  onEnd,
}: {
  order: DoneOrder
  onEnd: () => void
}) {
  const layerRef = useRef<HTMLDivElement>(null)

  const noteRef = useRef<HTMLDivElement>(null)

  // On a phone only part of the panel is on screen, so centre the note in that part.
  // The order lines need a moment to close before the panel has its final height.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const box = layerRef.current?.getBoundingClientRect()

      if (!box || !noteRef.current) return

      const top = Math.max(box.top, 68)

      const bottom = Math.min(box.bottom, window.innerHeight)

      noteRef.current.style.top = `${(top + bottom) / 2 - box.top}px`
    }, 200)

    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div ref={layerRef} className={`order-done ${order.paid ? "" : "owed"}`} aria-hidden="true">
      <div
        className="order-done-water"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) onEnd()
        }}
      >
        <svg viewBox="0 0 800 24" preserveAspectRatio="none">
          <path d="M0 12 Q50 0 100 12 T200 12 T300 12 T400 12 T500 12 T600 12 T700 12 T800 12 V24 H0 Z" />
        </svg>
      </div>
      <div ref={noteRef} className="order-done-note">
        <svg viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="29" />
          <path d="M20 33 L29 42 L45 24" pathLength={1} />
        </svg>
        <strong>{order.paid ? "Order complete" : "Saved as unpaid"}</strong>
        {order.change > 0 && <span>Change ₱{order.change.toFixed(2)}</span>}
      </div>
    </div>
  )
}
