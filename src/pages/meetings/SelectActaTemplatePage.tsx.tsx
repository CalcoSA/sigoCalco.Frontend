import { Alert, Box, Button, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Typography, } from "@mui/material";
import { resolveHeaderConfiguration, resolveSignatureConfiguration, resolveTableColumns } from "../../models/template.model";
import type { TemplateCreatedSection, TemplateEditorSection, TemplateVersionDetail } from "../../models/template.model";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import type { AvailableActaTemplate } from "../../models/acta.model";
import { templateService } from "../../services/templateService";
import { getErrorMessage } from "../../services/errorService";
import { actaService } from "../../services/actaService";
import { SectionPreview } from "./CreateTemplatePage";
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

function toPreviewSection(section: TemplateCreatedSection): TemplateEditorSection {

  const configuration = section.configurationJson;

  const fields =
    section.contentType === "FORMULARIO" &&
    configuration &&
    "fields" in configuration
      ? configuration.fields
      : [];

  const textConfiguration =
    section.contentType === "TEXTO" &&
    configuration &&
    "mode" in configuration
      ? configuration
      : null;

  return {
    id: String(section.templateSectionId),
    title: section.title,
    contentType: section.contentType,
    isRequired: section.isRequired,
    fields,
    textMode: textConfiguration?.mode ?? "EDITABLE",
    tableColumns: resolveTableColumns(configuration),
    defaultText: textConfiguration?.defaultText ?? "",

    header:
      section.contentType === "ENCABEZADO"
        ? resolveHeaderConfiguration(configuration)
        : undefined,

    signature:
      section.contentType === "FIRMA"
        ? resolveSignatureConfiguration(configuration)
        : undefined,
  };
}

