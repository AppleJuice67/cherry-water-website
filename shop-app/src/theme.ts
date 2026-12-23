import { createTheme } from "@mui/material/styles"

const fontStack =
  '"Inter Tight", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'

export function buildTheme(mode: "light" | "dark") {
  const dark = mode === "dark"
  const ink = dark ? "#e8ecf4" : "#0b1020"
  const line = dark ? "#222c45" : "#e6e6e1"
  const accent = "#22d3ee"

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
      button: { fontFamily: fontStack, fontWeight: 700, textTransform: "none" },
    },

    shape: { borderRadius: 12 },

    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minHeight: 48,
            paddingInline: 18,
            borderRadius: 12,
            variants: [
              // Only the filled button is cyan, because it is the main action. Buttons
              // with another colour, such as red for Void, keep that colour.
              {
                props: { variant: "outlined", color: "primary" },
                style: {
                  color: "var(--ink)",
                  borderColor: "var(--ctl-line)",
                  backgroundColor: "var(--card)",
                  "&:hover": {
                    borderColor: "var(--ink)",
                    backgroundColor: "var(--surface-2)",
                  },
                },
              },
              {
                props: { variant: "text", color: "primary" },
                style: {
                  color: "var(--ink)",
                  "&:hover": { backgroundColor: "var(--surface-2)" },
                },
              },
            ],
          },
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
            "&.Mui-selected, &.Mui-selected:hover": {
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-strong)",
              fontWeight: 700,
            },
          },
        },
      },

      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },

      MuiChip: {
        styleOverrides: {
          root: {
            height: 40,
            borderRadius: 999,
            fontSize: 14,
            backgroundColor: "var(--surface-2)",
            color: "var(--ink)",
          },
        },
      },

      MuiTableCell: {
        styleOverrides: {
          root: { borderColor: "var(--line)", fontSize: 14 },
          head: {
            backgroundColor: "var(--surface-2)",
            color: "var(--muted)",
            fontSize: 13,
            fontWeight: 600,
            whiteSpace: "nowrap",
          },
        },
      },

      MuiDialog: {
        styleOverrides: { paper: { borderRadius: 18 } },
      },

      MuiDialogTitle: {
        styleOverrides: { root: { fontSize: 20, fontWeight: 700 } },
      },
    },
  })
}
