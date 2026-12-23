// Run a theme change with a wavy "water rising" reveal (View Transitions API).
// Falls back to an instant change when the browser or the person prefers no motion.

let running = false

// Build the shape of the water: a wavy line climbing from below the screen to above it.
function waveFrames(): string[] {
  const steps = 48

  const points = 28

  const frames: string[] = []

  for (let i = 0; i <= steps; i++) {
    const p = i / steps

    const base = 106 - p * 120

    const height = 7 * Math.sin(Math.PI * p)

    const phase = p * Math.PI * 6

    const edge: string[] = []

    for (let k = 0; k <= points; k++) {
      const x = (k / points) * 100

      const y = base + height * Math.sin((k / points) * Math.PI * 3 + phase)

      edge.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`)
    }

    frames.push(`polygon(${edge.join(", ")}, 100% 100%, 0% 100%)`)
  }

  return frames
}

export async function withWave(update: () => void): Promise<void> {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const start = (document as Document & {
    startViewTransition?: (callback: () => void) => { ready: Promise<void> }
  }).startViewTransition

  // A second change while the water is still rising is applied right away.
  if (running || !start || reduce) {
    update()

    return
  }

  running = true

  try {
    const transition = start.call(document, update)

    await transition.ready

    document.documentElement.animate(
      { clipPath: waveFrames() },
      {
        duration: 1100,
        easing: "cubic-bezier(.45,.05,.35,1)",
        pseudoElement: "::view-transition-new(root)",
      },
    )

    await new Promise((resolve) => window.setTimeout(resolve, 1100))
  } catch {
    // The theme was already applied; nothing else to do.
  } finally {
    running = false
  }
}
