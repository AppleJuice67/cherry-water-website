import { useCountUp } from "../hooks/useCountUp"

// A number that counts to its new value. It is its own component so that only this
// text is redrawn on every frame, and not the whole page around it.
export default function CountUp({
  value,
  format,
  duration,
}: {
  value: number
  format: (value: number) => string
  duration?: number
}) {
  return <>{format(useCountUp(value, duration))}</>
}
