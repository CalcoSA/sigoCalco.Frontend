import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import CoffeeIcon from "@mui/icons-material/Coffee";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { clearSession } from "../../services/authSession";

import type {
  IntranetAccessRequest,
} from "../../models/auth.model";

import axios from "axios";

function readSsoRequest(): IntranetAccessRequest {
  const params = new URLSearchParams(
    window.location.hash.substring(1)
  );

  const userLogin =
    params.get("userLogin")?.trim();

  const timestamp = params.get("ts");

  const sig = params.get("sig")?.trim();

  const ts = Number(timestamp);

  if (
    !userLogin ||
    !timestamp ||
    !Number.isSafeInteger(ts) ||
    ts <= 0 ||
    !sig ||
    !/^[a-fA-F0-9]{64}$/.test(sig)
  ) {
    throw new Error(
      "La solicitud de acceso desde la intranet no es válida."
    );
  }

  return {
    userLogin,
    ts,
    sig,
  };
}

export function SsoPage() {
  const navigate = useNavigate();

  const {
    intranetAccess,
    isAuthenticated,
  } = useAuth();

  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  const requestRef =
    useRef<Promise<void> | null>(null);

  useEffect(() => {
    let active = true;

    if (!requestRef.current) {
      requestRef.current = (async () => {
        let request: IntranetAccessRequest;

        try {
          request = readSsoRequest();
        } finally {
          window.history.replaceState(
            window.history.state,
            "",
            window.location.pathname
          );
        }

        clearSession();

        await intranetAccess(request);
      })();
    }

    void requestRef.current
      .then(() => {
        if (active) {
          setCompleted(true);
        }
      })
      .catch((exception: unknown) => {
        if (!active) {
          return;
        }

        if (
          axios.isAxiosError(exception) &&
          exception.response?.status === 401
        ) {
          setError(
            "El acceso desde la intranet no es válido, ha expirado o no tienes permisos."
          );

          return;
        }

        setError(
          "No fue posible validar tu sesión. Regresa a la intranet e intenta nuevamente."
        );
      });

    return () => {
      active = false;
    };
  }, [intranetAccess]);

  useEffect(() => {
    if (completed && isAuthenticated) {
      navigate("/inicio", {
        replace: true,
      });
    }
  }, [completed, isAuthenticated, navigate]);

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        p: 2,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 420,
          borderRadius: 4,
          overflow: "hidden",
          border: 1,
          borderColor: "divider",
        }}
      >
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            textAlign: "center",
            py: 5,
            px: 3,
          }}
        >
          <CoffeeIcon
            sx={{
              fontSize: 48,
              mb: 1,
            }}
          />

          <Typography
            variant="h5"
            sx={{ fontWeight: 700 }}
            >
            Sigo Calco SA
          </Typography>

          <Typography
            variant="body2"
            sx={{ mt: 1 }}
          >
            Acceso desde la intranet
          </Typography>
        </Box>

        <Stack
  spacing={3}
  sx={{
    alignItems: "center",
    p: 4,
    textAlign: "center",
  }}
>
          {error ? (
            <>
              <Alert
                severity="error"
                sx={{ width: "100%" }}
              >
                {error}
              </Alert>

              <Button
                variant="contained"
                fullWidth
                onClick={() =>
                  navigate("/", {
                    replace: true,
                  })
                }
              >
                Ir al inicio de sesión
              </Button>
            </>
          ) : (
            <>
              <CircularProgress />

              <Typography variant="h6">
                Validando tu sesión
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
              >
                Estamos verificando tu acceso
                desde la intranet.
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
              >
                No necesitas ingresar nuevamente
                tus credenciales.
              </Typography>
            </>
          )}
        </Stack>
      </Paper>
    </Box>
  );
}