// Run a theme change with a wavy "water rising" reveal (View Transitions API).
// Falls back to an instant change when the browser or the person prefers no motion.
//
// Only the old page becomes a picture, and the water wipes it away. The new page stays
// the real one underneath: a page that is a picture ignores every tap.

let running = false

// The part of the old page that is still dry: everything above a wavy line that climbs
// from below the screen to above it.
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

    frames.push(`polygon(${edge.join(", ")}, 100% 0%, 0% 0%)`)
  }

  return frames
}

export async function withWave(update: () => void): Promise<void> {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const start = (document as Document & {
    startViewTransition?: (callback: () => void) => {
      ready: Promise<void>
      finished: Promise<void>
    }
  }).startViewTransition

  if (running) return

  if (!start || reduce) {
    update()

    return
  }

  running = true

  const root = document.documentElement

  let wave: Animation | undefined

  try {
    const transition = start.call(document, () => {
      root.style.setProperty("view-transition-name", "none")

      update()
    })

    await transition.ready

    wave = root.animate(
      { clipPath: waveFrames() },
      {
        duration: 1100,
        easing: "cubic-bezier(.45,.05,.35,1)",
        // Keep the old page hidden until the browser has removed it.
        fill: "forwards",
        pseudoElement: "::view-transition-old(root)",
      },
    )

    await transition.finished
  } catch {
    // The theme was already applied; nothing else to do.
  } finally {
    wave?.cancel()

    root.style.removeProperty("view-transition-name")

    running = false
  }
}
