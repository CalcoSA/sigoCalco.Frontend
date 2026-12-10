import { Alert, Box, Button, CircularProgress, Container, IconButton, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tooltip, Typography, } from "@mui/material";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DeleteForeverOutlinedIcon from "@mui/icons-material/DeleteForeverOutlined";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import type { TrashItem, TrashItemType } from "../../models/trash.model";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import type { PaginatedResult } from "../../models/pagination.model";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import { getErrorMessage } from "../../services/errorService";
import { trashService } from "../../services/trashService";
import { useEffect, useMemo, useState } from "react";

const brown = "#4B2E1F";
const border = "#E0CDBB";

function formatDate(value: string | null): string {
  if (!value) return "Sin registrar";

  const [date, time = ""] = value.split("T");
  const parts = date.split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${day}/${month}/${year}${
    time ? ` · ${time.slice(0, 5)}` : ""
  }`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString("es-CO", {
      maximumFractionDigits: 1,
    })} KB`;
  }

  return `${(bytes / (1024 * 1024)).toLocaleString("es-CO", {
    maximumFractionDigits: 1,
  })} MB`;
}

function getTypeLabel(type: TrashItemType): string {
  switch (type) {
    case "FOLDER":
      return "Carpeta";

    case "DOCUMENT":
      return "Documento";

    case "DOCUMENT_VERSION":
      return "Versión";

    default:
      return "Elemento";
  }
}

interface VisibleTrashRow {
  key: string;
  item: TrashItem;
  level: number;
}

function flattenVisibleItems(items: TrashItem[], expandedKeys: Set<string>): VisibleTrashRow[] {
  const rows: VisibleTrashRow[] = [];

  const visit = (nodes: TrashItem[], level: number, parentKey: string) => {
    nodes.forEach((item, index) => {
      const key = `${parentKey}/${item.type}:${item.uuid}:` + `${item.trash_id ?? index}`;

      rows.push({ key, item, level, });

      const children = Array.isArray(item.children) ? item.children : [];

      if (children.length > 0 && expandedKeys.has(key)) {
        visit(children, level + 1, key);
      }
    });
  };

  visit(items, 0, "root");

  return rows;
}

