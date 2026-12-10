import { Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, Typography, } from "@mui/material";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import DoneOutlinedIcon from "@mui/icons-material/DoneOutlined";

export type ResponseModalType =
  | "success"
  | "error"
  | "warning"
  | "info";

export interface ResponseModalData {
  type: ResponseModalType;
  title: string;
  message: string;
  buttonText?: string;
  confirmText?: string;
  confirmTone?: "primary" | "danger";
}

interface ResponseModalProps {
  data: ResponseModalData | null;
  onClose: () => void;
  onConfirm?: () => void;
  confirmLoading?: boolean;
}

const modalConfig = {
  success: {
    icon: <DoneOutlinedIcon />,
    color: "#2E7D32",
    bgColor: "#E8F5E9",
  },
  error: {
    icon: <CloseOutlinedIcon />,
    color: "#C62828",
    bgColor: "#FFEBEE",
  },
  warning: {
    icon: <WarningAmberOutlinedIcon />,
    color: "#ED6C02",
    bgColor: "#FFF4E5",
  },
  info: {
    icon: <InfoOutlinedIcon />,
    color: "#0288D1",
    bgColor: "#E5F6FD",
  },
};

export function ResponseModal({ data, onClose, onConfirm, confirmLoading = false, }: ResponseModalProps) {
  const config = modalConfig[data?.type ?? "info"];
  const isConfirmation = Boolean(onConfirm);

  return (
    <Dialog open={data !== null} onClose={ confirmLoading ? undefined : onClose } fullWidth maxWidth="xs" aria-labelledby="response-modal-title" aria-describedby="response-modal-message" slotProps={{ paper: { sx: { bgcolor: "#FFFDF8", borderRadius: 3, mx: { xs: 2, sm: "auto" },},},}}>
      <DialogContent sx={{ pt: 4, pb: 2, px: { xs: 3, sm: 4 }, textAlign: "center", }}>
        <Box aria-hidden="true" sx={{ width: 72, height: 72, borderRadius: "50%", bgcolor: config.bgColor, color: config.color, display: "flex", alignItems: "center", justifyContent: "center", mx: "auto", mb: 2, "& svg": { fontSize: 44, },}}>
          {config.icon}
        </Box>
        <Typography id="response-modal-title" component="h2" sx={{ color: "#4B2E1F", fontSize: { xs: 20, sm: 22 }, fontWeight: 700, mb: 1, }}>
          {data?.title}
        </Typography>
        <Typography id="response-modal-message" sx={{ color: "#6B4A3A", fontSize: { xs: 14, sm: 15 }, lineHeight: 1.6, overflowWrap: "anywhere", }}>
          {data?.message}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 3, sm: 4 }, pb: 3, justifyContent: "center", gap: 1.5, flexWrap: "wrap", }}>
        {isConfirmation ? (
          <>
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              disabled={confirmLoading}
              sx={{
                borderColor: "#8B6A55",
                color: "#4B2E1F",
                textTransform: "none",
                borderRadius: 2,
                fontWeight: 600,
                minWidth: 120,
                "&:hover": {
                  borderColor: "#4B2E1F",
                  bgcolor: "#F7E8D8",
                },
              }}
            >
              {data?.buttonText ?? "Cancelar"}
            </Button>
            <Button
              type="button"
              variant="contained"
              onClick={onConfirm}
              disabled={confirmLoading}
              startIcon={
                confirmLoading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : undefined
              }
              sx={{
                bgcolor:
                  data?.confirmTone === "primary"
                    ? "#4B2E1F"
                    : "#C62828",
                color: "#FFFFFF",
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 600,
                "&:hover": {
                  bgcolor:
                    data?.confirmTone === "primary"
                      ? "#3A2318"
                      : "#A51F1F",
                },
              }}
            >
              {confirmLoading ? "Procesando..." : data?.confirmText ?? "Confirmar"}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="contained"
            onClick={onClose}
            disabled={confirmLoading}
            sx={{
              bgcolor: "#4B2E1F",
              color: "#FFFFFF",
              textTransform: "none",
              fontWeight: 600,
              minWidth: 130,
              "&:hover": {
                bgcolor: "#3A2318",
              },
            }}
          >
            {data?.buttonText ?? "Aceptar"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}