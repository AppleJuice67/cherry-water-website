import { useEffect, useState } from "react"

import { dateKey } from "../db/seed"

// Today's date (YYYY-MM-DD) on this device. It keeps itself up to date, so a tablet
// that is left on overnight does not still think it is yesterday.
export function useToday(): string {
  const [today, setToday] = useState(() => dateKey(new Date()))

  useEffect(() => {
    // Setting the same date again does nothing, so this is cheap to repeat.
    const check = () => setToday(dateKey(new Date()))

    const timer = window.setInterval(check, 60_000)

    document.addEventListener("visibilitychange", check)

    window.addEventListener("focus", check)

    return () => {
      window.clearInterval(timer)

      document.removeEventListener("visibilitychange", check)

      window.removeEventListener("focus", check)
    }
  }, [])

  return today
}
