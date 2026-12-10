import { Box, Container, Typography, } from "@mui/material";
import { Navigate, useLocation, } from "react-router";
import { useAuth } from "../context/AuthContext";

interface ModuleOptionPageProps {
  modulePath: string;
}

export function ModuleOptionPage({modulePath,}: ModuleOptionPageProps) {
  const location = useLocation();
  const { hasPermission, getModuleOptions, } = useAuth();
  const menuOptions = getModuleOptions(modulePath);
  const currentOption = menuOptions.find((option) => option.pathMenuOption === location.pathname);

  if (!currentOption || !hasPermission(location.pathname)) {
    return (
      <Navigate to={modulePath} replace />
    );
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ bgcolor: "background.paper", border: "1px solid #E0CDBB", borderRadius: 3, p: { xs: 3, md: 5, },}}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: "primary.main", }}>
          {currentOption.nameMenuOption}
        </Typography>
        <Typography sx={{ mt: 2, color: "text.secondary", }}>
          Aquí desarrollaremos las funcionalidades  de esta sección.
        </Typography>
      </Box>
    </Container>
  );
}