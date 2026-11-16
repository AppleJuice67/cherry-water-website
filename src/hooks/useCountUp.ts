import { useEffect, useRef, useState } from "react"

// Animate a number from its previous value to the new one in about 250 ms.
export function useCountUp(target: number, duration = 250): number {
  const [value, setValue] = useState(target)

  const fromRef = useRef(target)

  useEffect(() => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (reduce || fromRef.current === target) {
      fromRef.current = target

      setValue(target)

      return
    }

    const from = fromRef.current

    const start = performance.now()

    let frame = 0

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)

      const eased = 1 - Math.pow(1 - progress, 3)

      const current = from + (target - from) * eased

      setValue(current)

      fromRef.current = current

      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}
