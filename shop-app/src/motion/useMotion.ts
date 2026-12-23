import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"

import { EASE_OUT, prefersReducedMotion } from "./motion"

// Run a small animation when a value changes, but not when it first appears.
export function useOnChange<T>(value: T, onChange: (previous: T) => void): void {
  const previous = useRef(value)

  useLayoutEffect(() => {
    if (previous.current === value) return

    const before = previous.current

    previous.current = value

    onChange(before)
  })
}

// Roll a number into place: up when it grows and down when it shrinks.
export function useRoll<T extends HTMLElement>(value: number): RefObject<T | null> {
  const ref = useRef<T>(null)

  useOnChange(value, (previous) => {
    if (!ref.current?.animate || prefersReducedMotion()) return

    const from = value > previous ? "70%" : "-70%"

    ref.current.animate(
      [
        { transform: `translateY(${from})`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 220, easing: EASE_OUT },
    )
  })

  return ref
}

// False while a list is first shown and true after that, so that only the rows
// added later are pointed out as new.
export function useSettled(ready = true): boolean {
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    if (ready) setSettled(true)
  }, [ready])

  return settled
}
