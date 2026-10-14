import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: { main: "#2563eb" },
    text: { primary: "#152c4b", secondary: "#718096" },
    background: { default: "#f5f7fa", paper: "#ffffff" },
  },
  typography: {
    fontFamily: '"Inter:Regular", Inter, sans-serif',
    button: {
      fontFamily: '"Inter:Semi Bold", Inter, sans-serif',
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
  },
});

export default theme;
