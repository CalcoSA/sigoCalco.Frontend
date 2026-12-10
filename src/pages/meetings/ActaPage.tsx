import { Alert, Box, Button, Chip, CircularProgress, Container, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tooltip, Typography, } from "@mui/material";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import type { ActaItem, ActaStatus } from "../../models/acta.model";
import UpdateOutlinedIcon from "@mui/icons-material/UpdateOutlined";
import type { MeetingsPage } from "../../models/pagination.model";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { getErrorMessage } from "../../services/errorService";
import { actaService } from "../../services/actaService";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const outlinedButtonSx = {
  borderColor: "#8B6A55",
  color: "#4B2E1F",
  bgcolor: "#FFFDF8",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 600,

  "&:hover": {
    borderColor: "#4B2E1F",
    bgcolor: "#F7E8D8",
  },
};

const actionButtonSx = {
  ...outlinedButtonSx,
  whiteSpace: "nowrap" as const,
  minHeight: 36,

  "&.Mui-disabled": {
    color: "#A38B7A",
    borderColor: "#DCC9B9",
  },
};

const headerCellSx = {
  bgcolor: "#F7E8D8",
  color: "#4B2E1F",
  fontWeight: 800,
  fontSize: 14,
  py: 2,
  borderBottom: "none",
};

const bodyCellSx = {
  color: "#4B2E1F",
  fontSize: 13,
  py: 2,
  borderBottom: "1px solid #F0E5D9",
};

function formatDocumentDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) {
    return value;
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}

function getStatusLabel(status: ActaStatus): string {
  switch (status) {
    case "BORRADOR":
      return "Borrador";

    case "PUBLICADA":
      return "Publicada";

    case "ANULADA":
      return "Anulada";

    default:
      return status;
  }
}

function getStatusSx(status: ActaStatus) {
  switch (status) {
    case "BORRADOR":
      return {
        bgcolor: "#FFF1DB",
        color: "#9A5B15",
      };

    case "PUBLICADA":
      return {
        bgcolor: "#E8F5E9",
        color: "#2E7D32",
      };

    case "ANULADA":
      return {
        bgcolor: "#FCE8E6",
        color: "#B71C1C",
      };

    default:
      return {
        bgcolor: "#F3F3F3",
        color: "#616161",
      };
  }
}

function ActaActions() {
  return (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: { xs: "flex-start", lg: "flex-end", }, flexWrap: "wrap", gap: 1, }}>
      <Tooltip title="Funcionalidad pendiente">
        <span>
          <Button variant="outlined" size="small" startIcon={<UpdateOutlinedIcon />} disabled sx={actionButtonSx}>
            Editar estado
          </Button>
        </span>
      </Tooltip>
      <Tooltip title="Funcionalidad pendiente">
        <span>
          <Button variant="outlined" size="small" startIcon={<EditOutlinedIcon />} disabled sx={actionButtonSx}>
            Editar acta
          </Button>
        </span>
      </Tooltip>
      <Tooltip title="Funcionalidad pendiente">
        <span>
          <Button variant="outlined" size="small" startIcon={<FileDownloadOutlinedIcon />} disabled sx={actionButtonSx}>
            Descargar PDF
          </Button>
        </span>
      </Tooltip>
    </Box>
  );
}

