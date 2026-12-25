import { createTheme } from "@mui/material/styles"

const fontStack =
  '"Inter Tight", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'

export function buildTheme(mode: "light" | "dark") {
  const dark = mode === "dark"
  const ink = dark ? "#e8ecf4" : "#0b1020"
  const line = dark ? "#222c45" : "#e6e6e1"
  const accent = "#22d3ee"
  const accentStrong = dark ? "#67e8f9" : "#0e7490"
  const accentSoft = dark ? "#12303a" : "#e0f7fb"

  return createTheme({
    palette: {
      mode,
      primary: {
        main: accent,
        dark: "#06b6d4",
        contrastText: "#0b1020",
      },
      secondary: { main: ink },
      text: {
        primary: ink,
        secondary: dark ? "#9aa6bf" : "#5b6275",
      },
      background: {
        default: dark ? "#0a0f1e" : "#f7f7f5",
        paper: dark ? "#121a2e" : "#ffffff",
      },
      divider: line,
      success: { main: dark ? "#86efac" : "#166534" },
      error: { main: dark ? "#fca5a5" : "#b91c1c" },
      warning: { main: dark ? "#fcd34d" : "#b45309" },
    },

    typography: {
      fontFamily: fontStack,
      h1: { fontFamily: '"Space Grotesk", ' + fontStack, fontWeight: 700 },
      h2: { fontFamily: '"Space Grotesk", ' + fontStack, fontWeight: 700 },
      button: { fontFamily: fontStack, fontWeight: 700, textTransform: "none" },
    },

    shape: { borderRadius: 12 },

    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { minHeight: 48, paddingInline: 18, borderRadius: 12 },
          outlined: {
            color: "var(--ink)",
            borderColor: dark ? "var(--line)" : "#d5d5ce",
            backgroundColor: "var(--card)",
            "&:hover": {
              borderColor: "var(--ink)",
              backgroundColor: "var(--surface-2)",
            },
          },
          text: { color: accentStrong },
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundColor: "var(--card)",
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: "var(--ink)",
              borderWidth: 2,
            },
          },
        },
      },

      MuiInputLabel: {
        styleOverrides: {
          root: { "&.Mui-focused": { color: "var(--ink)" } },
        },
      },

      MuiToggleButton: {
        styleOverrides: {
          root: {
            minHeight: 44,
            paddingInline: 16,
            fontFamily: fontStack,
            fontSize: 13,
            textTransform: "none",
            color: "var(--muted)",
            transition: "color 0.2s ease",
            // The highlight sits behind every label, so it can glide between buttons.
            "&.Mui-selected, &.Mui-selected:hover": {
              backgroundColor: "transparent",
              color: "var(--inverse-text)",
            },
            "&.Mui-selected::after": {
              position: "absolute",
              inset: -1,
              zIndex: -1,
              borderRadius: "inherit",
              backgroundColor: "var(--inverse-bg)",
              transformOrigin: "left",
              content: '""',
            },
            "&.Mui-selected:hover::after": {
              backgroundColor: dark ? "#0ea5b7" : "#1a2240",
            },
          },
        },
      },

      MuiToggleButtonGroup: {
        styleOverrides: { root: { isolation: "isolate", overflow: "hidden" } },
      },

      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },

      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            backgroundColor: "var(--accent-soft)",
            color: "var(--ink)",
          },
        },
      },
    },
  })
}
