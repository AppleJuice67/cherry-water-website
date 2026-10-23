import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: { main: "#2563eb" },
    text: { primary: "#152c4b", secondary: "#718096" },
    background: { default: "#f5f7fa", paper: "#ffffff" },
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    button: {
      fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontWeight: 600,
      textTransform: "none",
    },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 42, paddingInline: 16 },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          minHeight: 40,
          paddingInline: 14,
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          fontSize: 12,
          textTransform: "none",
          "&.Mui-selected": {
            backgroundColor: "#edf4ff",
            color: "#2563eb",
          },
          "&.Mui-selected:hover": {
            backgroundColor: "#e2edff",
          },
        },
      },
    },
  },
});

export default theme;
