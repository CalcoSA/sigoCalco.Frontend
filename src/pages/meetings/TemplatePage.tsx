import { Alert, Box, Button, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel, Menu, MenuItem, Paper, Select, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Typography, } from "@mui/material";
import type { TemplateItem, TemplateScope, TemplateVersion, TemplateVersionDetail } from "../../models/template.model";
import { ResponseModal, type ResponseModalData } from "../../components/common/ResponseModal";
import { resolveHeaderConfiguration, resolveSignatureConfiguration, resolveTableColumns } from "../../models/template.model";
import CleaningServicesOutlinedIcon from "@mui/icons-material/CleaningServicesOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import type { MeetingsPage } from "../../models/pagination.model";
import { templateService } from "../../services/templateService";
import { actaTypeService } from "../../services/actaTypeService";
import { getErrorMessage } from "../../services/errorService";
import type { ActaType } from "../../models/acta-type.model";
import { type MouseEvent, useEffect, useState } from "react";
import { SectionPreview } from "./CreateTemplatePage";
import { Link } from "react-router";

const outlineButtonSx = {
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

const primaryButtonSx = {
  bgcolor: "#4B2E1F",
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 700,
  "&:hover": {
    bgcolor: "#3A2318",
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

function getScopeLabel(scope: TemplateScope): string {
  return scope === "GLOBAL" ? "Global" : "Centro";
}

export function TemplatePage() {

  const [selectedVersionDetail, setSelectedVersionDetail] = useState<TemplateVersionDetail | null>(null);
  const [versionMenuAnchor, setVersionMenuAnchor] = useState<HTMLElement | null>(null);
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [pageData, setPageData] = useState<MeetingsPage<TemplateItem> | null>(null);
  const [appliedActaTypeId, setAppliedActaTypeId] = useState<number | "">("");
  const [filterActaTypeId, setFilterActaTypeId] = useState<number | "">("");
  const [appliedScope, setAppliedScope] = useState<TemplateScope | "">("");
  const [filterScope, setFilterScope] = useState<TemplateScope | "">("");
  const [versions, setVersions] = useState<TemplateVersion[]>([]);
  const [actaTypes, setActaTypes] = useState<ActaType[]>([]);

  const [versionsLoading, setVersionsLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [take, setTake] = useState(10);  

  const [versionsError, setVersionsError] = useState("");  
  const [previewError, setPreviewError] = useState("");

  useEffect(() => {
    let active = true;

    const loadActaTypes = async () => {
      try {
        const response = await actaTypeService.getAll();

        if (!response.isSuccess || !response.result) {
          throw new Error(response.message || "No fue posible consultar los tipos de acta.");
        }

        if (active) {
          setActaTypes(response.result);
        }
      } catch (error) {
        if (active) {
          setResponseModal({
            type: "error",
            title: "Error de consulta",
            message: getErrorMessage(error),
          });
        }
      }
    };

    void loadActaTypes();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadTemplates = async () => {
      try {
        setLoading(true);

        const response = await templateService.getAll(page, take, appliedActaTypeId === "" ? undefined : appliedActaTypeId, appliedScope === "" ? undefined : appliedScope);

        if (!active) {
          return;
        }

        if (!response.isSuccess || !response.result) {
          throw new Error(response.message || "No fue posible consultar las plantillas.");
        }

        setPageData(response.result);
      } catch (error) {
        if (active) {
          setPageData(null);
          setResponseModal({
            type: "error",
            title: "Error al consultar plantillas",
            message: getErrorMessage(error),
          });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadTemplates();

    return () => {
      active = false;
    };
  }, [page, take, appliedActaTypeId, appliedScope]);

  const handleSearch = () => {
    setPage(1);
    setAppliedActaTypeId(filterActaTypeId);
    setAppliedScope(filterScope);
  };

  const handleClear = () => {
    setFilterActaTypeId("");
    setFilterScope("");
    setPage(1);
    setAppliedActaTypeId("");
    setAppliedScope("");
  };

  const getActaTypeName = (id: number): string => {
    return (actaTypes.find((item) => item.actaTypeId === id)?.name ?? `Tipo ${id}`);
  };

  const handleOpenVersions = async (event: MouseEvent<HTMLElement>, templateId: number) => {
    setVersionMenuAnchor(event.currentTarget);
    setVersions([]);
    setVersionsError("");
    setVersionsLoading(true);

    try {
      const response = await templateService.getVersions(templateId);

      if (!response.isSuccess || !Array.isArray(response.result)) {
        throw new Error(response.message || "No fue posible consultar las versiones.");
      }

      setVersions([...response.result].sort((a, b) => a.versionNumber - b.versionNumber));
    } catch (error) {
      setVersionsError(getErrorMessage(error));
    } finally {
      setVersionsLoading(false);
    }
  };

  const handleSelectVersion = async (templateVersionId: number) => {
    setVersionMenuAnchor(null);
    setSelectedVersionDetail(null);
    setPreviewError("");
    setPreviewLoading(true);
    setPreviewOpen(true);

    try {
      const response = await templateService.getVersionById(templateVersionId);

      if (!response.isSuccess || !response.result) {
        throw new Error(response.message || "No fue posible consultar la versión.");
      }

      setSelectedVersionDetail(response.result);
    } catch (error) {
      setPreviewError(getErrorMessage(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  const items = pageData?.items ?? [];
  const total = pageData?.totalCount ?? 0;
  const hasHeader = selectedVersionDetail?.sections.some((section) => section.contentType === "ENCABEZADO" ) ?? false;

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
          <DescriptionOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 33 }, }} />
          <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: "#4B2E1F", }}>
            Mis plantillas
          </Typography>
        </Box>
        <Button component={Link} to="/actas/plantillas/nueva" variant="outlined" startIcon={<NoteAddOutlinedIcon />} sx={{ ...outlineButtonSx, px: 2.4, minHeight: 44, }}>
          Crear plantilla
        </Button>
      </Box>
      <Paper elevation={0} sx={{ p: { xs: 2, sm: 2.5, md: 3 }, mb: 3, border: "1px solid #E0CDBB", borderRadius: 3, bgcolor: "#FFFDF8", }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "minmax(0, 1fr) minmax(0, 1fr) auto auto", }, gap: 2, alignItems: "center", }}>
          <FormControl fullWidth size="medium">
            <InputLabel id="filter-acta-type-label">
              Tipo de acta
            </InputLabel>
            <Select<number | ""> labelId="filter-acta-type-label" label="Tipo de acta" value={filterActaTypeId} onChange={(event) => { const value = event.target.value; setFilterActaTypeId(value === "" ? "" : Number(value)); }} sx={{ borderRadius: 2 }}>
              <MenuItem value="">
                Todos los tipos
              </MenuItem>
              {actaTypes.map((item) => (
                <MenuItem key={item.actaTypeId} value={item.actaTypeId}>
                  {item.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth size="medium">
            <InputLabel id="filter-scope-label">
              Alcance
            </InputLabel>
            <Select<TemplateScope | ""> labelId="filter-scope-label" label="Alcance" value={filterScope} onChange={(event) => setFilterScope(event.target.value as TemplateScope | "")} sx={{ borderRadius: 2 }}>
              <MenuItem value="">
                Todos
              </MenuItem>
              <MenuItem value="GLOBAL">
                Global
              </MenuItem>
              <MenuItem value="CENTRO">
                Centro
              </MenuItem>
            </Select>
          </FormControl>
          <Button variant="outlined" startIcon={<CleaningServicesOutlinedIcon />} onClick={handleClear} disabled={loading} sx={{ ...outlineButtonSx, minHeight: 52, px: 2.5, whiteSpace: "nowrap", }}>
            Limpiar
          </Button>
          <Button variant="contained" startIcon={<SearchOutlinedIcon />} onClick={handleSearch} disabled={loading} sx={{ ...primaryButtonSx, minHeight: 52, px: 2.5, whiteSpace: "nowrap", }}>
            Buscar
          </Button>          
        </Box>
      </Paper>
      <Paper elevation={0} sx={{ border: "1px solid #E0CDBB", bgcolor: "#FFFDF8", borderRadius: 3, overflow: "hidden", }}>
        {loading ? (
          <Box sx={{ py: 8, display: "flex", justifyContent: "center", }}>
            <CircularProgress sx={{ color: "#4B2E1F" }} />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ px: 3, py: 6, }}>
            <Alert severity="info">
              No se encontraron plantillas con los filtros seleccionados.
            </Alert>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ display: { xs: "none", md: "block", },}}>
              <Table sx={{ minWidth: 780 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={headerCellSx}>
                      Nombre
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                      Tipo de acta
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                      Alcance
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                      Versión
                    </TableCell>
                    <TableCell sx={headerCellSx}>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((template) => {
                    const version = [...template.versions]
                      .sort((a, b) => b.versionNumber - a.versionNumber)[0];

                    return (
                      <TableRow key={template.templateId} hover>
                        <TableCell sx={bodyCellSx}>
                          <Typography sx={{ fontWeight: 700, color: "#4B2E1F", fontSize: 13, }}>
                            {template.name}
                          </Typography>
                        </TableCell>
                        <TableCell sx={bodyCellSx}>
                          {getActaTypeName(template.actaTypeId)}
                        </TableCell>
                        <TableCell sx={bodyCellSx}>
                          <Chip
                            label={getScopeLabel(template.scope)}
                            size="small"
                            sx={{
                              bgcolor:
                                template.scope === "GLOBAL"
                                  ? "#E8F5E9"
                                  : "#FFF1DB",
                              color:
                                template.scope === "GLOBAL"
                                  ? "#2E7D32"
                                  : "#9A5B15",
                              fontWeight: 700,
                              minWidth: 85,
                            }}
                          />
                        </TableCell>
                        <TableCell sx={bodyCellSx}>
                          {version ? `Versión ${version.versionNumber}` : "—"}
                        </TableCell>
                        <TableCell align="right" sx={bodyCellSx}>
                          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, }}>
                            <Button variant="outlined" startIcon={<VisibilityOutlinedIcon />} onClick={(event) => void handleOpenVersions(event, template.templateId)} sx={{ ...outlineButtonSx, whiteSpace: "nowrap", }}>
                              Versiones
                            </Button>
                            <Button component={Link} to={`/actas/plantillas/${template.templateId}/versiones/nueva`} variant="outlined" startIcon={<NoteAddOutlinedIcon />} sx={{ ...outlineButtonSx, whiteSpace: "nowrap", }}>
                              Crear versión
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: { xs: "grid", md: "none", }, gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", }, gap: 1.5, p: 2, }}>
              {items.map((template) => {
                const version = template.versions[0];

                return (
                  <Paper key={template.templateId} elevation={0} sx={{ p: 2, border: "1px solid #E0CDBB", borderRadius: 3, bgcolor: "#FFFDF8", minWidth: 0, }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 1, mb: 2, }}>
                      <Typography sx={{ fontWeight: 800, fontSize: 14, color: "#4B2E1F", overflowWrap: "anywhere", }}>
                        {template.name}
                      </Typography>
                      <Chip
                        label={getScopeLabel(template.scope)}
                        size="small"
                        sx={{
                          bgcolor:
                            template.scope === "GLOBAL"
                              ? "#E8F5E9"
                              : "#FFF1DB",
                          color:
                            template.scope === "GLOBAL"
                              ? "#2E7D32"
                              : "#9A5B15",
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      />
                    </Box>
                    <Typography sx={{ fontSize: 12, color: "#6B4A3A", mb: 1, }}>
                      <strong>Tipo:</strong>{" "}
                      {getActaTypeName(template.actaTypeId)}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "#6B4A3A", mb: 1, }}>
                      <strong>Versión:</strong>{" "}
                      {version?.versionNumber ?? "—"}
                    </Typography>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 1, }}>
                      <Button variant="outlined" size="small" startIcon={<VisibilityOutlinedIcon />} onClick={(event) => void handleOpenVersions(event, template.templateId)} sx={outlineButtonSx}>
                        Versiones
                      </Button>
                      <Button component={Link} to={`/actas/plantillas/${template.templateId}/versiones/nueva`} variant="outlined" size="small" startIcon={<NoteAddOutlinedIcon />} sx={outlineButtonSx}>
                        Crear versión
                      </Button>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          </>
        )}
        <TablePagination
          component="div"
          count={total}
          page={page - 1}
          rowsPerPage={take}
          rowsPerPageOptions={[5, 10, 25, 50]}
          onPageChange={(_, newPage) => {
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
            borderTop: "1px solid #E0CDBB",
            color: "#4B2E1F",

            "& .MuiTablePagination-toolbar": {
              minHeight: 64,
              px: { xs: 1, sm: 2 },
              display: "flex",
              justifyContent: "flex-end",
              flexWrap: "nowrap",
            },

            "& .MuiTablePagination-spacer": {
              display: "none",
            },

            "& .MuiTablePagination-selectLabel": {
              m: 0,
              whiteSpace: "nowrap",
              fontSize: { xs: 11, sm: 13 },
            },

            "& .MuiTablePagination-input": {
              ml: 0.5,
              mr: { xs: 0.5, sm: 2 },
              flexShrink: 0,
            },

            "& .MuiTablePagination-displayedRows": {
              m: 0,
              fontSize: { xs: 11, sm: 13 },
              whiteSpace: "nowrap",
            },

            "& .MuiTablePagination-actions": {
              ml: { xs: 0.3, sm: 1 },
              display: "flex",
              flexShrink: 0,
            },

            "& .MuiTablePagination-actions .MuiIconButton-root":
              {
                p: { xs: 0.5, sm: 1 },
              },
          }}
        />
      </Paper>

      <Menu anchorEl={versionMenuAnchor} open={Boolean(versionMenuAnchor)} onClose={() => setVersionMenuAnchor(null)} slotProps={{ paper: { sx: { minWidth: 190, maxHeight: 320, bgcolor: "#FFFDF8", border: "1px solid #E0CDBB", borderRadius: 2, },},}}>
        {versionsLoading ? (
          <MenuItem disabled>
            <CircularProgress size={16} sx={{ mr: 1.5, color: "#4B2E1F" }} />
            Consultando versiones...
          </MenuItem>
        ) : versionsError ? (
          <MenuItem disabled sx={{ whiteSpace: "normal" }}>
            {versionsError}
          </MenuItem>
        ) : versions.length === 0 ? (
          <MenuItem disabled>
            No hay versiones disponibles.
          </MenuItem>
        ) : (
          versions.map((version) => (
            <MenuItem key={version.templateVersionId} onClick={() => void handleSelectVersion(version.templateVersionId)} sx={{ color: "#4B2E1F", fontWeight: 600, py: 1.5, }}>
              Versión {version.versionNumber}
            </MenuItem>
          ))
        )}
      </Menu>

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="md" slotProps={{ paper: { sx: { borderRadius: 3, bgcolor: "#FFFDF8", },},}}>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.2, color: "#4B2E1F", }}>
          <VisibilityOutlinedIcon />
          <Typography component="span" sx={{ fontWeight: 800, fontSize: { xs: 18, sm: 21 }, }}>
            Vista previa
            {selectedVersionDetail ? ` - Versión ${selectedVersionDetail.versionNumber}` : ""}
          </Typography>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1.5, sm: 3 }, }}>
          {previewLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8, }}>
              <CircularProgress sx={{ color: "#4B2E1F" }} />
            </Box>
          ) : previewError ? (
            <Alert severity="error">
              {previewError}
            </Alert>
          ) : selectedVersionDetail ? (
            <Box sx={{ bgcolor: "#FFFFFF", border: "1px solid #E0CDBB", boxShadow: "0 5px 20px rgba(75,46,31,0.10)", width: "100%", maxWidth: 520, minHeight: 620, mx: "auto", p: { xs: 2, sm: 4 }, overflowWrap: "anywhere", }}>
              <Box sx={{ mb: 3 }}>
                {!hasHeader && (
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "55px minmax(0, 1fr)", sm: "75px minmax(0, 1fr)", }, border: "1px solid #4B2E1F", width: "100%", mb: 3, }}>
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #4B2E1F", p: 1, }}>
                      <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: { xs: 40, sm: 55 }, maxWidth: "100%", height: "auto", objectFit: "contain", }} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Box sx={{ p: 1, minHeight: 34, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: "1px solid #4B2E1F", }}>
                        <Typography sx={{ fontSize: { xs: 8, sm: 10 }, fontWeight: 700, color: "#4B2E1F", textAlign: "center", }}>
                          COMPAÑÍA DE ALIMENTOS COLOMBIANOS CALCO S.A.
                        </Typography>
                      </Box>
                      <Box sx={{ p: 1, minHeight: 34 }}>
                        <Typography sx={{ fontSize: { xs: 9, sm: 12 }, fontWeight: 800, color: "#4B2E1F", textAlign: "center", overflowWrap: "anywhere", }}>
                          {selectedVersionDetail.name}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}
              </Box>
              {selectedVersionDetail.sections.length === 0 ? (
                <Typography sx={{ color: "#A38B7A", fontSize: 13, textAlign: "center", mt: 8, }}>
                  Esta versión no tiene secciones.
                </Typography>
              ) : (
                [...selectedVersionDetail.sections]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((section) => (
                    <SectionPreview
                      key={section.templateSectionId}
                      templateName={selectedVersionDetail.name}
                      versionNumber={selectedVersionDetail.versionNumber}
                      createdAt={selectedVersionDetail.createdAt}
                      section={{
                        id: String(section.templateSectionId),
                        title: section.title,
                        contentType: section.contentType,
                        isRequired: section.isRequired,
                        fields:
                          section.contentType === "FORMULARIO" &&
                          section.configurationJson &&
                          "fields" in section.configurationJson
                            ? section.configurationJson.fields
                            : [],
                        textMode:
                          section.contentType === "TEXTO" &&
                          section.configurationJson &&
                          "mode" in section.configurationJson
                            ? section.configurationJson.mode
                            : "EDITABLE",
                        tableColumns: resolveTableColumns(section.configurationJson),
                        defaultText:
                          section.contentType === "TEXTO" &&
                          section.configurationJson &&
                          "defaultText" in section.configurationJson
                            ? section.configurationJson.defaultText
                            : "",
                        header:
                          section.contentType === "ENCABEZADO"
                            ? resolveHeaderConfiguration(
                                section.configurationJson
                              )
                            : undefined,
                        signature:
                          section.contentType === "FIRMA"
                            ? resolveSignatureConfiguration(section.configurationJson)
                            : undefined,
                      }}
                    />
                  ))
              )}
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 2, }}>
          <Button variant="outlined" startIcon={<CloseOutlinedIcon />} onClick={() => setPreviewOpen(false)} sx={outlineButtonSx}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <ResponseModal data={responseModal} onClose={() => setResponseModal(null)} />
    </Container>
  );
}

export const MisPlantillasPage = TemplatePage;