export function TrashPage() {

  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [pageData, setPageData] = useState<PaginatedResult<TrashItem> | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [take, setTake] = useState(10);
  const [reloadKey, setReloadKey] = useState(0);

  const [restoring, setRestoring] = useState(false);
  const [purging, setPurging] = useState(false);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [restoreTarget, setRestoreTarget] = useState<{
    trashId: number;
    name: string;
    type: TrashItemType;
  } | null>(null);
  
  const [purgeTarget, setPurgeTarget] = useState<{
    trashId: number;
    name: string;
    type: TrashItemType;
  } | null>(null);  

  useEffect(() => {
    let active = true;

    const loadTrash = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await trashService.getAll(page, take);

        if (!active) return;

        if (!response.isSuccess || !response.result || !Array.isArray(response.result.items)) {
          throw new Error(response.message || "No fue posible consultar los elementos de la papelera.");
        }

        const result = response.result;

        const lastPage = Math.max(1, Math.ceil(result.total / take));

        if (page > lastPage) {
          setPage(lastPage);
          setExpandedKeys(new Set());
          return;
        }

        setPageData(result);

      } catch (err) {
        if (!active) return;

        setPageData(null);
        setError(getErrorMessage(err));

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadTrash();

    return () => {
      active = false;
    };

  }, [page, take, reloadKey]);

  const items = pageData?.items ?? [];
  const total = pageData?.total ?? 0;

  const visibleRows = useMemo(
    () =>
      flattenVisibleItems(
        pageData?.items ?? [],
        expandedKeys
      ),
    [pageData, expandedKeys]
  );

  const selectedTrash = visibleRows.find(
    (row) =>
      row.key === selectedRowKey &&
      typeof row.item.trash_id === "number" &&
      row.item.trash_id > 0
  ) ?? null;

  const toggleItem = (key: string) => {
    setExpandedKeys((current) => {
      const next = new Set(current);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  };

  const handleRequestRestore = () => {
    if (!selectedTrash || restoring || purging || loading) {
      return;
    }

    const item = selectedTrash.item;
    const trashId = item.trash_id;

    if (typeof trashId !== "number" || trashId <= 0) {
      return;
    }

    setRestoreTarget({
      trashId,
      name: item.name,
      type: item.type,
    });

    setResponseModal({
      type: "warning",
      title: "Restaurar elemento",
      message:
        `¿Estás seguro de que deseas restaurar ` +
        `${getTypeLabel(item.type).toLowerCase()} ` +
        `"${item.name}"? ` +
        "El elemento se recuperará según las reglas " +
        "de restauración de la Biblioteca.",
      buttonText: "Cancelar",
      confirmText: "Restaurar",
      confirmTone: "primary",
    });
  };

  const handleCloseRestoreResponse = () => {
    if (restoring || purging) return;

    setResponseModal(null);
    setRestoreTarget(null);
    setPurgeTarget(null);
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget || restoring || purging) {
      return;
    }

    const target = restoreTarget;

    setRestoring(true);

    try {
      const response = await trashService.restore(target.trashId);

      if (!response.isSuccess || !response.result || response.result.trash_id !== target.trashId) {
        throw new Error(response.message || "No fue posible restaurar el elemento.");
      }

      setRestoreTarget(null);
      setSelectedRowKey(null);
      setExpandedKeys(new Set());
      setResponseModal({ type: "success", title: "Elemento restaurado", message: response.message || `El elemento "${target.name}" ` + "se restauró correctamente.", });
      setReloadKey((current) => current + 1);
    } catch (err) {
      setRestoreTarget(null);
      setResponseModal({ type: "error", title: "No fue posible restaurar", message: getErrorMessage(err), });
    } finally {
      setRestoring(false);
    }
  };

  const handleRequestPurge = () => {
    if (!selectedTrash || restoring || purging || loading) {
      return;
    }

    const item = selectedTrash.item;
    const trashId = item.trash_id;

    if (typeof trashId !== "number" || trashId <= 0) {
      return;
    }

    const typeName = getTypeLabel(item.type).toLowerCase();
    const article = item.type === "DOCUMENT" ? "el" : "la";

    setPurgeTarget({
      trashId,
      name: item.name,
      type: item.type,
    });

    setResponseModal({
      type: "warning",
      title: "Eliminar definitivamente",
      message:
        `¿Estás seguro de que deseas eliminar definitivamente ` +
        `${article} ${typeName} "${item.name}"? ` +
        "Esta acción es irreversible y no podrás recuperar " +
        "el elemento. También podrían eliminarse sus elementos " +
        "y archivos asociados, según corresponda.",
      buttonText: "Cancelar",
      confirmText: "Eliminar definitivamente",
      confirmTone: "danger",
    });
  };

  const handleConfirmPurge = async () => {
    if (!purgeTarget || restoring || purging) {
      return;
    }

    const target = purgeTarget;

    setPurging(true);

    try {
      const response = await trashService.purge(target.trashId);

      if (!response.isSuccess || !response.result || response.result.trash_id !== target.trashId) {
        throw new Error(response.message || "No fue posible eliminar definitivamente el elemento.");
      }

      const result = response.result;

      const deletedDetails = [
        { count: result.deleted_folders, label: "carpetas" },
        { count: result.deleted_documents, label: "documentos" },
        { count: result.deleted_versions, label: "versiones" },
        { count: result.deleted_files, label: "archivos" },
        {
          count: result.deleted_trash_records,
          label: "registros de papelera",
        },
      ]
        .filter((detail) => detail.count > 0)
        .map(
          (detail) => `${detail.count} ${detail.label}`
        );

      setPurgeTarget(null);
      setSelectedRowKey(null);
      setExpandedKeys(new Set());

      setResponseModal({
        type: "success",
        title: "Elemento eliminado definitivamente",
        message:
          (response.message ||
            `El elemento "${target.name}" fue eliminado definitivamente.`) +
          (deletedDetails.length > 0
            ? ` Se eliminaron: ${deletedDetails.join(" · ")}.`
            : ""),
      });

      setReloadKey((current) => current + 1);
    } catch (err) {
      setPurgeTarget(null);
      setResponseModal({ type: "error", title: "No fue posible eliminar el elemento", message: getErrorMessage(err), });
    } finally {
      setPurging(false);
    }
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 4, }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, minWidth: 0, }}>
          <DeleteOutlineOutlinedIcon sx={{ color: brown, fontSize: { xs: 29, sm: 34 }, flexShrink: 0, }} />
          <Typography component="h1" sx={{ color: brown, fontWeight: 800, fontSize: { xs: 24, sm: 28 }, }}>
            Papelera
          </Typography>
        </Box>
      </Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }}>
          {error}
        </Alert>
      )}
      <Paper elevation={0} sx={{ bgcolor: "#FFFDF8", border: `1px solid ${border}`, borderRadius: 3, overflow: "hidden", minWidth: 0, }}>
        <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1.7, borderBottom: `1px solid ${border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2, }}>
          <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, minWidth: 0, }}>
            <Typography sx={{ color: brown, fontSize: 14, fontWeight: 800, }}>
              Elementos eliminados
            </Typography>
            <Typography sx={{ bgcolor: "#F7E8D8", borderRadius: 2, px: 1.2, py: 0.5, color: "#8B6A55", fontSize: 12, fontWeight: 700, }}>
              {total} elementos principales
            </Typography>
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: { xs: "flex-start", sm: "flex-end", }, flexWrap: "wrap", gap: 1, minWidth: 0, }}>
            <Button
              type="button"
              variant="outlined"
              size="small"
              startIcon={<RestoreOutlinedIcon />}
              onClick={handleRequestRestore}
              disabled={ !selectedTrash || restoring || purging || loading }
              sx={{
                borderColor: "#8B6A55",
                color: brown,
                bgcolor: "#FFFDF8",
                borderRadius: "9px",
                textTransform: "none",
                fontWeight: 600,
                fontSize: 12,
                minHeight: 34,
                px: 1.5,
                whiteSpace: "nowrap",
                "&:hover": {
                  bgcolor: "#F7E8D8",
                  borderColor: brown,
                },
              }}
            >
              Restaurar
            </Button>
            <Button
              type="button"
              variant="outlined"
              size="small"
              startIcon={<DeleteForeverOutlinedIcon />}   
              onClick={handleRequestPurge}
              disabled={ !selectedTrash || restoring || purging || loading }
              sx={{
                borderColor: "#C62828",
                color: "#C62828",
                bgcolor: "#FFFDF8",
                borderRadius: "9px",
                textTransform: "none",
                fontWeight: 600,
                fontSize: 12,
                minHeight: 34,
                px: 1.5,
                whiteSpace: "nowrap",
                "&.Mui-disabled": {
                  color: "#B7A39A",
                  borderColor: "#DCCFC8",
                  bgcolor: "#FBF4EB",
                },
              }}
            >
              Eliminar
            </Button>
          </Box>
        </Box>
        {selectedTrash && (
          <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1, bgcolor: "#FAF6F1", borderBottom: "1px solid #EAD9C9", }}>
            <Typography sx={{ color: brown, fontSize: 12, overflowWrap: "anywhere", }}>
              <strong>
                Seleccionado:
              </strong>{" "}
              {selectedTrash.item.name}
            </Typography>
          </Box>
        )}
        <TableContainer sx={{ overflowX: "auto", maxHeight: { xs: "65dvh", md: "calc(100dvh - 320px)", },}}>
          <Table stickyHeader aria-label="Elementos de la papelera" sx={{ minWidth: { xs: 670, sm: 850, lg: 1100, },}}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, minWidth: 270, }}>
                  Elemento
                </TableCell>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, display: { xs: "none", md: "table-cell", },}}>
                  Tipo
                </TableCell>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, display: { xs: "none", sm: "table-cell", },}}>
                  Ubicación
                </TableCell>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, minWidth: 150, }}>
                  Eliminado por
                </TableCell>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, minWidth: 150, }}>
                  Fecha de eliminación
                </TableCell>
                <TableCell sx={{ bgcolor: "#F7E8D8", color: brown, fontWeight: 800, fontSize: 13, display: { xs: "none", lg: "table-cell", },}}>
                  Vencimiento
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading &&
                !error && visibleRows.map(({ key, item, level }) => {
                  const childrenCount = Array.isArray(item.children) ? item.children.length : 0;
                  const hasChildren = childrenCount > 0;
                  const expanded = expandedKeys.has(key);
                  const canSelect = typeof item.trash_id === "number" && item.trash_id > 0;
                  const isSelected = selectedRowKey === key;

                  return (                    
                    <TableRow
                      key={key}
                      hover
                      selected={isSelected}
                      aria-selected={isSelected}
                      tabIndex={canSelect ? 0 : -1}
                      onClick={() => {
                        if (!canSelect || restoring || purging) return;

                        setSelectedRowKey(isSelected ? null : key);
                      }}
                      onKeyDown={(event) => {
                        if (!canSelect || restoring || event.target !== event.currentTarget) {
                          return;
                        }

                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();

                          setSelectedRowKey(isSelected ? null : key);
                        }
                      }}
                      sx={{
                        bgcolor: isSelected
                          ? "#F7E8D8"
                          : level > 0
                            ? "#FFFBF7"
                            : "#FFFDF8",

                        cursor: canSelect
                          ? "pointer"
                          : "default",

                        "&.Mui-selected": {
                          bgcolor: "#F7E8D8",
                        },

                        "&.Mui-selected:hover": {
                          bgcolor: "#F1DCC7",
                        },

                        "&:focus-visible": {
                          outline: "2px solid #A87947",
                          outlineOffset: -2,
                        },

                        "& td": {
                          borderBottom: "1px solid #F0E5D9",
                        },
                      }}
                    >
                      <TableCell sx={{ minWidth: 270, py: 1.5, }}>
                        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 0.7, minWidth: 0, pl: `${Math.min(level, 6) * 15}px`, }}>
                          {hasChildren ? (
                            <Tooltip title={ expanded ? "Contraer contenido" : "Expandir contenido" } arrow>
                              <IconButton size="small" aria-label={ expanded ? `Contraer ${item.name}` : `Expandir ${item.name}` } aria-expanded={expanded} onClick={(event) => { event.stopPropagation(); toggleItem(key); }} sx={{ flexShrink: 0, color: brown, p: 0.4, }}>
                                {expanded ? (
                                  <ExpandMoreRoundedIcon fontSize="small" />
                                ) : (
                                  <ChevronRightRoundedIcon fontSize="small" />
                                )}
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Box sx={{ width: 29, flexShrink: 0, }} />
                          )}
                          <Box sx={{ pt: 0.3, flexShrink: 0, }}>
                            {item.type === "FOLDER" ? (
                              <FolderOutlinedIcon sx={{ color: "#A87947", fontSize: 21, }} />
                            ) : item.type === "DOCUMENT" ? (
                              <DescriptionOutlinedIcon sx={{ color: "#A87947", fontSize: 21, }} />
                            ) : (
                              <HistoryOutlinedIcon sx={{ color: "#A87947", fontSize: 21, }} />
                            )}
                          </Box>
                          <Box sx={{ minWidth: 0, flex: 1, }}>
                            <Typography sx={{ color: brown, fontSize: 13, fontWeight: level === 0 ? 800 : 600, overflowWrap: "anywhere", lineHeight: 1.5, }}>
                              {item.name}
                            </Typography>
                            <Typography sx={{ color: "#8B6A55", fontSize: 11, mt: 0.5, lineHeight: 1.5, overflowWrap: "anywhere", }}>
                              {item.type ===
                              "DOCUMENT_VERSION"
                                ? [
                                    `Versión ${
                                      item.version_number ?? "-"
                                    }`,
                                    item.format?.toUpperCase(),
                                    item.file_size !== null
                                      ? formatFileSize(item.file_size)
                                      : null,
                                  ]
                                    .filter(Boolean)
                                    .join(" · ")
                                : hasChildren
                                  ? `${childrenCount} elemento(s) dentro`
                                  : getTypeLabel(item.type)}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: "#6B4A3A", fontSize: 12, display: { xs: "none", md: "table-cell", },}}>
                        {getTypeLabel(item.type)}
                      </TableCell>
                      <TableCell sx={{ color: "#6B4A3A", fontSize: 12, overflowWrap: "anywhere", display: { xs: "none", sm: "table-cell", },}}>
                        {item.location_name ?? "Sin ubicación"}
                      </TableCell>
                      <TableCell sx={{ color: brown, fontSize: 12, fontWeight: 600, overflowWrap: "anywhere", }}>
                        {item.deleted_by_name ?? "Sin registrar"}
                      </TableCell>
                      <TableCell sx={{ color: "#6B4A3A", fontSize: 12, whiteSpace: "nowrap", }}>
                        {formatDate(item.deleted_at)}
                      </TableCell>
                      <TableCell sx={{ color: "#8B6A55", fontSize: 12, whiteSpace: "nowrap", display: { xs: "none", lg: "table-cell", },}}>
                        {formatDate(item.expires_at)}
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
        {(loading || (!error && items.length === 0)) && (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1.5, py: 6, px: 2, borderTop: "1px solid #F0E5D9", }}>
            {loading ? (
              <CircularProgress size={28} sx={{ color: brown }} />
            ) : (
              <DeleteOutlineOutlinedIcon sx={{ color: "#A87947", fontSize: 36, }} />
            )}
            <Typography sx={{ color: "#6B4A3A", fontSize: 13, textAlign: "center", }}>
              {loading
                ? "Consultando elementos de la papelera..." : "No hay elementos en la papelera."}
            </Typography>
          </Box>
        )}
        {!loading && !error && (
          <TablePagination
            component="div"
            count={total}
            page={Math.min(page - 1, Math.max(0, Math.ceil(total / take) - 1))}
            rowsPerPage={take}
            rowsPerPageOptions={[10, 20, 50]}
            onPageChange={(_event, newPage) => {
              setExpandedKeys(new Set());
              setSelectedRowKey(null);
              setPage(newPage + 1);
            }}
            onRowsPerPageChange={(event) => {
              setExpandedKeys(new Set());
              setSelectedRowKey(null);
              setTake(Number(event.target.value));
              setPage(1);
            }}
            labelRowsPerPage="Filas por página"
            labelDisplayedRows={({ from, to, count, }) => `${from}–${to} de ${count}`}
            sx={{
              borderTop: "1px solid #EAD9C9",
              color: brown,

              "& .MuiTablePagination-toolbar": {
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                minHeight: 56,
                py: 1,
                rowGap: 1,
              },

              "& .MuiTablePagination-selectLabel": {
                margin: 0,
                lineHeight: "24px",
              },

              "& .MuiTablePagination-input": {
                display: "inline-flex",
                alignItems: "center",
                height: 36,
              },

              "& .MuiTablePagination-select": {
                display: "flex",
                alignItems: "center",
                minHeight: "0 !important",
                lineHeight: "24px",
                paddingTop: "0 !important",
                paddingBottom: "0 !important",
              },

              "& .MuiTablePagination-displayedRows": {
                margin: 0,
                lineHeight: "24px",
              },

              "& .MuiTablePagination-spacer": {
                display: {
                  xs: "none",
                  sm: "block",
                },
              },
            }}
          />
        )}
      </Paper>

      <ResponseModal data={responseModal} onClose={handleCloseRestoreResponse} onConfirm={ restoreTarget ? () => void handleConfirmRestore() : purgeTarget ? () => void handleConfirmPurge() : undefined } confirmLoading={restoring || purging} />
    </Container>
  );
}