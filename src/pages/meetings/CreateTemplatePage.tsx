import { Alert, Box, Button, Checkbox, CircularProgress, Container, Divider, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography, } from "@mui/material";
import type { TemplateContentType, TemplateEditorSection, TemplateFieldType, TemplateFormField, TemplateScope, TemplateCreateRequest, TemplateSectionRequest, TemplateTextMode } from "../../models/template.model";
import { DEFAULT_TABLE_COLUMNS, TEMPLATE_CONTENT_TYPES, TEMPLATE_FIELD_TYPES, } from "../../models/template.model";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AddCircleOutlineOutlinedIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import ArrowDownwardOutlinedIcon from "@mui/icons-material/ArrowDownwardOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ArrowUpwardOutlinedIcon from "@mui/icons-material/ArrowUpwardOutlined";
import { solutionCenterService } from "../../services/solutionCenterService";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import { Link, useNavigate, useLocation, useParams, } from "react-router";
import type { SolutionCenter } from "../../models/solution-center.model";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import { templateService } from "../../services/templateService";
import { actaTypeService } from "../../services/actaTypeService";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import { getErrorMessage } from "../../services/errorService";
import type { ActaType } from "../../models/acta-type.model";
import { useEffect, useRef, useState } from "react";

const paperSx = {
  bgcolor: "#FFFDF8",
  border: "1px solid #E0CDBB",
  borderRadius: 3,
  p: { xs: 2, sm: 2.5 },
};

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "13px",
  },
};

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

const containedButtonSx = {
  bgcolor: "#4B2E1F",
  color: "#FFFFFF",
  borderRadius: "13px",
  textTransform: "none" as const,
  fontWeight: 700,
  "&:hover": {
    bgcolor: "#3A2318",
  },
};

const defaultTitles: Record<TemplateContentType, string> = {
  SUBTITULO: "Nuevo subtítulo",
  TEXTO: "Nueva sección de texto",
  LISTA: "Nueva lista",
  TABLA: "Nueva tabla",
  FORMULARIO: "Nuevo formulario",
  PARTICIPANTES: "Participantes",
};