export function SelectActaTemplatePage() {

  const [selectedVersionDetail, setSelectedVersionDetail] = useState<TemplateVersionDetail | null>(null);  
  const [versionDetails, setVersionDetails] = useState<Record<number, TemplateVersionDetail>>({});
  const [templates, setTemplates] = useState<AvailableActaTemplate[]>([]);
  
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [previewError, setPreviewError] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadTemplates = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await actaService.getAllAvailableTemplates();

        if (!active) return;

        setTemplates(result);

        setVersionDetails({});

        const availableTemplates = result.filter((template) => template.canCreateActa);

        const details = await Promise.allSettled(
          availableTemplates.map(async (template) => {

            const response = await templateService.getVersionById(template.templateVersionId);

            if (!response.isSuccess || !response.result) {
              throw new Error(response.message || "No fue posible consultar la versión.");
            }

            return response.result;
          })
        );

        if (!active) return;

        const loadedDetails: Record<number, TemplateVersionDetail> = {};

        for (const item of details) {
          if (item.status === "fulfilled") {
            loadedDetails[item.value.templateVersionId] = item.value;
          }
        }

        setVersionDetails(loadedDetails);
      } catch (err) {
        if (!active) return;

        setTemplates([]);
        setError(getErrorMessage(err));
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
  }, []);

  const handleViewTemplate = async (templateVersionId: number) => {
    setSelectedVersionDetail(null);
    setPreviewError("");
    setPreviewLoading(true);
    setPreviewOpen(true);

    try {
      const response = await templateService.getVersionById(templateVersionId);

      if (!response.isSuccess || !response.result) {
        throw new Error(response.message || "No fue posible consultar la versión de la plantilla.");
      }

      setSelectedVersionDetail(response.result);
    } catch (error) {
      setPreviewError(getErrorMessage(error));
    } finally {
      setPreviewLoading(false);
    }
  };

  const visibleTemplates = templates.filter((template) => template.canCreateActa);
  const hasHeader = selectedVersionDetail?.sections.some((section) => section.contentType === "ENCABEZADO") ?? false;

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3, }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.3, }}>
          <AssignmentOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 33 },}} />
          <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: "#4B2E1F", }}>
            Plantillas
          </Typography>
        </Box>
        <Button component={Link} to="/actas/actas" variant="outlined" startIcon={<ArrowBackOutlinedIcon />} sx={{ ...outlinedButtonSx, px: 2.4, minHeight: 44, }}>
          Volver
        </Button>
      </Box>
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8, }}>
          <CircularProgress sx={{ color: "#4B2E1F" }} />
        </Box>
      ) : error ? (
        <Alert severity="error">
          {error}
        </Alert>
      ) : visibleTemplates.length === 0 ? (
        <Alert severity="info">
          No tienes plantillas disponibles para crear actas.
        </Alert>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))", }, gap: 3, alignItems: "stretch", }}>
          {visibleTemplates.map((template) => (
            <Paper key={template.templateId} elevation={0} sx={{ border: "1px solid #E0CDBB", borderRadius: 3, bgcolor: "#FFFDF8", overflow: "hidden", transition: "border-color 0.2s, box-shadow 0.2s", "&:hover": { borderColor: "#8B6A55", boxShadow: "0 6px 20px rgba(75,46,31,0.12)", },}}>
              <Box sx={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch", p: 2, textAlign: "left", }}>
                <Box sx={{ width: "100%", height: 245, bgcolor: "#FFFFFF", border: "1px solid #E0CDBB", boxShadow: "0 3px 10px rgba(75,46,31,0.06)", overflow: "hidden", position: "relative", }}>
                  {versionDetails[template.templateVersionId] ? (
                    <Box sx={{ position: "absolute", top: 0, left: 0, width: "200%", transform: "scale(0.5)", transformOrigin: "top left", p: 3, boxSizing: "border-box", pointerEvents: "none", overflowWrap: "anywhere", }}>
                      {!versionDetails[template.templateVersionId]
                        .sections.some(
                          (section) =>
                            section.contentType === "ENCABEZADO"
                        ) && (
                        <Box sx={{ display: "grid", gridTemplateColumns: "75px minmax(0, 1fr)", border: "1px solid #4B2E1F", mb: 3, }}>
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #4B2E1F", p: 1, }}>
                            <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: 55, maxWidth: "100%", objectFit: "contain", }} />
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ p: 1, borderBottom: "1px solid #4B2E1F", }}>
                              <Typography sx={{ fontSize: 10, fontWeight: 700, textAlign: "center", color: "#4B2E1F", }}>
                                COMPAÑÍA DE ALIMENTOS COLOMBIANOS CALCO S.A.
                              </Typography>
                            </Box>
                            <Typography sx={{ p: 1, fontSize: 12, fontWeight: 800, textAlign: "center", color: "#4B2E1F", }}>
                              {versionDetails[template.templateVersionId].name}
                            </Typography>
                          </Box>
                        </Box>
                      )}
                      {[...versionDetails[template.templateVersionId].sections]
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((section) => (
                          <SectionPreview
                            key={section.templateSectionId}
                            section={toPreviewSection(section)}
                            templateName={
                              versionDetails[template.templateVersionId].name
                            }
                            versionNumber={
                              versionDetails[template.templateVersionId].versionNumber
                            }
                            createdAt={
                              versionDetails[template.templateVersionId].createdAt
                            }
                          />
                        ))}
                    </Box>
                  ) : (
                    <Box sx={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", p: 2, }}>
                      <Typography sx={{ fontSize: 12, color: "#A38B7A", textAlign: "center", }}>
                        Vista previa no disponible
                      </Typography>
                    </Box>
                  )}
                </Box>
                <Box sx={{ width: "100%", pt: 2 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: 14, color: "#4B2E1F", mb: 1, overflowWrap: "anywhere", }}>
                    {template.name}
                  </Typography>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap", }}>
                    <Typography sx={{ fontSize: 12, color: "#7A6252", }}>
                      Versión {template.versionNumber}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "#7A6252", }}>
                      {template.scope === "GLOBAL" ? "Global" : "Centro"}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2, }}>
                    <Button variant="outlined" size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => void handleViewTemplate(template.templateVersionId)} sx={{ ...outlinedButtonSx, flex: "1 1 120px", whiteSpace: "nowrap", fontSize: 12, px: 1, }}>
                      Ver plantilla
                    </Button>
                    <Button component={Link} to={`/actas/actas/nueva/${template.templateVersionId}`} variant="outlined" size="small" startIcon={<NoteAddOutlinedIcon />} sx={{ ...outlinedButtonSx, flex: "1 1 120px", whiteSpace: "nowrap", fontSize: 12, px: 1, }}>
                      Usar
                    </Button>
                  </Box>
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
      )}

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="md" slotProps={{ paper: { sx: { borderRadius: 3, bgcolor: "#FFFDF8", },},}}>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.2, color: "#4B2E1F", }}>
          <VisibilityOutlinedIcon />
          <Typography component="span" sx={{ fontWeight: 800, fontSize: { xs: 18, sm: 21 },}}>
            Vista previa
            {selectedVersionDetail ? ` - Versión ${selectedVersionDetail.versionNumber}` : ""}
          </Typography>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1.5, sm: 3 },}}>
          {previewLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8, }}>
              <CircularProgress sx={{ color: "#4B2E1F" }} />
            </Box>
          ) : previewError ? (
            <Alert severity="error">
              {previewError}
            </Alert>
          ) : selectedVersionDetail ? (
            <>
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
                        section={toPreviewSection(section)}
                        templateName={selectedVersionDetail.name}
                        versionNumber={selectedVersionDetail.versionNumber}
                        createdAt={selectedVersionDetail.createdAt}
                      />
                    ))
                )}
              </Box>
            </>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 2, }}>
          <Button variant="outlined" onClick={() => setPreviewOpen(false)} sx={outlinedButtonSx}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
      
    </Container>
  );
}