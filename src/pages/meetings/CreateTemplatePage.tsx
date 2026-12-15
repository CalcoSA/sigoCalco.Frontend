import { Alert, Box, Button, Checkbox, CircularProgress, Container, Divider, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography, } from "@mui/material";
import type { TemplateContentType, TemplateEditorSection, TemplateFieldType, TemplateFormField, TemplateScope, TemplateCreateRequest, TemplateSectionRequest, TemplateTextMode } from "../../models/template.model";
import { DEFAULT_TABLE_COLUMNS, TEMPLATE_CONTENT_TYPES, TEMPLATE_FIELD_TYPES, resolveHeaderConfiguration, resolveTableColumns, resolveSignatureConfiguration } from "../../models/template.model";
import type { TemplateSigner, TemplateSignatureConfiguration, } from "../../models/template.model";
import { ResponseModal, type ResponseModalData, } from "../../components/common/ResponseModal";
import AddCircleOutlineOutlinedIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import ArrowDownwardOutlinedIcon from "@mui/icons-material/ArrowDownwardOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ArrowUpwardOutlinedIcon from "@mui/icons-material/ArrowUpwardOutlined";
import { solutionCenterService } from "../../services/solutionCenterService";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import type { TemplateVersionDetail } from "../../models/template.model";
import type { SolutionCenter } from "../../models/solution-center.model";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import { templateService } from "../../services/templateService";
import { actaTypeService } from "../../services/actaTypeService";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import { getErrorMessage } from "../../services/errorService";
import type { ActaType } from "../../models/acta-type.model";
import { Link, useNavigate, useParams, } from "react-router";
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
  ENCABEZADO: "Encabezado",
  SUBTITULO: "Nuevo subtítulo",
  TEXTO: "Nueva sección de texto",
  LISTA: "Nueva lista",
  TABLA: "Nueva tabla",
  FORMULARIO: "Nuevo formulario",
  PARTICIPANTES: "Participantes",
  FIRMA: "Firmas",
};

function formatTemplateDate(value: string): string {

  const utcValue = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(utcValue);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(date);
}

