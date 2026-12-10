import { ThemeProvider, CssBaseline, } from "@mui/material";
import { AuthProvider } from "./context/AuthProvider";
import { BrowserRouter } from "react-router";
import { theme } from "./config/theme";
import App from "./App";

import "bootstrap/dist/css/bootstrap.min.css";
import "./index.css";

import ReactDOM from "react-dom/client";
import React from "react";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);