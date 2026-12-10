import { Box, Typography, } from "@mui/material";

export function AppFooter() {
  return (
    <Box component="footer" sx={{ px: 2, py: 2.5, textAlign: "center", position: "relative", zIndex: 1, }}>
      <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 500, fontSize: { xs: 11, sm: 13, },}}>
        © Compañía de Alimentos Colombianos Calco S.A - Todos los derechos reservados
      </Typography>
    </Box>
  );
}