export function SectionPreview({ section, templateName, versionNumber, createdAt, }: { section: TemplateEditorSection; templateName?: string; versionNumber?: number; createdAt?: string; }) {
  if (section.contentType === "ENCABEZADO") {

    const borderColor = "#4B2E1F";

    const cellSx = {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      minWidth: 0,
      px: 0.8,
      py: 1,
      overflowWrap: "anywhere",
    } as const;

    const textSx = {
      color: "#4B2E1F",
      fontWeight: 700,
      fontSize: { xs: 8, sm: 10 },
      lineHeight: 1.4,
      overflowWrap: "anywhere",
    } as const;

    const formattedDate = createdAt
      ? formatTemplateDate(createdAt)
      : "—";

    return (
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "55px minmax(0, 1fr)", sm: "75px minmax(0, 1fr)", }, border: `1px solid ${borderColor}`, width: "100%", mb: 3, bgcolor: "#FFFFFF", }}>
        <Box sx={{ ...cellSx, borderRight: `1px solid ${borderColor}`, p: 1, }}>
          <Box component="img" src="/images/MonedaCrepes.png" alt="Crepes & Waffles" sx={{ width: { xs: 40, sm: 55 }, maxWidth: "100%", height: "auto", objectFit: "contain", }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ ...cellSx, minHeight: 34, borderBottom: `1px solid ${borderColor}`, }}>
            <Typography sx={textSx}>
              {section.header?.macroprocess.trim() || "MACROPROCESO"}
            </Typography>
          </Box>
          <Box sx={{ ...cellSx, minHeight: 34, borderBottom: `1px solid ${borderColor}`, }}>
            <Typography sx={{ ...textSx, fontSize: { xs: 9, sm: 12 }, fontWeight: 800, }}>
              {templateName?.trim() || "NOMBRE DE LA PLANTILLA"}
            </Typography>
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 0.8fr)", }}>
            <Box sx={{ ...cellSx, borderRight: `1px solid ${borderColor}`, }}>
              <Typography sx={{ ...textSx, fontSize: { xs: 7, sm: 9 }, fontWeight: 500, }}>
                <strong>
                  Código:
                </strong>{" "}
                {section.header?.code.trim() || "—"}
              </Typography>
            </Box>
            <Box sx={{ ...cellSx, borderRight: `1px solid ${borderColor}`, }}>
              <Typography sx={{ ...textSx, fontSize: { xs: 7, sm: 9 }, fontWeight: 500, }}>
                <strong>
                  Fecha:
                </strong>{" "}
                {formattedDate}
              </Typography>
            </Box>
            <Box sx={cellSx}>
              <Typography sx={{ ...textSx, fontSize: { xs: 7, sm: 9 }, fontWeight: 500, }}>
                <strong>
                  Versión:
                </strong>{" "}
                {versionNumber !== undefined ? String(versionNumber).padStart(2, "0") : "—"}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    );
  }
  if (section.contentType === "SUBTITULO") {
    return (
      <Typography sx={{ color: "#4B2E1F", fontSize: { xs: 18, sm: 20 }, fontWeight: 800, textAlign: "center", mt: 3, mb: 3, overflowWrap: "anywhere", }}>
        {section.title || "Subtítulo"}
      </Typography>
    );
  }

  return (
    <Box sx={{ mb: 3 }}>
      {section.title.trim() && (
        <Typography sx={{ color: "#4B2E1F", fontSize: 14, fontWeight: 800, mb: 1.5, borderBottom: "1px solid #E0CDBB", pb: 0.7, }}>
          {section.title}
        </Typography>
      )}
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
      {section.contentType === "FIRMA" && (
        <Box sx={{ display: "grid", gridTemplateColumns: `repeat(${ section.signature?.columns ?? 2 }, minmax(0, 1fr))`, columnGap: 2, rowGap: 3, mt: 2, }}>
          {(section.signature?.signers ?? []).map((signer) => (
            <Box key={signer.key} sx={{ minWidth: 0, textAlign: "center", }}>
              <Box sx={{ height: 65, display: "flex", alignItems: "center", justifyContent: "center", borderBottom: "1px solid #4B2E1F", mb: 1, }}>
                <Typography sx={{ color: "#B7A69B", fontSize: 9, fontStyle: "italic", }}>
                  Espacio para firma
                </Typography>
              </Box>
              <Typography sx={{ color: "#4B2E1F", fontWeight: 700, fontSize: 10, overflowWrap: "anywhere", mb: 1, }}>
                {signer.label.trim() || "Firmante"} {signer.required ? " *" : ""}
              </Typography>
              {signer.requireName && (
                <Box sx={{ display: "flex", alignItems: "flex-end", gap: 0.5, mb: 1, }}>
                  <Typography sx={{ fontSize: 9, color: "#4B2E1F" }}>
                    Nombre:
                  </Typography>
                  <Box sx={{ flex: 1, minWidth: 0, borderBottom: "1px solid #A38B7A", }} />
                </Box>
              )}
              {signer.requireIdentification && (
                <Box sx={{ display: "flex", alignItems: "flex-end", gap: 0.5, }}>
                  <Typography sx={{ fontSize: 9, color: "#4B2E1F" }}>
                    Identificación:
                  </Typography>
                  <Box sx={{ flex: 1, minWidth: 0, borderBottom: "1px solid #A38B7A", }} />
                </Box>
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

  const [versionContext, setVersionContext] = useState<TemplateVersionDetail | null>(null);
  const [responseModal, setResponseModal] = useState<ResponseModalData | null>(null);
  const [sections, setSections] = useState<TemplateEditorSection[]>([]);
  const [centers, setCenters] = useState<SolutionCenter[]>([]);
  const [scope, setScope] = useState<TemplateScope>("GLOBAL");
  const [actaTypes, setActaTypes] = useState<ActaType[]>([]);

  const [versionContextLoading, setVersionContextLoading] = useState(false);
  const [actaTypesLoading, setActaTypesLoading] = useState(true);
  const [centersLoading, setCentersLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);

  const [versionContextError, setVersionContextError] = useState("");
  const [solutionCenterCode, setSolutionCenterCode] = useState("");
  const [actaTypesError, setActaTypesError] = useState("");
  const [centersError, setCentersError] = useState("");
  const [actaTypeId, setActaTypeId] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");

  const nextIdRef = useRef(0);

  const navigate = useNavigate();

  const hasHeader = sections.some((section) => section.contentType === "ENCABEZADO");
  
  const { templateId: templateIdParam } = useParams<{ templateId: string }>();

  const isVersionMode = templateIdParam !== undefined;
  const templateId = Number(templateIdParam);
  
  const nextVersionNumber = isVersionMode ? versionContext ? versionContext.versionNumber + 1 : undefined : 1;
  const currentActaTypeId = isVersionMode ? versionContext?.actaTypeId : Number(actaTypeId);
  const currentTemplateName = isVersionMode ? versionContext?.name ?? "" : name;  
  const isAdministrativeActa = currentActaTypeId === 3;

  useEffect(() => {
    if (!isVersionMode) {
      setVersionContext(null);
      setVersionContextLoading(false);
      setVersionContextError("");
      return;
    }

    let active = true;

    const loadVersionContext = async () => {
      setVersionContextLoading(true);
      setVersionContextError("");
      setVersionContext(null);

      try {
        if (!Number.isSafeInteger(templateId) || templateId <= 0) {
          throw new Error("El identificador de la plantilla no es válido.");
        }

        const versionsResponse = await templateService.getVersions(templateId);

        if (!versionsResponse.isSuccess || !Array.isArray(versionsResponse.result)) {
          throw new Error(versionsResponse.message || "No fue posible consultar las versiones.");
        }

        const latestVersion = [...versionsResponse.result]
          .sort((a, b) => b.versionNumber - a.versionNumber)[0];

        if (!latestVersion) {
          throw new Error("La plantilla no tiene versiones disponibles.");
        }

        const detailResponse = await templateService.getVersionById(latestVersion.templateVersionId);

        if (!detailResponse.isSuccess || !detailResponse.result) {
          throw new Error(detailResponse.message || "No fue posible consultar la plantilla.");
        }

        if (active) {
          const detail = detailResponse.result;

          const loadedSections: TemplateEditorSection[] = [
            ...detail.sections,
          ]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((section, index) => {
              const configuration = section.configurationJson;

              return {
                id: String(index + 1),
                title: section.title,
                contentType: section.contentType,
                isRequired: section.isRequired,
                fields:
                  section.contentType === "FORMULARIO" &&
                  configuration &&
                  "fields" in configuration
                    ? configuration.fields.map((field) => ({
                        ...field,
                      }))
                    : [],
                textMode:
                  section.contentType === "TEXTO" &&
                  configuration &&
                  "mode" in configuration
                    ? configuration.mode
                    : "EDITABLE",
                defaultText:
                  section.contentType === "TEXTO" &&
                  configuration &&
                  "defaultText" in configuration
                    ? configuration.defaultText
                    : "",
                tableColumns:
                  section.contentType === "TABLA"
                    ? resolveTableColumns(configuration).map(
                        (column) => ({ ...column })
                      )
                    : [],
                header:
                  section.contentType === "ENCABEZADO"
                    ? resolveHeaderConfiguration(configuration)
                    : undefined,
                signature:
                  section.contentType === "FIRMA"
                    ? structuredClone(
                        resolveSignatureConfiguration(configuration)
                      )
                    : undefined,
              };
            });

          nextIdRef.current = loadedSections.length;

          setSections(loadedSections);

          setVersionContext(detail);
        }
      } catch (err) {
        if (active) {
          setVersionContextError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setVersionContextLoading(false);
        }
      }
    };

    void loadVersionContext();

    return () => {
      active = false;
    };
  }, [isVersionMode, templateId]);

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

  const updateHeader = (sectionId: string, field: "macroprocess" | "code", value: string) => {
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              header: {
                macroprocess: section.header?.macroprocess ?? "",
                code: section.header?.code ?? "",
                [field]: value,
              },
            }
          : section
      )
    );
  };
  
  const updateSignature = (sectionId: string, patch: Partial<TemplateSignatureConfiguration>) => {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId || !section.signature) {
          return section;
        }

        const signature = {
          ...section.signature,
          ...patch,
        };

        return {
          ...section,
          signature,
          isRequired: signature.signers.some(
            (signer) => signer.required
          ),
        };
      })
    );
  };

  const addSigner = (sectionId: string) => {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId || !section.signature) {
          return section;
        }

        const signers = section.signature.signers;

        if (signers.length >= 20) {
          return section;
        }

        let number = 1;

        while (signers.some((signer) => signer.key.toLowerCase() === `firmante_${number}`)) {
          number++;
        }

        const newSigner: TemplateSigner = {
          key: `firmante_${number}`,
          label: `Firmante ${number}`,
          required: true,
          requireName: true,
          requireIdentification: true,
        };

        const updatedSigners = [
          ...signers,
          newSigner,
        ];

        return {
          ...section,
          signature: {
            ...section.signature,
            signers: updatedSigners,
          },
          isRequired: updatedSigners.some(
            (signer) => signer.required
          ),
        };
      })
    );
  };

  const updateSigner = (sectionId: string, signerKey: string, patch: Partial<Omit<TemplateSigner, "key">>) => {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId || !section.signature) {
          return section;
        }

        const signers = section.signature.signers.map(
          (signer) =>
            signer.key === signerKey
              ? { ...signer, ...patch }
              : signer
        );

        return {
          ...section,
          signature: {
            ...section.signature,
            signers,
          },
          isRequired: signers.some(
            (signer) => signer.required
          ),
        };
      })
    );
  };

  const removeSigner = (sectionId: string, signerKey: string) => {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId || !section.signature || section.signature.signers.length <= 1) {
          return section;
        }

        const signers = section.signature.signers.filter((signer) => signer.key !== signerKey);

        return {
          ...section,
          signature: {
            ...section.signature,
            signers,
          },
          isRequired: signers.some(
            (signer) => signer.required
          ),
        };
      })
    );
  };

  const changeSectionType = (section: TemplateEditorSection, contentType: TemplateContentType) => {

    if (contentType === "ENCABEZADO") {

      if (!isAdministrativeActa) {
        setError("El encabezado solo está disponible para actas administrativas.");
        return;
      }

      if (sections.some((item) => item.contentType === "ENCABEZADO" && item.id !== section.id)) {
        setError("La plantilla solo puede tener un encabezado.");
        return;
      }

      setSections((current) => {
        const updatedSection: TemplateEditorSection = {
          ...section,
          title: "Encabezado",
          contentType: "ENCABEZADO",
          isRequired: false,
          textMode: "EDITABLE",
          defaultText: "",
          fields: [],
          tableColumns: [],
          signature: undefined,
          header: {
            macroprocess: "",
            code: "",
          },
        };

        return [
          updatedSection,
          ...current.filter((item) => item.id !== section.id),
        ];
      });

      setError("");
      return;
    }

    updateSection(section.id, {
      contentType,
      title: defaultTitles[contentType],
      isRequired: contentType === "FORMULARIO" || contentType === "FIRMA",
      textMode: "EDITABLE",
      defaultText: "",
      header: undefined,
      signature:
        contentType === "FIRMA"
          ? {
              columns: 2,
              signers: [
                {
                  key: "firmante_1",
                  label: "Firmante 1",
                  required: true,
                  requireName: true,
                  requireIdentification: true,
                },
              ],
            }
          : undefined,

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

    setError("");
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

      if (current[index].contentType === "ENCABEZADO" || current[nextIndex].contentType === "ENCABEZADO") {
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

      if (versionContextLoading) {
        return "Espera mientras se consulta la plantilla.";
      }

      if (versionContextError || !versionContext) {
        return versionContextError || "No fue posible obtener la información de la plantilla.";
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

    const headers = sections.filter((section) => section.contentType === "ENCABEZADO");

    if (headers.length > 1) {
      return "La plantilla solo puede tener un encabezado.";
    }

    if (headers.length === 1) {

      if (!isAdministrativeActa) {
        return "El encabezado solo está disponible para actas administrativas.";
      }

      if (sections[0].contentType !== "ENCABEZADO") {
        return "El encabezado debe ser la primera sección.";
      }

      const header = headers[0].header;

      if (!header?.macroprocess.trim()) {
        return "El macroproceso del encabezado es obligatorio.";
      }

      if (header.macroprocess.trim().length > 200) {
        return "El macroproceso no puede superar los 200 caracteres.";
      }

      if (!header.code.trim()) {
        return "El código documental del encabezado es obligatorio.";
      }

      if (header.code.trim().length > 50) {
        return "El código documental no puede superar los 50 caracteres.";
      }

      if (headers[0].isRequired) {
        return "El encabezado no puede ser una sección diligenciable.";
      }
    }

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];

      if (section.contentType === "SUBTITULO" && !section.title.trim()) {
        return `La sección ${i + 1} necesita un subtítulo.`;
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

      if (section.contentType === "FIRMA") {
        const signature = section.signature;

        if (!signature) {
          return `La sección ${i + 1} necesita una configuración de firmas.`;
        }

        if (!Number.isInteger(signature.columns) || signature.columns < 1 || signature.columns > 3) {
          return `La sección ${i + 1} debe tener entre 1 y 3 columnas.`;
        }

        if (signature.signers.length < 1 || signature.signers.length > 20) {
          return `La sección ${i + 1} debe tener entre 1 y 20 firmantes.`;
        }

        const keys = new Set<string>();

        for (const signer of signature.signers) {
          if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(signer.key)) {
            return `La sección ${i + 1} contiene una clave de firmante inválida.`;
          }

          const normalizedKey = signer.key.toLowerCase();

          if (keys.has(normalizedKey)) {
            return `La sección ${i + 1} contiene firmantes con claves duplicadas.`;
          }

          keys.add(normalizedKey);

          if (!signer.label.trim() || signer.label.trim().length > 200) {
            return `Revisa el nombre visible del firmante en la sección ${i + 1}.`;
          }
        }

        const hasRequiredSigners = signature.signers.some((signer) => signer.required);

        if (section.isRequired !== hasRequiredSigners) {
          return `Revisa las firmas obligatorias de la sección ${i + 1}.`;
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
      sections.map((section, index) => {

        let configurationJson:
          TemplateSectionRequest["configurationJson"] = null;

        switch (section.contentType) {

          case "ENCABEZADO":
            configurationJson = {
              macroprocess: section.header?.macroprocess.trim() ?? "",
              code: section.header?.code.trim() ?? "",
            };
            break;

          case "FORMULARIO":
            configurationJson = {
              fields: section.fields.map((field) => ({
                key: field.key,
                label: field.label.trim(),
                type: field.type,
                required: field.required,
              })),
            };
            break;

          case "TEXTO":
            configurationJson = {
              mode: section.textMode,
              defaultText: section.defaultText,
            };
            break;

          case "TABLA":
            configurationJson = {
              columns: section.tableColumns.map((column) => ({
                key: column.key,
                label: column.label.trim(),
              })),
            };
            break;

          case "FIRMA":
            configurationJson = {
              columns: section.signature?.columns ?? 2,

              signers: (section.signature?.signers ?? []).map(
                (signer) => ({
                  key: signer.key,
                  label: signer.label.trim(),
                  required: signer.required,
                  requireName: signer.requireName,
                  requireIdentification: signer.requireIdentification,
                })
              ),
            };
            break;

          default:
            configurationJson = null;
            break;
        }

        return {
          title: section.title.trim(),
          contentType: section.contentType,
          sortOrder: index + 1,

          isRequired:
            section.contentType === "FIRMA"
              ? section.signature?.signers.some((signer) => signer.required) ?? false
              : section.contentType === "FORMULARIO" ||
                section.contentType === "TEXTO"
                  ? section.isRequired
                  : false,

          configurationJson,
        };
      });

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
      {isVersionMode && (
        <Paper elevation={0} sx={{ ...paperSx, mb: 3 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
            Información de la plantilla
          </Typography>
          {versionContextLoading ? (
            <CircularProgress size={24} sx={{ color: "#4B2E1F" }} />
          ) : versionContextError ? (
            <Alert severity="error">
              {versionContextError}
            </Alert>
          ) : versionContext ? (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "2fr 1fr 1fr", }, gap: 2, }}>
              <TextField
                label="Nombre de la plantilla"
                value={versionContext.name}
                fullWidth
                slotProps={{ input: { readOnly: true } }}
                sx={fieldSx}
              />
              <TextField
                label="Tipo de acta"
                value={versionContext.actaTypeName}
                fullWidth
                slotProps={{ input: { readOnly: true } }}
                sx={fieldSx}
              />
              <TextField
                label="Nueva versión"
                value={nextVersionNumber ?? ""}
                fullWidth
                slotProps={{ input: { readOnly: true } }}
                sx={fieldSx}
              />
            </Box>
          ) : null}
        </Paper>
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
                const value = event.target.value;

                if (Number(value) !== 3 && sections.some((section) => section.contentType === "ENCABEZADO")) {
                  setError("Elimina la sección Encabezado antes de cambiar el tipo de acta.");
                  return;
                }

                setActaTypeId(value);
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
            <Button type="button" variant="outlined" startIcon={<AddCircleOutlineOutlinedIcon />} disabled={ publishing || (isVersionMode && !versionContext) } onClick={addSection} sx={{ ...outlinedButtonSx, px: 2.4, minHeight: 42, whiteSpace: "nowrap", }}>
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
                      <IconButton size="small" disabled={ publishing || index === 0 || section.contentType === "ENCABEZADO" || sections[index - 1]?.contentType === "ENCABEZADO" } onClick={() => moveSection(section.id, -1)}>
                        <ArrowUpwardOutlinedIcon />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Bajar sección">
                    <span>
                      <IconButton size="small" disabled={ publishing || index === sections.length - 1 || section.contentType === "ENCABEZADO" || sections[index + 1]?.contentType === "ENCABEZADO" } onClick={() => moveSection(section.id, 1)}>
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
                  required={section.contentType === "SUBTITULO"}
                  fullWidth
                  disabled={
                    publishing ||
                    section.contentType === "ENCABEZADO"
                  }
                  sx={fieldSx}
                  onChange={(event) =>
                    updateSection(section.id, {
                      title: event.target.value,
                    })
                  }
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
                  {TEMPLATE_CONTENT_TYPES
                    .filter((item) => {

                      if (item.value !== "ENCABEZADO") {
                        return true;
                      }

                      if (section.contentType === "ENCABEZADO") {
                        return true;
                      }

                      if (!isAdministrativeActa) {
                        return false;
                      }

                      return !sections.some(
                        (current) => current.contentType === "ENCABEZADO"
                      );
                    })
                    .map((item) => (
                      <MenuItem key={item.value} value={item.value}>
                        {item.label}
                      </MenuItem>
                    ))
                  }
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
              {section.contentType === "ENCABEZADO" && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
                    Configuración del encabezado
                  </Typography>
                  <Box sx={{ display: "grid", gap: 2 }}>
                    <TextField
                      label="Macroproceso"
                      value={section.header?.macroprocess ?? ""}
                      placeholder="Ej. GESTIÓN PROCESO DISCIPLINARIO"
                      required
                      fullWidth
                      disabled={publishing}
                      sx={fieldSx}
                      slotProps={{
                        htmlInput: { maxLength: 200 },
                      }}
                      onChange={(event) =>
                        updateHeader(
                          section.id,
                          "macroprocess",
                          event.target.value
                        )
                      }
                    />
                    <TextField
                      label="Código documental"
                      value={section.header?.code ?? ""}
                      placeholder="Ej. CSE-F-CAC-06"
                      required
                      fullWidth
                      disabled={publishing}
                      sx={fieldSx}
                      slotProps={{
                        htmlInput: { maxLength: 50 },
                      }}
                      onChange={(event) =>
                        updateHeader(
                          section.id,
                          "code",
                          event.target.value
                        )
                      }
                    />
                  </Box>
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
              {section.contentType === "FIRMA" && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 2 }} />
                  <Typography sx={{ fontWeight: 800, color: "#4B2E1F", mb: 2, }}>
                    Configuración de firmas
                  </Typography>
                  <TextField
                    select
                    label="Firmas por fila"
                    value={section.signature?.columns ?? 2}
                    fullWidth
                    disabled={publishing}
                    sx={{ ...fieldSx, mb: 2 }}
                    onChange={(event) =>
                      updateSignature(section.id, {
                        columns: Number(event.target.value),
                      })
                    }
                  >
                    <MenuItem value={1}>
                      1 firma por fila
                    </MenuItem>
                    <MenuItem value={2}>
                      2 firmas por fila
                    </MenuItem>
                    <MenuItem value={3}>
                      3 firmas por fila
                    </MenuItem>
                  </TextField>
                  {(section.signature?.signers ?? []).map(
                    (signer, signerIndex) => (
                      <Box key={signer.key} sx={{ border: "1px solid #E0CDBB", borderRadius: 2, p: 2, mb: 2, bgcolor: "#FFFBF7", }}>
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2, }}>
                          <Typography sx={{ fontWeight: 700, color: "#4B2E1F", fontSize: 13, }}>
                            Firmante {signerIndex + 1}
                          </Typography>
                          <Tooltip title="Eliminar firmante">
                            <span>
                              <IconButton size="small" disabled={ publishing || (section.signature?.signers.length ?? 0) <= 1 } onClick={() => removeSigner(section.id, signer.key)} sx={{ color: "#C62828" }}>
                                <DeleteOutlineOutlinedIcon />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Box>
                        <TextField
                          label="Nombre visible del firmante"
                          placeholder="Ej. Gerente / Jefe de centro"
                          value={signer.label}
                          fullWidth
                          required
                          size="small"
                          disabled={publishing}
                          sx={{ ...fieldSx, mb: 1 }}
                          slotProps={{
                            htmlInput: { maxLength: 200 },
                          }}
                          onChange={(event) =>
                            updateSigner(section.id, signer.key, {
                              label: event.target.value,
                            })
                          }
                        />
                        <Box sx={{ display: "flex", alignItems: "center", }}>
                          <Checkbox checked={signer.required} disabled={publishing} onChange={(event) => updateSigner(section.id, signer.key, { required: event.target.checked, })} />
                          <Typography sx={{ fontSize: 13 }}>
                            Firma obligatoria
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", }}>
                          <Checkbox checked={signer.requireName} disabled={publishing} onChange={(event) => updateSigner(section.id, signer.key, { requireName: event.target.checked, })} />
                          <Typography sx={{ fontSize: 13 }}>
                            Solicitar nombre del firmante
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", }}>
                          <Checkbox checked={signer.requireIdentification} disabled={publishing} onChange={(event) => updateSigner(section.id, signer.key, { requireIdentification: event.target.checked, })} />
                          <Typography sx={{ fontSize: 13 }}>
                            Solicitar identificación
                          </Typography>
                        </Box>
                      </Box>
                    )
                  )}
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<AddCircleOutlineOutlinedIcon />}
                    disabled={
                      publishing ||
                      (section.signature?.signers.length ?? 0) >= 20
                    }
                    onClick={() => addSigner(section.id)}
                    sx={outlinedButtonSx}
                  >
                    Agregar firmante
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
                        {currentTemplateName || "NOMBRE DE LA PLANTILLA"}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              )}
            </Box>
            {sections.length === 0 ? (
                <Typography sx={{ color: "#A38B7A", fontSize: 13, textAlign: "center", mt: 8, }}>
                  Agrega secciones para visualizar cómo quedaría tu plantilla.
                </Typography>
              ) : (
                sections.map((section) => (
                  <SectionPreview key={section.id} section={section} templateName={currentTemplateName} versionNumber={nextVersionNumber} createdAt={new Date().toISOString()} />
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
        <Button type="button" variant="contained" disabled={ publishing || published || (isVersionMode && !versionContext) } startIcon={publishing ? (<CircularProgress size={18} color="inherit"/>) : (<SendOutlinedIcon />)} onClick={() => void handlePublish()} sx={{ ...containedButtonSx, minWidth: 190, }}>
          {publishing ? "Publicando..." : published ? isVersionMode ? "Versión creada" : "Plantilla publicada" : isVersionMode ? "Crear versión" : "Publicar plantilla"}
        </Button>
      </Box>

      <ResponseModal data={responseModal} onClose={handleCloseResponse}/>
    </Container>
  );
}

export const CrearPlantillaPage = CreateTemplatePage;