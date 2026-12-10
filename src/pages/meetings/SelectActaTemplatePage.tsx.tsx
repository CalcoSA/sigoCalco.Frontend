import { Alert, Box, Button, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Paper, Typography, } from "@mui/material";
import type { TemplateCreatedSection, TemplateEditorSection, TemplateVersionDetail } from "../../models/template.model";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import type { AvailableActaTemplate } from "../../models/acta.model";
import { resolveTableColumns } from "../../models/template.model";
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
  const fields = section.contentType === "FORMULARIO" && configuration && "fields" in configuration ? configuration.fields : [];
  const textConfiguration = section.contentType === "TEXTO" && configuration && "mode" in configuration ? configuration : null;

  return {
    id: String(section.templateSectionId),
    title: section.title,
    contentType: section.contentType,
    isRequired: section.isRequired,
    fields,
    textMode: textConfiguration?.mode ?? "EDITABLE",
    tableColumns: resolveTableColumns(configuration),
    defaultText: textConfiguration?.defaultText ?? "",
  };
}

export function SelectActaTemplatePage() {

  const [selectedVersionDetail, setSelectedVersionDetail] = useState<TemplateVersionDetail | null>(null);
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
                <Box sx={{ width: "100%", height: 245, bgcolor: "#FFFFFF", border: "1px solid #E0CDBB", boxShadow: "0 3px 10px rgba(75,46,31,0.06)", p: 2, overflow: "hidden", }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, }}>
                    <Box component="img" src="/images/MonedaCrepes.png" alt="" sx={{ width: 25, height: 25, objectFit: "contain", }} />
                    <Typography sx={{ fontSize: 5.5, fontWeight: 700, color: "#4B2E1F", textAlign: "right", }}>
                      COMPAÑÍA DE ALIMENTOS COLOMBIANOS CALCO S.A.
                    </Typography>
                  </Box>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography sx={{ fontSize: 8, textAlign: "center", color: "#4B2E1F", mb: 2, overflowWrap: "anywhere", }}>
                    {template.name}
                  </Typography>
                  {[...template.sections]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .slice(0, 5)
                    .map((section) => (
                      <Box key={section.templateSectionId} sx={{ mb: 1.5 }}>
                        <Typography sx={{ fontSize: section.contentType === "SUBTITULO" ? 10 : 7, fontWeight: 800, textAlign: section.contentType === "SUBTITULO" ? "center" : "left", color: "#4B2E1F", mb: 0.5, overflowWrap: "anywhere", }}>
                          {section.contentType === "SUBTITULO" ? "Título del acta" : section.title}
                        </Typography>
                        {section.contentType !== "SUBTITULO" && (
                          <Box sx={{ height: 4, borderBottom: "1px solid #EAD9C9", width: "100%", }} />
                        )}
                      </Box>
                    ))
                  }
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
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, width: "100%", }}>
                    <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: { xs: 35, sm: 43 }, height: { xs: 35, sm: 43 }, objectFit: "contain", flexShrink: 0, }} />
                    <Typography sx={{ fontSize: { xs: 8, sm: 10 }, fontWeight: 700, color: "#4B2E1F", letterSpacing: 0.4, textAlign: "right", lineHeight: 1.4, maxWidth: "80%", }}>
                      COMPAÑÍA DE ALIMENTOS COLOMBIANOS CALCO S.A.
                    </Typography>
                  </Box>
                  <Divider sx={{ my: 2, borderColor: "#EAD9C9", }} />
                  <Typography sx={{ fontSize: 12, color: "#4B2E1F", textAlign: "center", lineHeight: 1.5, overflowWrap: "anywhere", }}>
                    {selectedVersionDetail.name}
                  </Typography>
                </Box>
                {selectedVersionDetail.sections.length === 0 ? (
                  <Typography sx={{ color: "#A38B7A", fontSize: 13, textAlign: "center", mt: 8, }}>
                    Esta versión no tiene secciones.
                  </Typography>
                ) : (
                  [...selectedVersionDetail.sections]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((section) => (
                      <SectionPreview key={section.templateSectionId} section={toPreviewSection(section)} />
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