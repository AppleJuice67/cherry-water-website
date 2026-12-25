import { useRef } from "react"

import { ToggleButtonGroup, type ToggleButtonGroupProps } from "@mui/material"

import { glideHighlight } from "../motion/motion"
import { useOnChange } from "../motion/useMotion"

// Toggle buttons whose highlight glides to the chosen one, like the main menu's.
export default function GlidingToggleGroup(props: ToggleButtonGroupProps) {
  const ref = useRef<HTMLDivElement>(null)

  useOnChange(props.value, (previous) => {
    const [from, to] = [previous, props.value].map((value) =>
      ref.current?.querySelector<HTMLElement>(`button[value="${value}"]`),
    )

    glideHighlight(from, to)
  })

  return <ToggleButtonGroup {...props} ref={ref} />
}
