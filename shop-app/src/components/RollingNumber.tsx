import { useRoll } from "../motion/useMotion"

// A quantity that rolls up or down when it changes.
export default function RollingNumber({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const ref = useRoll<HTMLElement>(value)

  return (
    <b ref={ref} className={className}>
      {value}
    </b>
  )
}