export function SectionPreview({ section, }: { section: TemplateEditorSection; }) {
  if (section.contentType === "SUBTITULO") {
    return (
      <Typography sx={{ color: "#4B2E1F", fontSize: { xs: 18, sm: 20 }, fontWeight: 800, textAlign: "center", mt: 3, mb: 3, overflowWrap: "anywhere", }}>
        {section.title || "Subtítulo"}
      </Typography>
    );
  }
  return (
    <Box sx={{ mb: 3 }}>
      <Typography sx={{ color: "#4B2E1F", fontSize: 14, fontWeight: 800, mb: 1.5, borderBottom: "1px solid #E0CDBB", pb: 0.7,}}>
        {section.title || "Sección sin título"}
      </Typography>
      {section.contentType === "TEXTO" && (
        section.defaultText.trim() ? (
          <Typography sx={{ color: "#4B2E1F", fontSize: 12, lineHeight: 1.8, whiteSpace: "pre-wrap", overflowWrap: "anywhere", mb: 2, }}>
            {section.defaultText}
          </Typography>
        ) : (
          <Box sx={{ py: 1 }}>
            {[1, 2, 3].map((line) => (
              <Box key={line} sx={{ height: 8, mb: 1.5, borderBottom: "1px solid #EAD9C9", width: line === 3 ? "65%" : "100%", }} />
            ))}
          </Box>
        )
      )}
      {section.contentType === "LISTA" && (
        <Box component="ul" sx={{ pl: 3, my: 1, color: "#7A6252", fontSize: 12, "& li": { mb: 1 }, }}>
          <li>Primer elemento de la lista</li>
          <li>Segundo elemento de la lista</li>
          <li>Tercer elemento de la lista</li>
        </Box>
      )}
      {section.contentType === "TABLA" && (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{ minWidth: Math.max(260, section.tableColumns.length * 130), border: "1px solid #E0CDBB", "& .MuiTableCell-root": { border: "1px solid #E0CDBB", fontSize: 10, p: 0.8, },}}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                {section.tableColumns.map((column) => (
                  <TableCell key={column.key}>
                    <Box sx={{ fontWeight: 700 }}>
                      {column.label || "Sin nombre"}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {[1, 2].map((row) => (
                <TableRow key={row}>
                  {section.tableColumns.map((column) => (
                    <TableCell key={column.key}>
                      &nbsp;
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      {section.contentType === "FORMULARIO" && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", }, gap: 1.5, }}>
          {section.fields.map((field, index) => (
            <Box key={index} sx={{ border: "1px solid #E0CDBB", borderRadius: 1.5, minHeight: 52, p: 1, }}>
              <Typography sx={{ fontSize: 10, color: "#7A6252", }}>
                {field.label || "Campo sin nombre"}
                {field.required ? " *" : ""}
              </Typography>
              {field.type === "boolean" ? (
                <Box sx={{ display: "flex", alignItems: "center", }}>
                  <Checkbox disabled size="small"/>
                  <Typography sx={{ fontSize: 10 }}>
                    Sí / No
                  </Typography>
                </Box>
              ) : (
                <Typography sx={{ fontSize: 11, color: "#B7A69B", mt: 1, }}>
                  {field.type === "date" ? "dd/mm/aaaa" : field.type === "time" ? "hh:mm" : field.type === "number" ? "0" : "Escribir aquí..."}
                </Typography>
              )}
            </Box>
          ))}
        </Box>
      )}
      {section.contentType === "PARTICIPANTES" && (
        <Box sx={{ overflowX: "auto" }}>
          <Table size="small" sx={{ minWidth: 340, border: "1px solid #E0CDBB", "& .MuiTableCell-root": { fontSize: 10, p: 0.8, border: "1px solid #E0CDBB", },}}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                {[ "Usuario", "Nombre", "Correo", "¿Asistió?", ].map((title) => (
                  <TableCell key={title}>
                    <Box sx={{ fontWeight: 700 }}>
                      {title}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>
                  <Checkbox disabled size="small"/>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Box>
      )}
    </Box>
  );
}

export function CreateTemplatePage() {

  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [sections, setSections] = useState<TemplateEditorSection[]>([]);
  const [centers, setCenters] = useState<SolutionCenter[]>([]);
  const [scope, setScope] = useState<TemplateScope>("GLOBAL");
  const [actaTypes, setActaTypes] = useState<ActaType[]>([]);

  const [actaTypesLoading, setActaTypesLoading] = useState(true);
  const [centersLoading, setCentersLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);

  const [solutionCenterCode, setSolutionCenterCode] = useState("");
  const [actaTypesError, setActaTypesError] = useState("");
  const [centersError, setCentersError] = useState("");
  const [actaTypeId, setActaTypeId] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");

  const nextIdRef = useRef(0);

  const navigate = useNavigate();
  
  const { templateId: templateIdParam } = useParams<{ templateId: string }>();

  const isVersionMode = templateIdParam !== undefined;
  const templateId = Number(templateIdParam);

  const location = useLocation();

  const templateName = (location.state as { templateName?: string } | null)?.templateName;

  useEffect(() => {

    if (isVersionMode) {
      setActaTypesLoading(false);
      return;
    }

    let active = true;

    async function loadActaTypes() {
      setActaTypesLoading(true);
      setActaTypesError("");

      try {
        const response = await actaTypeService.getAll();

        if (!response.isSuccess || !Array.isArray(response.result)) {
          throw new Error(response.message || "No fue posible consultar los tipos de acta.");
        }

        if (active) {
          setActaTypes(response.result);
        }
      } catch (err) {
        if (active) {
          setActaTypesError(getErrorMessage(err));
          setActaTypes([]);
        }
      } finally {
        if (active) {
          setActaTypesLoading(false);
        }
      }
    }

    void loadActaTypes();

    return () => {
      active = false;
    };
  }, [isVersionMode]);

  useEffect(() => {

    if (scope !== "CENTRO")
      return;

    let active = true;
    
    async function loadCenters() {
      setCentersLoading(true);
      setCentersError("");

      try {
        const response = await solutionCenterService.getAll();

        if (!response.isSuccess) {
          throw new Error(response.message);
        }

        if (active) {
          setCenters(response.result ?? []);
        }
      } catch (err) {
        if (active) {
          setCentersError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setCentersLoading(false);
        }
      }
    }

    void loadCenters();

    return () => {
      active = false;
    };
  }, [scope]);
    
  const addSection = () => {
    const newSection: TemplateEditorSection = {
      id: String(++nextIdRef.current),
      title: defaultTitles.TEXTO,
      contentType: "TEXTO",
      isRequired: false,
      fields: [],
      textMode: "EDITABLE",
      tableColumns: [],
      defaultText: "",
    };

    setSections((current) => [...current, newSection]);
    setError("");
  };

  const updateSection = (id: string, patch: Partial<TemplateEditorSection>) => {
    setSections((current) => current.map((section) => section.id === id ? { ...section, ...patch } : section));
  };

  const changeSectionType = (section: TemplateEditorSection, contentType: TemplateContentType) => {
    updateSection(section.id, {
      contentType,
      title: defaultTitles[contentType],
      isRequired: contentType === "FORMULARIO",
      textMode: "EDITABLE",
      defaultText: "",
      fields:
        contentType === "FORMULARIO"
          ? [
              {
                key: "campo_1",
                label: "Nuevo campo",
                type: "text",
                required: true,
              },
            ]
          : [],
      tableColumns:
        contentType === "TABLA"
          ? DEFAULT_TABLE_COLUMNS.map((column) => ({ ...column }))
          : [],
    });
  };

  const removeSection = (id: string) => {
    setSections((current) => current.filter((section) => section.id !== id));
  };

  const moveSection = (id: string, direction: -1 | 1) => {
    setSections((current) => {
      const index = current.findIndex((section) => section.id === id);
      const nextIndex = index + direction;

      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const updated = [...current];

      [updated[index], updated[nextIndex]] = [ updated[nextIndex], updated[index], ];
      
      return updated;
    });
  };

  const addField = (sectionId: string) => {
    setSections((current) => current.map((section) => {

      if (section.id !== sectionId) {
          return section;
      }

      let number = 1;

      while (section.fields.some((field) => field.key === `campo_${number}`)) {
          number++;
      }

      const field: TemplateFormField = {
          key: `campo_${number}`,
          label: `Campo ${number}`,
          type: "text",
          required: false,
      };

      return { ...section, fields: [...section.fields, field], };
    }));
  };

  const updateField = (sectionId: string, fieldIndex: number, patch: Partial<TemplateFormField>) => {
    setSections((current) => current.map((section) => {

      if (section.id !== sectionId) {
          return section;
      }

      return { ...section, fields: section.fields.map((field, index) => index === fieldIndex ? { ...field, ...patch } : field), };
    }));
  };

  const removeField = (sectionId: string, fieldIndex: number) => {
    setSections((current) => current.map((section) => section.id === sectionId ? { ...section, fields: section.fields.filter((_, index) => index !== fieldIndex), } : section));
  };

  const addTableColumn = (sectionId: string) => {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId) return section;

        let number = 1;

        while (section.tableColumns.some((column) => column.key === `columna_${number}`)) {
          number++;
        }

        return {
          ...section,
          tableColumns: [
            ...section.tableColumns,
            {
              key: `columna_${number}`,
              label: `Columna ${number}`,
            },
          ],
        };
      })
    );
  };

  const removeTableColumn = (sectionId: string, columnIndex: number) => {
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              tableColumns: section.tableColumns.filter((_, index) => index !== columnIndex),
            }
          : section
      )
    );
  };

  const validateTemplate = (): string => {

    if (isVersionMode) {
      if (!Number.isSafeInteger(templateId) || templateId <= 0) {
        return "El identificador de la plantilla no es válido.";
      }
    } else {
      if (!name.trim()) {
        return "El nombre de la plantilla es obligatorio.";
      }

      if (name.trim().length > 200) {
        return "El nombre no puede superar los 200 caracteres.";
      }

      const typeId = Number(actaTypeId);

      if (!actaTypeId.trim() || !Number.isSafeInteger(typeId) || typeId <= 0 || !actaTypes.some((type) => type.actaTypeId === typeId)) {
        return "Debes seleccionar un tipo de acta válido.";
      }

      if (scope === "CENTRO" && !solutionCenterCode.trim()) {
        return "Debes seleccionar un centro de soluciones.";
      }

      if (scope === "CENTRO" && solutionCenterCode.trim().length > 64) {
        return "El código del centro no puede superar 64 caracteres.";
      }
    }

    if (sections.length === 0) {
      return "Debes agregar al menos una sección.";
    }

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];

      if (!section.title.trim()) {
        return `La sección ${i + 1} necesita un título.`;
      }

      if (section.title.trim().length > 200) {
        return `El título de la sección ${i + 1} es demasiado largo.`;
      }

      if (section.contentType === "TEXTO" && section.textMode === "FIXED" && !section.defaultText.trim()) {
        return `La sección ${i + 1} necesita un texto predeterminado.`;
      }

      if (section.contentType === "TABLA") {
        if (section.tableColumns.length === 0) {
          return `La tabla ${i + 1} debe tener al menos una columna.`;
        }

        const labels = new Set<string>();

        for (const column of section.tableColumns) {
          const label = column.label.trim();

          if (!label || label.length > 200) {
            return `Revisa los nombres de las columnas de la tabla ${i + 1}.`;
          }

          const normalized = label.toLocaleLowerCase("es");

          if (labels.has(normalized)) {
            return `La tabla ${i + 1} contiene columnas con nombres duplicados.`;
          }

          labels.add(normalized);
        }
      }

      if (section.contentType !== "FORMULARIO") {
        continue;
      }

      if (section.fields.length < 1 || section.fields.length > 100) {
        return `El formulario ${i + 1} debe tener entre 1 y 100 campos.`;
      }

      const keys = new Set<string>();

      for (const field of section.fields) {

        if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(field.key)) {
          return `El campo "${field.label}" tiene una clave inválida.`;
        }

        if (keys.has(field.key)) {
          return `El formulario contiene la clave duplicada "${field.key}".`;
        }

        keys.add(field.key);

        if (!field.label.trim() || field.label.length > 200) {
          return `Revisa la etiqueta del campo "${field.key}".`;
        }
      }
    }
    return "";
  };

  const handlePublish = async () => {

    if (publishing || published) return;

    const validationError = validateTemplate();

    if (validationError) {
      setError(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setError("");
    setPublishing(true);

    const sectionRequests: TemplateSectionRequest[] =
      sections.map((section, index) => ({
        title: section.title.trim(),
        contentType: section.contentType,
        sortOrder: index + 1,
        isRequired: section.contentType === "FORMULARIO" || section.contentType === "TEXTO" ? section.isRequired : false,
        configurationJson:
          section.contentType === "FORMULARIO"
            ? {
                fields: section.fields.map((field) => ({
                  key: field.key,
                  label: field.label.trim(),
                  type: field.type,
                  required: field.required,
                })),
              }
            : section.contentType === "TEXTO"
              ? {
                  mode: section.textMode,
                  defaultText: section.defaultText,
                }
              : section.contentType === "TABLA"
                ? {
                    columns: section.tableColumns.map((column) => ({
                      key: column.key,
                      label: column.label.trim(),
                    })),
                  }
                : null,
      }));

    try {
      if (isVersionMode) {
        const response = await templateService.createVersion(templateId, { sections: sectionRequests, });

        if (!response.isSuccess || !response.result?.templateVersionId) {
          throw new Error(response.message || "No fue posible crear la versión.");
        }

        setPublished(true);
        setResponseModal({
          type: "success",
          title: "Versión creada",
          message: `${response.message} ` + `Versión ${response.result.versionNumber}.`,
        });
      } else {
        const payload: TemplateCreateRequest = {
          actaTypeId: Number(actaTypeId),
          name: name.trim(),
          scope,
          solutionCenterCode: scope === "CENTRO" ? solutionCenterCode.trim() : null,
          sections: sectionRequests,
        };

        const response = await templateService.createWithVersion(payload);

        if (!response.isSuccess || !response.result?.templateId) {
          throw new Error(response.message || "No fue posible crear la plantilla.");
        }

        setPublished(true);
        setResponseModal({
          type: "success",
          title: "Plantilla publicada",
          message: `${response.message} ` + `Versión ${response.result.versionNumber}.`,
        });
      }
    } catch (err) {
      setResponseModal({
        type: "error",
        title: isVersionMode ? "No se pudo crear la versión" : "No se pudo publicar",
        message: getErrorMessage(err),
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleCloseResponse = () => {
    setResponseModal(null);

    if (published) {
      navigate("/actas/plantillas", { replace: true, });
    }
  };

  return (
    <Container maxWidth={false} sx={{ width: "100%", maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3 }, pb: 3, }}>
      <Stack sx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2, mb: 3,}}>
        <Stack sx={{ flexDirection: "row", alignItems: "center", gap: 1.3 }}>
          <NoteAddOutlinedIcon sx={{ color: "#4B2E1F", fontSize: { xs: 28, sm: 33 }, }}/>
            <Typography component="h1" sx={{ fontWeight: 750, fontSize: { xs: 24, sm: 28 }, color: "#4B2E1F", }}>
              {isVersionMode ? "Crear versión" : "Crear plantilla"}
            </Typography>
        </Stack>
        <Button component={Link} to="/actas/plantillas" startIcon={<ArrowBackOutlinedIcon />} variant="outlined" disabled={publishing} sx={{ ...outlinedButtonSx, px: 2.4 }}>
          Volver
        </Button>
      </Stack>
      {error && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      {!isVersionMode && (
        <Paper elevation={0} sx={{ ...paperSx, mb: 3 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 800, color: "#4B2E1F", mb: 3, }}>
            Información general
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "2fr 1fr", }, gap: 2.5, }}>
            <TextField
              label="Nombre de la plantilla" 
              value={name}
              required
              fullWidth
              disabled={publishing}
              sx={fieldSx}
              onChange={(event) =>
                setName(event.target.value)} 
                slotProps={{ htmlInput: { maxLength: 200 }, }}
            />
            <TextField
              select
              label="Tipo de acta"
              value={actaTypeId}
              required
              fullWidth
              disabled={publishing || actaTypesLoading || !!actaTypesError}
              sx={fieldSx}
              onChange={(event) => {
                  setActaTypeId(event.target.value);
                  setError("");
              }}
            >
              <MenuItem value="" disabled>
                Selecciona un tipo de acta
              </MenuItem>
              {actaTypes.map((type) => (
                <MenuItem key={type.actaTypeId} value={String(type.actaTypeId)}>
                  {type.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Alcance de la plantilla"
              value={scope}
              fullWidth
              required
              disabled={publishing}
              sx={fieldSx}
              onChange={(event) => {
                setScope(event.target.value as TemplateScope);
                setSolutionCenterCode("");
              }}
            >
              <MenuItem value="GLOBAL">
                Global
              </MenuItem>
              <MenuItem value="CENTRO">
                Centro de soluciones
              </MenuItem>
            </TextField>
            {scope === "CENTRO" && (
              <TextField
                select
                label="Centro de soluciones"
                value={solutionCenterCode}
                fullWidth
                required
                disabled={publishing || centersLoading}
                sx={fieldSx}
                onChange={(event) =>
                  setSolutionCenterCode(event.target.value)}
              >
                {centers.map((center) => (
                  <MenuItem key={center.solutionCenterId} value={center.solutionCenterCode}>
                    {center.solutionCenterCode} -{" "} {center.solutionCenterName}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Box>
          {actaTypesLoading && (
            <Typography sx={{ mt: 2, fontSize: 12, color: "text.secondary" }}>
              Consultando tipos de acta...
            </Typography>
          )}
          {actaTypesError && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {actaTypesError}
            </Alert>
          )}
          {!actaTypesLoading && !actaTypesError && actaTypes.length === 0 && (
            <Alert severity="info" sx={{ mt: 2 }}>
              No hay tipos de acta disponibles para crear una plantilla.
            </Alert>
          )}
          {scope === "CENTRO" && centersLoading && (
            <Typography sx={{ mt: 2, fontSize: 12, color: "text.secondary", }}>
              Consultando centros de soluciones...
            </Typography>
          )}
          {scope === "CENTRO" && centersError && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {centersError}
            </Alert>
          )}
        </Paper>
      )}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.05fr) minmax(0, 0.95fr)", }, gap: 3, alignItems: "start", }}>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 2.5, }}>
            <Button type="button" variant="outlined" startIcon={<AddCircleOutlineOutlinedIcon />} disabled={publishing} onClick={addSection} sx={{ ...outlinedButtonSx, px: 2.4, minHeight: 42, whiteSpace: "nowrap", }}>
              Agregar sección
            </Button>
          </Box>
          {sections.map((section, index) => (
            <Paper key={section.id} elevation={0} sx={{ ...paperSx, mb: 2.5, }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 2.5, }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, }}>
                  <ArticleOutlinedIcon sx={{ color: "#4B2E1F" }}/>
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", }}>
                    Sección {index + 1}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex" }}>
                  <Tooltip title="Subir sección">
                    <span>
                      <IconButton size="small" disabled={publishing || index === 0} onClick={() => moveSection(section.id, -1)}>
                        <ArrowUpwardOutlinedIcon />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Bajar sección">
                    <span>
                      <IconButton size="small" disabled={publishing || index === sections.length - 1} onClick={() => moveSection(section.id, 1)}>
                        <ArrowDownwardOutlinedIcon />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Eliminar sección">
                    <span>
                      <IconButton size="small" disabled={publishing} onClick={() => removeSection(section.id)} sx={{ color: "#C62828" }}>
                        <DeleteOutlineOutlinedIcon />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Box>
              </Box>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 1.3fr) minmax(0, 1fr)", }, gap: 2, }}>
                <TextField
                  label="Título de la sección"
                  value={section.title}
                  required
                  fullWidth
                  disabled={publishing}
                  sx={fieldSx}
                  onChange={(event) =>
                    updateSection(section.id, {
                    title: event.target.value,
                  })}
                  slotProps={{
                    htmlInput: { maxLength: 200 },
                  }}
                />
                <TextField
                  select
                  label="Tipo de contenido"
                  value={section.contentType}
                  fullWidth
                  disabled={publishing}
                  sx={fieldSx}
                  onChange={(event) =>
                    changeSectionType(section, event.target.value as TemplateContentType)
                    }
                >
                  {TEMPLATE_CONTENT_TYPES.map((item) => (
                    <MenuItem key={item.value} value={item.value}>
                      {item.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              {(section.contentType === "FORMULARIO" || section.contentType === "TEXTO") && (
                <Box sx={{ display: "flex", alignItems: "center", mt: 2 }}>
                  <Checkbox checked={section.isRequired} disabled={publishing} onChange={(event) => updateSection(section.id, { isRequired: event.target.checked, })} />
                  <Typography sx={{ fontSize: 13 }}>
                    Sección obligatoria
                  </Typography>
                </Box>
              )}
              {section.contentType === "TEXTO" && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
                    Configuración del texto
                  </Typography>
                  <TextField
                    select
                    label="Modalidad de texto"
                    value={section.textMode}
                    fullWidth
                    disabled={publishing}
                    sx={{ ...fieldSx, mb: 2 }}
                    onChange={(event) =>
                      updateSection(section.id, {
                        textMode: event.target.value as TemplateTextMode,
                      })
                    }
                  >
                    <MenuItem value="FIXED">
                      Predeterminado
                    </MenuItem>
                    <MenuItem value="EDITABLE">
                      Editable
                    </MenuItem>
                  </TextField>
                  <TextField
                    label={
                      section.textMode === "FIXED"
                        ? "Texto predeterminado"
                        : "Texto inicial (opcional)"
                    }
                    value={section.defaultText}
                    onChange={(event) =>
                      updateSection(section.id, {
                        defaultText: event.target.value,
                      })
                    }
                    required={section.textMode === "FIXED"}
                    multiline
                    minRows={4}
                    fullWidth
                    disabled={publishing}
                    sx={fieldSx}
                    helperText={
                      section.textMode === "FIXED"
                        ? "Este texto no podrá modificarse al diligenciar el acta."
                        : "El usuario podrá modificar este texto al diligenciar el acta."
                    }
                  />
                </Box>
              )}
              {section.contentType === "TABLA" && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
                    Columnas de la tabla
                  </Typography>
                  {section.tableColumns.map((column, columnIndex) => (
                    <Box key={column.key} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, }}>
                      <TextField
                        label={`Columna ${columnIndex + 1}`}
                        value={column.label}
                        fullWidth
                        size="small"
                        disabled={publishing}
                        sx={fieldSx}
                        slotProps={{
                          htmlInput: { maxLength: 200 },
                        }}
                        onChange={(event) =>
                          updateSection(section.id, {
                            tableColumns: section.tableColumns.map(
                              (item, index) =>
                                index === columnIndex
                                  ? { ...item, label: event.target.value }
                                  : item
                            ),
                          })
                        }
                      />
                      <Tooltip title="Eliminar columna">
                        <span>
                          <IconButton size="small" disabled={ publishing || section.tableColumns.length <= 1 } onClick={() => removeTableColumn(section.id, columnIndex) } sx={{ color: "#C62828" }}>
                            <DeleteOutlineOutlinedIcon />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Box>
                  ))}
                  <Button type="button" variant="outlined" startIcon={<AddCircleOutlineOutlinedIcon />} disabled={publishing} onClick={() => addTableColumn(section.id)} sx={outlinedButtonSx}>
                    Agregar columna
                  </Button>
                </Box>
              )}
              {section.contentType === "FORMULARIO" && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }}/>
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
                    Campos del formulario
                  </Typography>
                  {section.fields.map((field, fieldIndex) => (
                    <Box key={fieldIndex} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, p: 2, mb: 2, bgcolor: "#FFFBF7", }}>
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, }}>
                        <Typography sx={{ fontWeight: 700, color: "#4B2E1F", fontSize: 13, }}>
                          Campo {fieldIndex + 1}
                        </Typography>
                        <Tooltip title="Eliminar campo">
                          <span>
                            <IconButton size="small" disabled={publishing} onClick={() => removeField(section.id, fieldIndex)}>
                              <DeleteOutlineOutlinedIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Box>
                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", }, gap: 2, }}>
                        <TextField
                          label="Clave del campo"
                          value={field.key} 
                          fullWidth size="small"
                          disabled={publishing}
                          sx={fieldSx}
                          onChange={(event) =>
                            updateField(section.id, fieldIndex, { key: event.target.value })}
                        />
                        <TextField
                          label="Nombre visible"
                          value={field.label}
                          fullWidth
                          size="small"
                          disabled={publishing}
                          sx={fieldSx}
                          onChange={(event) =>
                            updateField(section.id, fieldIndex, { label: event.target.value })}
                        />
                        <TextField
                          select
                          label="Tipo de campo"
                          value={field.type}
                          fullWidth size="small"
                          disabled={publishing}
                          sx={fieldSx}
                          onChange={(event) =>
                            updateField(section.id, fieldIndex, { type: event.target.value as TemplateFieldType, })}
                        >
                          {TEMPLATE_FIELD_TYPES.map((item) => (
                            <MenuItem key={item.value} value={item.value}>
                              {item.label}
                            </MenuItem>))}
                        </TextField>
                        <Box sx={{ display: "flex", alignItems: "center", }}>
                          <Checkbox checked={field.required} disabled={publishing} onChange={(event) => updateField(section.id, fieldIndex, { required: event.target.checked, })}/>
                          <Typography sx={{ fontSize: 13 }}>
                            Obligatorio
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  ))}
                  <Button type="button" variant="outlined" startIcon={<AddCircleOutlineOutlinedIcon />} disabled={publishing || section.fields.length >= 100} onClick={() => addField(section.id)} sx={outlinedButtonSx}>
                    Agregar campo
                  </Button>
                </Box>
              )}
            </Paper>
          ))}
        </Box>
        <Paper id="vista-previa" elevation={0} sx={{ ...paperSx, position: { xs: "static", lg: "sticky", }, top: 16, minWidth: 0, alignSelf: "start", maxHeight: { lg: "calc(100dvh - 32px)", }, overflowY: { lg: "auto", },}}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, }}>
            <VisibilityOutlinedIcon sx={{ color: "#4B2E1F" }}/>
            <Typography sx={{ fontSize: 18, fontWeight: 800, color: "#4B2E1F", }}>
              Vista previa
            </Typography>
          </Box>
          <Box sx={{ bgcolor: "#FFFFFF", border: "1px solid #E0CDBB", boxShadow: "0 5px 20px rgba(75,46,31,0.10)", width: "100%", maxWidth: 520, mx: "auto", minHeight: { xs: 380, md: 620 }, p: { xs: 2, sm: 4 }, overflowWrap: "anywhere", }}>
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, width: "100%", }}>
                <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: { xs: 35, sm: 43 }, height: { xs: 35, sm: 43 }, objectFit: "contain", flexShrink: 0, }} />
                <Typography sx={{ fontSize: { xs: 8, sm: 10 }, fontWeight: 700, color: "#4B2E1F", letterSpacing: 0.4, textAlign: "right", lineHeight: 1.4, maxWidth: "80%", }}>
                  COMPAÑÍA DE ALIMENTOS COLOMBIANOS CALCO S.A.
                </Typography>
              </Box>
              <Divider sx={{ my: 2, borderColor: "#EAD9C9", }} />
              <Typography sx={{ fontSize: { xs: 12, sm: 12 }, color: "#4B2E1F", textAlign: "center", lineHeight: 1.5, overflowWrap: "anywhere", }}>
                {isVersionMode ? templateName || `Plantilla ${templateId}` : name || "NOMBRE DE LA PLANTILLA"}
              </Typography>
            </Box>
            {sections.length === 0 ? (
                <Typography sx={{ color: "#A38B7A", fontSize: 13, textAlign: "center", mt: 8, }}>
                  Agrega secciones para visualizar cómo quedaría tu plantilla.
                </Typography>
              ) : (
              sections.map((section) => (
                <SectionPreview key={section.id} section={section}/>
                ))
              )
            }
          </Box>
        </Paper>
      </Box>
      <Box sx={{ display: "flex", justifyContent: "flex-end", flexDirection: { xs: "column-reverse", sm: "row", }, gap: 2, mt: 3, mb: 2, }}>
        <Button component={Link} to="/actas/plantillas" variant="outlined" disabled={publishing} sx={outlinedButtonSx}>
          Cancelar
        </Button>
        <Button type="button" variant="contained" disabled={publishing || published} startIcon={publishing ? (<CircularProgress size={18} color="inherit"/>) : (<SendOutlinedIcon />)} onClick={() => void handlePublish()} sx={{ ...containedButtonSx, minWidth: 190, }}>
          {publishing ? "Publicando..." : published ? isVersionMode ? "Versión creada" : "Plantilla publicada" : isVersionMode ? "Crear versión" : "Publicar plantilla"}
        </Button>
      </Box>

      <ResponseModal data={responseModal} onClose={handleCloseResponse}/>
    </Container>
  );
}

export const CrearPlantillaPage = CreateTemplatePage;