// Small animations that answer a tap. Each one only decorates a change that has already
// happened, so the app never waits for an animation and nothing breaks without it.

export const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)"

export function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

// The app's own buttons. MUI buttons already have a ripple.
const TAP_TARGETS = [
  ".product-main",
  ".tile-stepper button",
  ".chip-button",
  ".cash-shortcuts button",
  ".nav-pill",
  ".complete-button",
  ".to-be-paid-button",
  ".backup-button",
  ".quantity-control button",
  ".item-total button",
  ".backup-banner button",
  ".start-banner button",
].join(", ")

// Spread a ripple from the exact spot that was tapped, like a drop landing in water.
// It listens to clicks, so scrolling past a button with a finger never sets it off.
export function startTapRipples(): void {
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) return

      const button = event.target.closest<HTMLElement>(TAP_TARGETS)

      if (!button?.animate) return

      // The ripple is drawn by the button's ::before in index.css.
      const options = { pseudoElement: "::before", easing: "ease-out" }

      if (prefersReducedMotion()) {
        button.animate({ opacity: [0.3, 0] }, { ...options, duration: 200 })

        return
      }

      const box = button.getBoundingClientRect()

      // A click from the keyboard has no position, so it starts in the middle.
      const fromKeyboard = event.detail === 0

      const x = fromKeyboard ? box.width / 2 : event.clientX - box.left

      const y = fromKeyboard ? box.height / 2 : event.clientY - box.top

      const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))

      button.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
          opacity: [0.5, 0],
        },
        { ...options, duration: 480 },
      )
    },
    { capture: true },
  )
}

// Glide the highlight from the last button to the new one. The highlight is the new
// button's ::after, so it only has to start where the old one was.
export function glideHighlight(
  from: HTMLElement | null | undefined,
  to: HTMLElement | null | undefined,
): void {
  if (!from || !to?.animate || prefersReducedMotion()) return

  to.animate(
    {
      transform: [
        `translateX(${from.offsetLeft - to.offsetLeft}px) scaleX(${from.offsetWidth / to.offsetWidth})`,
        "none",
      ],
    },
    { duration: 340, easing: EASE_OUT, pseudoElement: "::after" },
  )
}

const MAX_DROPS = 4

let dropsInAir = 0

// Send a drop of water from a product to the order, to show where the tap went.
export function flyDrop(from: Element, to: Element | null): void {
  if (!to || !document.body.animate || prefersReducedMotion()) return

  const start = from.getBoundingClientRect()

  const end = to.getBoundingClientRect()

  // On a phone the order is further down the page. Skip a flight nobody can see.
  if (end.bottom < 0 || end.top > window.innerHeight || dropsInAir >= MAX_DROPS) return

  const x0 = start.left + start.width / 2

  const y0 = start.top + start.height / 2

  const x2 = end.left + Math.min(end.width / 2, 60)

  const y2 = end.top + end.height / 2

  // The top of the curve that the drop follows.
  const x1 = (x0 + x2) / 2

  const y1 = Math.min(y0, y2) - 70

  const frames: Keyframe[] = []

  for (let step = 0; step <= 16; step++) {
    const t = step / 16

    const u = 1 - t

    const x = u * u * x0 + 2 * u * t * x1 + t * t * x2

    const y = u * u * y0 + 2 * u * t * y1 + t * t * y2

    // Turn the drop so that its pointed end trails behind.
    const angle =
      (Math.atan2(u * (y1 - y0) + t * (y2 - y1), u * (x1 - x0) + t * (x2 - x1)) * 180) /
        Math.PI +
      225

    const scale = 0.6 + 0.7 * Math.sin(Math.PI * Math.min(t + 0.15, 1))

    frames.push({ transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})` })
  }

  const drop = document.createElement("span")

  drop.className = "fly-drop"

  drop.setAttribute("aria-hidden", "true")

  document.body.append(drop)

  dropsInAir++

  const flight = drop.animate(frames, {
    duration: 420,
    easing: "cubic-bezier(0.45, 0, 0.55, 1)",
  })

  const land = () => {
    dropsInAir--

    drop.remove()

    popElement(to)
  }

  flight.onfinish = land

  flight.oncancel = land
}

// A quick swell, for something that has just changed.
export function popElement(element: Element | null): void {
  if (!element?.animate || prefersReducedMotion()) return

  element.animate(
    { transform: ["scale(1)", "scale(1.12)", "scale(1)"] },
    { duration: 260, easing: "ease-out" },
  )
}

// Tint something for a moment and let the colour fade away.
export function flashElement(element: Element | null, color: string): void {
  element?.animate?.(
    { backgroundColor: [color, color, "transparent"], offset: [0, 0.35, 1] },
    { duration: 1100, easing: "ease-out" },
  )
}
