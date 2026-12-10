import { AppFooter } from "../components/AppFooter";
import { Outlet } from "react-router";
import { Box } from "@mui/material";

function CornerCurve({ bottom = false }: { bottom?: boolean }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: "absolute",
        top: bottom ? "auto" : 0,
        left: bottom ? "auto" : 0,
        right: bottom ? 0 : "auto",
        bottom: bottom ? 0 : "auto",

        width: {
          xs: 155,
          sm: 250,
          md: 360,
        },

        aspectRatio: "420 / 250",
        transform: bottom ? "rotate(180deg)" : "none",
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <svg viewBox="0 0 420 250" width="100%" height="100%" preserveAspectRatio="none">
        <path d="M0 0 H320 C285 80 240 115 155 140 C80 160 30 195 0 250 Z" fill="#FAE2C8" />
        <path d="M0 155 C70 70 125 53 183 65 S305 96 395 0" fill="none" stroke="#D29556" strokeWidth="1.8" />
      </svg>
    </Box>
  );
}

export function PortalLayout() {
  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        bgcolor: "#FFF9F2",
        overflowX: "clip",

        backgroundImage: `
          radial-gradient(
            ellipse 350px 250px at 0% 0%,
            #FFF0DE 0%,
            transparent 80%
          ),
          radial-gradient(
            ellipse 320px 240px at 100% 100%,
            #FFF0DE 0%,
            transparent 80%
          )
        `,
      }}
    >
      <CornerCurve />
      <CornerCurve bottom />
      <Box component="main" sx={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", minWidth: 0, }}>
        <Outlet />
      </Box>
      <Box sx={{ position: "relative", zIndex: 1, flexShrink: 0, mt: "auto", }}>
        <AppFooter />
      </Box>
    </Box>
  );
}