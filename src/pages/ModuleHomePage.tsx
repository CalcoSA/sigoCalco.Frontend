import { Box, Container, Typography, } from "@mui/material";

interface ModuleHomePageProps {
  title: string;
}

export function ModuleHomePage({title,}: ModuleHomePageProps) {
  return (
    <Container maxWidth="xl">
      <Box sx={{ bgcolor: "background.paper", border: "1px solid #E0CDBB", borderRadius: 3, p: { xs: 3, md: 5, },}}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: "primary.main", }}>
          {title}
        </Typography>
        <Typography sx={{ mt: 2, color: "text.secondary", }}>
          Selecciona una opción del menú para acceder a las funcionalidades de este módulo.
        </Typography>
      </Box>
    </Container>
  );
}