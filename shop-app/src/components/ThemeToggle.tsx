import { useThemeMode } from "../theme/ThemeModeProvider"

// A sun/moon switch: sky and clouds in light mode, night and stars in dark mode.
export default function ThemeToggle() {
  const { resolved, toggleTheme } = useThemeMode()

  const dark = resolved === "dark"

  return (
    <button
      className="theme-switch"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={toggleTheme}
    >
      <span className="track">
        <i className="star s1" />
        <i className="star s2" />
        <i className="star s3" />
        <i className="cloud c1" />
        <i className="cloud c2" />
        <span className="knob">
          <svg
            className="sun"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
          </svg>
          <svg className="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" />
          </svg>
        </span>
      </span>
    </button>
  )
}
