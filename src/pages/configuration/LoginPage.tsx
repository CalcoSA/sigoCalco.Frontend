import { Alert, Box, Button, CircularProgress, InputAdornment, Paper, Stack, TextField, Typography, } from "@mui/material";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { getErrorMessage } from "../../services/errorService";
import { useAuth } from "../../context/AuthContext";
import CoffeeIcon from "@mui/icons-material/Coffee";
import { useNavigate } from "react-router";
import type { SubmitEvent } from "react";
import { useState } from "react";

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanUsername = username.trim();

    if (!cleanUsername) {
      setError("El usuario es obligatorio.");
      return;
    }

    if (!password) {
      setError("La contraseña es obligatoria.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await login({
        username: cleanUsername,
        password,
      });

      navigate("/inicio", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#FFFDF8", display: "grid", placeItems: "center", px: 2, py: 4, }}>
      <Paper elevation={0} sx={{ width: "100%", maxWidth: 460, border: "1px solid #E0CDBB", borderRadius: 4, overflow: "hidden", }}>
        <Box sx={{ bgcolor: "#4B2E1F", color: "#F7E8D8", px: 4, py: 4, textAlign: "center", }}>
          <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: 110, height: 110, objectFit: "contain", mb: 2, }} />
          <Stack direction="row" spacing={1.2} sx={{ justifyContent: "center", alignItems: "center", }}>
            <CoffeeIcon sx={{ fontSize: 32 }} />
            <Typography sx={{ fontSize: 24, fontWeight: 800, }}>
              Sigo Calco SA
            </Typography>
          </Stack>
          <Typography sx={{ mt: 1, fontSize: 14, color: "#EAD9C9", }}>
            Inicia sesión con tu usuario de intranet.
          </Typography>
        </Box>
        <Box component="form" onSubmit={handleLogin} noValidate>
          <Stack spacing={2.5} sx={{ px: 4, py: 4, }}>
            {error && ( <Alert severity="warning"> {error} </Alert> )}
            <TextField
              label="Usuario"
              value={username}
              disabled={loading}
              autoFocus
              autoComplete="username"
              onChange={(event) =>
                setUsername(event.target.value)
              }
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonOutlineOutlinedIcon sx={{ color: "#8B6A55" }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <TextField
              label="Contraseña"
              type="password"
              value={password}
              disabled={loading}
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockOutlinedIcon sx={{ color: "#8B6A55" }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={18} sx={{ color: "#FFFFFF" }} />
                ) : (
                  <LoginOutlinedIcon />
                )
              }
              sx={{
                bgcolor: "#4B2E1F",
                color: "#FFFFFF",
                height: 48,
                fontWeight: 700,
                "&:hover": {
                  bgcolor: "#3A2318",
                },
              }}
            >
              {loading ? "Ingresando..." : "Iniciar sesión"}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}