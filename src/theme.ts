import { createTheme } from "@mui/material/styles"

// Ripple design tokens. Keep these in sync with the CSS variables in index.css.
const ink = "#0b1020"
const line = "#e6e6e1"
const accent = "#22d3ee"
const accentStrong = "#0e7490"
const accentSoft = "#e0f7fb"

const fontStack =
  '"Inter Tight", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'

const theme = createTheme({
  palette: {
    // Primary actions are cyan with dark ink text (readable on both).
    primary: { main: accent, dark: "#06b6d4", contrastText: ink },
    secondary: { main: ink },
    text: { primary: ink, secondary: "#5b6275" },
    background: { default: "#f7f7f5", paper: "#ffffff" },
    divider: line,
    success: { main: "#166534" },
    error: { main: "#b91c1c" },
    warning: { main: "#b45309" },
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
        // 48px minimum height keeps buttons easy to hit on a tablet.
        root: { minHeight: 48, paddingInline: 18, borderRadius: 12 },
        outlined: {
          color: ink,
          borderColor: "#d5d5ce",
          backgroundColor: "#ffffff",
          "&:hover": { borderColor: ink, backgroundColor: "#f3f3f0" },
        },
        text: { color: accentStrong },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: "#ffffff",
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: ink,
            borderWidth: 2,
          },
        },
      },
    },

    MuiInputLabel: {
      styleOverrides: { root: { "&.Mui-focused": { color: ink } } },
    },

    MuiToggleButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          paddingInline: 16,
          fontFamily: fontStack,
          fontSize: 13,
          textTransform: "none",
          color: "#5b6275",
          "&.Mui-selected": { backgroundColor: ink, color: "#ffffff" },
          "&.Mui-selected:hover": { backgroundColor: "#1a2240" },
        },
      },
    },

    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },

    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 999, backgroundColor: accentSoft, color: ink },
      },
    },
  },
})

export default theme
