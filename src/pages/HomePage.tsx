import { Alert, Box, Button, Card, CardActionArea, Container, Typography, } from "@mui/material";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import { modules } from "../config/modules.config";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router";

function WelcomeRays({ right = false }: { right?: boolean }) {
  return (
    <Box aria-hidden="true" sx={{ width: { sm: 35, md: 45, }, flexShrink: 0, transform: right ? "rotate(180deg)" : "none", display: { xs: "none", sm: "block", },}}>
      <svg viewBox="0 0 42 58" width="100%">
        <path d="M6 29 L27 29 M12 7 L30 19 M12 51 L30 39" fill="none" stroke="#F0A01D" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </Box>
  );
}

export function HomePage() {
  const { user, hasPermission, logout } = useAuth();

  const allowedModules = modules.filter((module) =>
    hasPermission(module.path)
  );

  const tabletColumns = Math.min(allowedModules.length, 2);
  const desktopColumns = Math.min(allowedModules.length, 4);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, px: { xs: 2, sm: 3, lg: 4, }, pt: { xs: 2, md: 1.5, }, pb: { xs: 3, md: 1, },}}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "flex-end", minHeight: 52, flexShrink: 0, position: "relative", zIndex: 2, }}>
        <Button variant="outlined" color="primary" startIcon={<LogoutOutlinedIcon />} onClick={() => void handleLogout()} sx={{ bgcolor: "#FFF9F2", borderRadius: 3, fontWeight: 700, fontSize: 13, px: 2, py: 0.8, "&:hover": { bgcolor: "#F7E8D8", },}}>
          Cerrar sesión
        </Button>
      </Box>
      <Box sx={{ textAlign: "center", flexShrink: 0, mt: { xs: 2, md: 0, }, mb: { xs: 2, lg: 1, },}}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: { sm: 1, md: 2, },}}>
          <WelcomeRays />
          <Typography component="h1" sx={{ color: "#4B2E1F", fontWeight: 900, lineHeight: 1.1, letterSpacing: "-1px", fontSize: { xs: "2.6rem", sm: "3.3rem", md: "3.7rem", lg: "4.1rem", },}}>
            ¡Bienvenido!
          </Typography>
          <WelcomeRays right />
        </Box>
        <Typography sx={{ mt: 1, fontSize: { xs: 11, md: 12, }, color: "text.secondary", fontWeight: 500, }}>
          {user?.userName}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minWidth: 0, py: { xs: 3, sm: 2, lg: 1, },}}>
        {allowedModules.length > 0 ? (
          <Box
            sx={{
              width: "100%",
              display: "grid",
              justifyContent: "center",
              justifyItems: "center",

              gridTemplateColumns: {
                xs: "minmax(0, 280px)",
                sm: `repeat(${tabletColumns}, minmax(0, 250px))`,
                lg: `repeat(${desktopColumns}, minmax(0, clamp(160px, calc(82dvh - 220px), 250px)))`,
              },

              gap: {
                xs: 3,
                sm: 2.5,
                lg: 2.5,
              },
            }}
          >
            {allowedModules.map((module) => (
              <Card
                key={module.key}
                sx={{
                  width: "100%",
                  aspectRatio: "1670 / 2009",
                  borderRadius: "28px",
                  overflow: "hidden",
                  border: "1px solid #EAD9C9",
                  bgcolor: "#FFF8EF",
                  boxShadow: "0 8px 20px rgba(75,46,31,0.13)",
                  transition: "transform 0.3s ease, box-shadow 0.3s ease",

                  "&:hover": {
                    transform: "translateY(-6px)",
                    boxShadow: "0 16px 28px rgba(75,46,31,0.22)",
                  },

                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",

                    "&:hover": {
                      transform: "none",
                    },
                  },
                }}
              >
                <CardActionArea component={Link} to={module.path} aria-label={`Ingresar a ${module.title}`} sx={{ width: "100%", height: "100%", display: "block", borderRadius: "28px", overflow: "hidden", }}>
                  <Box component="img" src={module.image} alt={module.title} sx={{ display: "block", width: "100%", height: "100%", objectFit: "contain", }} />
                </CardActionArea>
              </Card>
            ))}
          </Box>
        ) : (
          <Alert severity="info" sx={{ maxWidth: 600, width: "100%", }}>
            No tienes módulos habilitados. Contacta al administrador del sistema.
          </Alert>
        )}
      </Box>
    </Container>
  );
}