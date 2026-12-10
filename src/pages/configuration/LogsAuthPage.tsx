import { Alert, Box, Chip, CircularProgress, Container, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Tooltip, Typography, } from "@mui/material";
import CleaningServicesOutlinedIcon from "@mui/icons-material/CleaningServicesOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import type { PaginatedResult } from "../../models/pagination.model";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { logAuthService } from "../../services/logAuthService";
import { getErrorMessage } from "../../services/errorService";
import type { Log } from "../../models/log.model";
import { useEffect, useState } from "react";

const DARK = "#4B2E1F";
const BORDER = "#E0CDBB";
const PAPER = "#FFFDF8";

function formatDateTime(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);

  if (!match) return value;

  const [, year, month, day, hour, minute, second = "00",] = match;

  return `${day}/${month}/${year} ${hour}:${minute}:${second}`;
}

function startOfDay(date: string): string | undefined {
  return date ? `${date}T00:00:00` : undefined;
}

function endOfDay(date: string): string | undefined {
  return date ? `${date}T23:59:59.999` : undefined;
}

export function LogsAuthPage() {

  const [pageData, setPageData] = useState<PaginatedResult<Log> | null>(null);

  const [page, setPage] = useState(1);
  const [take, setTake] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);

  const [appliedFrom, setAppliedFrom] = useState("");
  const [filterError, setFilterError] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [listError, setListError] = useState("");
  const [fromInput, setFromInput] = useState("");
  const [toInput, setToInput] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLogs() {
      setLoading(true);
      setListError("");

      try {
        const response = await logAuthService.getAll(page, take, startOfDay(appliedFrom), endOfDay(appliedTo));

        if (!active) return;

        if (!response.isSuccess || !response.result) {
          throw new Error(response.message || "No fue posible consultar los logs.");
        }

        setPageData(response.result);
      } catch (error) {
        if (active) {
          setPageData(null);
          setListError(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadLogs();

    return () => {
      active = false;
    };
  }, [ page, take, appliedFrom, appliedTo, reloadKey, ]);

  const items = pageData?.items ?? [];
  const total = pageData?.total ?? 0;
  const filtersActive = Boolean(appliedFrom || appliedTo);

  const submitSearch = () => {
    if (fromInput && toInput && fromInput > toInput) {
      setFilterError("La fecha inicial no puede ser posterior a la fecha final.");
      return;
    }

    setFilterError("");
    setPage(1);
    setAppliedFrom(fromInput);
    setAppliedTo(toInput);

    if (page === 1 && fromInput === appliedFrom && toInput === appliedTo) {
      setReloadKey((current) => current + 1);
    }
  };

  const clearSearch = () => {
    setFromInput("");
    setToInput("");
    setFilterError("");
    setPage(1);
    setAppliedFrom("");
    setAppliedTo("");

    if (page === 1 && !appliedFrom && !appliedTo) {
      setReloadKey((current) => current + 1);
    }
  };

  const renderAction = (action: string) => (
    <Chip label={action} size="small" sx={{ bgcolor: "#F7E8D8", color: DARK, fontWeight: 700, maxWidth: "100%", "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis", },}} />
  );

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, mb: 3, }}>
        <ReceiptLongOutlinedIcon sx={{ color: DARK, fontSize: { xs: 28, sm: 33 },}} />
        <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: DARK, }}>
          Logs
        </Typography>
      </Box>
      <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); submitSearch(); }} sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", columnGap: 1.2, rowGap: 1.5, mb: 2.5, }}>
        <TextField
          label="Desde"
          type="date"
          size="small"
          value={fromInput}
          onChange={(event) => {
            setFromInput(event.target.value);
            setFilterError("");
          }}
          slotProps={{
            inputLabel: { shrink: true },
          }}
          sx={{
            width: {
              xs: "100%",
              sm: 210,
            },
            "& .MuiOutlinedInput-root": {
              borderRadius: "13px",
            },
          }}
        />
        <TextField
          label="Hasta"
          type="date"
          size="small"
          value={toInput}
          onChange={(event) => {
            setToInput(event.target.value);
            setFilterError("");
          }}
          slotProps={{
            inputLabel: { shrink: true },
          }}
          sx={{
            width: {
              xs: "100%",
              sm: 210,
            },
            "& .MuiOutlinedInput-root": {
              borderRadius: "13px",
            },
          }}
        />
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, }}>
          <Tooltip title="Buscar" arrow>
            <span>
              <IconButton aria-label="Buscar logs" type="submit" disabled={loading} sx={{ border: "1px solid #8B6A55", color: DARK, bgcolor: PAPER, width: 42, height: 42, "&:hover": { bgcolor: "#F7E8D8", },}}>
                <SearchOutlinedIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Limpiar filtros" arrow>
            <span>
              <IconButton aria-label="Limpiar filtros de logs" type="button" onClick={clearSearch} sx={{ border: "1px solid #8B6A55", color: DARK, bgcolor: PAPER, width: 42, height: 42, "&:hover": { bgcolor: "#F7E8D8", },}}>
                <CleaningServicesOutlinedIcon />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Box>
      {filterError && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
          {filterError}
        </Alert>
      )}
      {listError && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
          {listError}
        </Alert>
      )}
      <Paper elevation={0} sx={{ border: `1px solid ${BORDER}`, bgcolor: PAPER, borderRadius: 3, overflow: "hidden", }}>
        <TableContainer sx={{ display: { xs: "none", md: "block", }, overflowX: "auto", }}>
          <Table sx={{ minWidth: 850 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8", }}>
                {["Acción", "Módulo", "Descripción", "Usuario", "Fecha y hora",].map((heading) => (
                  <TableCell key={heading} sx={{ fontWeight: 800, color: DARK, fontSize: 13, }}>
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && !listError && items.map((item) => (
                  <TableRow key={item.logId} hover>
                    <TableCell>
                      {renderAction(item.action)}
                    </TableCell>
                    <TableCell sx={{ color: DARK, fontWeight: 600, }}>
                      {item.module}
                    </TableCell>
                    <TableCell sx={{ color: "#6B4A3A", overflowWrap: "anywhere", maxWidth: 460, }}>
                      {item.description}
                    </TableCell>
                    <TableCell sx={{ color: DARK, }}>
                      {item.userName}
                    </TableCell>
                    <TableCell sx={{ color: DARK, whiteSpace: "nowrap", }}>
                      {formatDateTime(item.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              }
            </TableBody>
          </Table>
        </TableContainer>
        {!loading && !listError && items.length > 0 && (
            <Box sx={{ display: { xs: "flex", md: "none", }, flexDirection: "column", gap: 1.5, p: 2, }}>
              {items.map((item) => (
                <Box key={item.logId} sx={{ p: 2, minWidth: 0, borderRadius: 2, border: `1px solid ${BORDER}`, bgcolor: PAPER, }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent:"space-between", flexWrap: "wrap", gap: 1, mb: 1.5, }}>
                    {renderAction(item.action)}
                    <Typography sx={{ color: DARK, fontWeight: 700, fontSize: 13, }}>
                      {item.module}
                    </Typography>
                  </Box>
                  <Typography sx={{ color: "#6B4A3A", fontSize: 14, overflowWrap: "anywhere", }}>
                    {item.description}
                  </Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 2, rowGap: 1, mt: 2, }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, }}>
                      <PersonOutlineOutlinedIcon sx={{ color: "#8B6A55", fontSize: 18, }} />
                      <Typography sx={{ color: DARK, fontSize: 12, overflowWrap: "anywhere", }}>
                        {item.userName}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, }}>
                      <CalendarMonthOutlinedIcon sx={{ color: "#8B6A55", fontSize: 18, }} />
                      <Typography sx={{ color: DARK, fontSize: 12, }}>
                        {formatDateTime(item.createdAt)}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              ))}
            </Box>
          )
        }

        {/* =========================================== */}
        {/* ESTADO DE CARGA */}
        {/* =========================================== */}

        {loading && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
              py: 6,
            }}
          >
            <CircularProgress
              size={27}
              sx={{ color: DARK }}
            />

            <Typography
              sx={{
                color: "text.secondary",
              }}
            >
              Consultando logs...
            </Typography>
          </Box>
        )}
        {!loading && !listError && items.length === 0 && (
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 1.5, py: 6, px: 2, }}>
              <InfoOutlinedIcon sx={{ color: "#8B6A55", fontSize: 34, }} />
              <Typography sx={{ color: "#6B4A3A", }}>
                {filtersActive ? "No se encontraron logs para el rango de fechas seleccionado." : "No hay logs registrados."}
              </Typography>
            </Box>
          )
        }
        {!loading && !listError && (
          <TablePagination
            component="div"
            count={total}
            page={Math.min(
                page - 1,
                Math.max(0, Math.ceil(total / take) - 1)
            )}
            rowsPerPage={take}
            rowsPerPageOptions={[10, 20, 50]}
            onPageChange={(_event, newPage) => {
                setPage(newPage + 1);
            }}
            onRowsPerPageChange={(event) => {
                setTake(Number(event.target.value));
                setPage(1);
            }}
            labelRowsPerPage="Filas por página"
            labelDisplayedRows={({ from, to, count }) =>
                `${from}–${to} de ${count}`
            }
            sx={{
              borderTop: "1px solid #EAD9C9",
              color: "#4B2E1F",

              "& .MuiTablePagination-toolbar": {
                display: "flex",
                alignItems: "center",
                justifyContent: {
                  xs: "space-between",
                  sm: "flex-end",
                },
                flexWrap: "nowrap",
                minHeight: 56,
                py: 1,
                px: { xs: 1.5, sm: 2 },
              },

              "& .MuiTablePagination-spacer": {
                display: {
                  xs: "none",
                  sm: "block",
                },
              },

              "& .MuiTablePagination-selectLabel": {
                margin: 0,
                lineHeight: "24px",
                fontSize: { xs: 13, sm: 14 },
                whiteSpace: "nowrap",
                flexShrink: 0,
              },

              "& .MuiTablePagination-input": {
                display: "inline-flex",
                alignItems: "center",
                height: 36,
                minWidth: 0,
                ml: { xs: 0, sm: 1 },
                mr: { xs: 0, sm: 1 },
              },

              "& .MuiTablePagination-select": {
                display: "flex",
                alignItems: "center",
                minHeight: "0 !important",
                lineHeight: "24px",
                fontSize: { xs: 13, sm: 14 },
                paddingTop: "0 !important",
                paddingBottom: "0 !important",
                paddingLeft: "4px !important",
                paddingRight: "20px !important",
              },

              "& .MuiTablePagination-selectIcon": {
                right: 0,
              },

              "& .MuiTablePagination-displayedRows": {
                margin: 0,
                lineHeight: "24px",
                fontSize: { xs: 13, sm: 14 },
                whiteSpace: "nowrap",
                flexShrink: 0,
              },

              "& .MuiTablePagination-actions": {
                display: "flex",
                alignItems: "center",
                flexShrink: 0,
                ml: { xs: 0, sm: 1 },
              },

              "& .MuiTablePagination-actions .MuiIconButton-root": {
                padding: { xs: "4px", sm: "8px" },
              },
            }}
          />
        )}
      </Paper>
    </Container>
  );
}