export function ActaPage() {

  const [pageData, setPageData] = useState<MeetingsPage<ActaItem> | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [take, setTake] = useState(10);

  useEffect(() => {
    let active = true;

    const loadActas = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await actaService.getAll(page, take);

        if (!active) {
          return;
        }

        if (!response.isSuccess || !response.result || !Array.isArray(response.result.items)) {
          throw new Error(response.message || "No fue posible consultar las actas.");
        }

        setPageData(response.result);

      } catch (err) {

        if (active) {
          setError(getErrorMessage(err));
          setPageData(null);
        }

      } finally {

        if (active) {
          setLoading(false);
        }
      }
    };

    void loadActas();

    return () => {
      active = false;
    };

  }, [page, take]);

  const items = pageData?.items ?? [];
  const total = pageData?.totalCount ?? 0;

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
          <AssignmentOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 33 },}} />
          <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: "#4B2E1F", }}>
            Mis actas
          </Typography>
        </Box>
        <Button component={Link} to="/actas/actas/nueva" variant="outlined" startIcon={<NoteAddOutlinedIcon />} sx={{ ...outlinedButtonSx, px: 2.4, minHeight: 44, }}>
          Crear acta
        </Button>
      </Box>
      <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", bgcolor: "#FFFDF8", borderRadius: 3, overflow: "hidden", }}>
        {loading ? (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center", }}>
            <CircularProgress sx={{ color: "#4B2E1F" }} />
          </Box>
        ) : error ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">
              {error}
            </Alert>
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ px: 3, py: 6 }}>
            <Alert severity="info">
              Todavía no tienes actas registradas.
            </Alert>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ display: { xs: "none", lg: "block", },}}>
              <Table sx={{ minWidth: 1050 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={headerCellSx}>
                      Título
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                      Fecha
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                      Estado
                    </TableCell>
                    <TableCell align="right" sx={headerCellSx}>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((acta) => (
                    <TableRow key={acta.actaId} hover>
                      <TableCell sx={bodyCellSx}>
                        <Typography sx={{ fontWeight: 700, fontSize: 13, color: "#4B2E1F", overflowWrap: "anywhere", }}>
                          {acta.title}
                        </Typography>
                      </TableCell>
                      <TableCell sx={bodyCellSx}>
                        {formatDocumentDate(acta.documentDate)}
                      </TableCell>
                      <TableCell sx={bodyCellSx}>
                        <Chip label={getStatusLabel(acta.status)} size="small" sx={{ ...getStatusSx(acta.status), fontWeight: 700, minWidth: 95, borderRadius: 2, }} />
                      </TableCell>
                      <TableCell align="right" sx={bodyCellSx}>
                        <ActaActions />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: { xs: "grid", lg: "none", }, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", }, gap: 2, p: 2, }}>
              {items.map((acta) => (
                <Paper key={acta.actaId} elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 3, bgcolor: "#FFFBF7", p: 2, minWidth: 0, }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 14, color: "#4B2E1F", mb: 2, overflowWrap: "anywhere", }}>
                    {acta.title}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: "#6B4A3A", mb: 1.5, }}>
                    <strong>Fecha:</strong>{" "}
                    {formatDocumentDate(acta.documentDate)}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, }}>
                    <Typography sx={{ fontSize: 12, color: "#6B4A3A", fontWeight: 700, }}>
                      Estado:
                    </Typography>
                    <Chip label={getStatusLabel(acta.status)} size="small" sx={{ ...getStatusSx(acta.status), fontWeight: 700, borderRadius: 2, }} />
                  </Box>
                  <Box sx={{ borderTop: "1px solid #EAD9C9", pt: 2, }}>
                    <ActaActions />
                  </Box>
                </Paper>
              ))}
            </Box>
          </>
        )}
        {!loading && !error && (
          <TablePagination
            component="div"
            count={total}
            page={page - 1}
            rowsPerPage={take}
            rowsPerPageOptions={[ 5, 10, 20, 50, ]}
            onPageChange={(_, newPage) => {
              setPage(newPage + 1);
            }}
            onRowsPerPageChange={(event) => {
              setTake(Number(event.target.value));
              setPage(1);
            }}
            labelRowsPerPage="Filas por página"
            labelDisplayedRows={({ from, to, count, }) => `${from}–${to} de ${count}`}
            sx={{
              borderTop: "1px solid #E0CDBB",
              color: "#4B2E1F",

              "& .MuiTablePagination-toolbar": {
                minHeight: 64,
                px: { xs: 1, sm: 2 },
                display: "flex",
                justifyContent: "flex-end",
                flexWrap: "wrap",
              },

              "& .MuiTablePagination-spacer": {
                display: "none",
              },

              "& .MuiTablePagination-selectLabel": {
                m: 0,
                fontSize: {
                  xs: 11,
                  sm: 13,
                },
              },

              "& .MuiTablePagination-displayedRows": {
                m: 0,
                fontSize: {
                  xs: 11,
                  sm: 13,
                },
              },

              "& .MuiTablePagination-actions": {
                ml: 1,
              },
            }}
          />
        )}
      </Paper>
    </Container>
  );
}