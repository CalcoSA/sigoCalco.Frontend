import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import AddCircleOutlineOutlinedIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { userService } from "../../services/userService";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import type { ActaMeetingModality, ActaParticipantType, } from "../../models/acta.model";
import type {
  TemplateCreatedSection,
  TemplateFormField,
  TemplateVersionDetail,
} from "../../models/template.model";

import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";

import type {
  ActaCreateRequest,
  ActaCreateResult,
  ActaJsonValue,
  ActaParticipantInput,
  ActaSectionInput,
} from "../../models/acta.model";

import { actaService } from "../../services/actaService";

import { resolveTableColumns } from "../../models/template.model";
import { templateService } from "../../services/templateService";
import { getErrorMessage } from "../../services/errorService";

import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";

// ======================================================
// ESTILOS
// ======================================================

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

// ======================================================
// ESTADO DE CADA TIPO DE SECCIÓN
// ======================================================

type FormValue = string | boolean | null;

type TableRowValue = Record<string, string>;

interface ParticipantDraft {
  id: string;
  participantType: ActaParticipantType;
  userLogin: string;
  userName: string;
  email: string;
  attended: boolean;
  verified: boolean;
  loading: boolean;
  error: string;
}

// ======================================================
// ESTADO DE LA REUNIÓN ASOCIADA
// ======================================================

interface MeetingDraft {
  hasMeeting: boolean;
  modality: ActaMeetingModality;
  startAt: string;
  endAt: string;
  timeZone: string;
  locationDescription: string;
  reserveRoom: boolean;
  externalRoomId: string;
}

const initialMeetingDraft: MeetingDraft = {
  hasMeeting: false,
  modality: "PRESENCIAL",
  startAt: "",
  endAt: "",
  timeZone: "America/Bogota",
  locationDescription: "",
  reserveRoom: false,
  externalRoomId: "",
};

function createEmptyParticipant(): ParticipantDraft {
  return {
    id: crypto.randomUUID(),
    participantType: "INTERNO",
    userLogin: "",
    userName: "",
    email: "",
    attended: false,
    verified: false,
    loading: false,
    error: "",
  };
}

type SectionDraft =
  | {
      kind: "SUBTITULO" | "TEXTO";
      text: string;
    }
  | {
      kind: "FORMULARIO";
      values: Record<string, FormValue>;
    }
  | {
      kind: "LISTA";
      items: string[];
    }
  | {
      kind: "TABLA";
      rows: TableRowValue[];
    }
  | {
      kind: "PARTICIPANTES";
      participants: ParticipantDraft[];
    };

type ActaDrafts = Record<number, SectionDraft>;

// ======================================================
// LEER CONFIGURACIÓN DE FORMULARIO
// ======================================================

function getFormFields(
  section: TemplateCreatedSection
): TemplateFormField[] {
  const configuration = section.configurationJson;

  if (
    section.contentType === "FORMULARIO" &&
    configuration &&
    "fields" in configuration
  ) {
    return configuration.fields;
  }

  return [];
}

// ======================================================
// LEER CONFIGURACIÓN DE TEXTO
// ======================================================

function getTextSettings(
  section: TemplateCreatedSection
) {
  const configuration = section.configurationJson;

  if (
    section.contentType === "TEXTO" &&
    configuration &&
    "mode" in configuration
  ) {
    return configuration;
  }

  // Compatibilidad con plantillas históricas.
  return {
    mode: "EDITABLE" as const,
    defaultText: "",
  };
}

// ======================================================
// CREAR ESTADO INICIAL SEGÚN CONTENT TYPE
// ======================================================

function createInitialDraft(
  section: TemplateCreatedSection
): SectionDraft {
  switch (section.contentType) {
    case "SUBTITULO":
      return {
        kind: "SUBTITULO",
        text: "",
      };

    case "TEXTO":
      return {
        kind: "TEXTO",
        text: getTextSettings(section).defaultText,
      };

    case "FORMULARIO": {
      const values: Record<string, FormValue> = {};

      getFormFields(section).forEach((field) => {
        values[field.key] =
          field.type === "boolean" ? null : "";
      });

      return {
        kind: "FORMULARIO",
        values,
      };
    }

    case "LISTA":
      return {
        kind: "LISTA",
        items: [""],
      };

    case "TABLA": {
      const columns = resolveTableColumns(
        section.configurationJson
      );

      const emptyRow: TableRowValue = {};

      columns.forEach((column) => {
        emptyRow[column.key] = "";
      });

      return {
        kind: "TABLA",
        rows: [emptyRow],
      };
    }

    case "PARTICIPANTES":
      return {
        kind: "PARTICIPANTES",
        participants: [createEmptyParticipant()],
      };
    
    default:
      throw new Error(
        `Tipo de sección aún no implementado: ${section.contentType}`
      );
  }
}

function createInitialDrafts(
  sections: TemplateCreatedSection[]
): ActaDrafts {
  const drafts: ActaDrafts = {};

  sections.forEach((section) => {
    drafts[section.templateSectionId] =
      createInitialDraft(section);
  });

  return drafts;
}


function toMeetingIsoDateTime(
  value: string,
  timeZone: string
): string {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);

  if (!match) {
    throw new Error("La fecha y hora de la reunión no son válidas.");
  }

  const [, year, month, day, hour, minute] = match;

  const wallTime = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  if (!Number.isFinite(wallTime)) {
    throw new Error("La fecha de reunión no es válida.");
  }

  let formatter: Intl.DateTimeFormat;

  try {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new Error("La zona horaria de la reunión no es válida.");
  }

  const getWallTime = (milliseconds: number): number => {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(milliseconds))
        .map((part) => [part.type, part.value])
    );

    return Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute)
    );
  };

  let instant = wallTime;

  for (let index = 0; index < 4; index++) {
    instant += wallTime - getWallTime(instant);
  }

  if (getWallTime(instant) !== wallTime) {
    throw new Error(
      "La hora seleccionada no existe en esa zona horaria."
    );
  }

  return new Date(instant).toISOString();
}

// ======================================================
// VISTA PREVIA DE UNA SECCIÓN DILIGENCIADA
// ======================================================

function ActaSectionPreview({
  section,
  draft,
}: {
  section: TemplateCreatedSection;
  draft?: SectionDraft;
}) {
  // SUBTÍTULO
  if (section.contentType === "SUBTITULO") {
    const text =
      draft?.kind === "SUBTITULO"
        ? draft.text.trim()
        : "";

    return (
      <Typography
        sx={{
          color: "#4B2E1F",
          fontSize: { xs: 18, sm: 20 },
          fontWeight: 800,
          textAlign: "center",
          my: 3,
          overflowWrap: "anywhere",
        }}
      >
        {text || "Título del acta"}
      </Typography>
    );
  }

  const fields = getFormFields(section);
  const columns = resolveTableColumns(
    section.configurationJson
  );

  return (
    <Box sx={{ mb: 3 }}>
      <Typography
        sx={{
          color: "#4B2E1F",
          fontSize: 14,
          fontWeight: 800,
          borderBottom: "1px solid #E0CDBB",
          pb: 0.7,
          mb: 1.5,
        }}
      >
        {section.title}
      </Typography>

      {/* TEXTO */}

      {section.contentType === "TEXTO" && (
        <Typography
          sx={{
            fontSize: 12,
            color: "#5D4638",
            lineHeight: 1.8,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
          }}
        >
          {draft?.kind === "TEXTO" && draft.text.trim()
            ? draft.text
            : "Texto por diligenciar..."}
        </Typography>
      )}

      {/* FORMULARIO */}

      {section.contentType === "FORMULARIO" && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
            },
            gap: 1.5,
          }}
        >
          {fields.map((field) => {
            const value =
              draft?.kind === "FORMULARIO"
                ? draft.values[field.key]
                : null;

            const displayValue =
              field.type === "boolean"
                ? value === true
                  ? "Sí"
                  : value === false
                    ? "No"
                    : "Sin seleccionar"
                : typeof value === "string" && value
                  ? value
                  : "—";

            return (
              <Box
                key={field.key}
                sx={{
                  border: "1px solid #E0CDBB",
                  borderRadius: 1.5,
                  p: 1,
                  minWidth: 0,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 10,
                    color: "#7A6252",
                    mb: 0.5,
                  }}
                >
                  {field.label}
                </Typography>

                <Typography
                  sx={{
                    fontSize: 12,
                    color: "#4B2E1F",
                    overflowWrap: "anywhere",
                  }}
                >
                  {displayValue}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}

      {/* LISTA */}

      {section.contentType === "LISTA" &&
        draft?.kind === "LISTA" && (
          <Box
            component="ul"
            sx={{
              pl: 3,
              my: 1,
              color: "#5D4638",
              fontSize: 12,
              "& li": {
                mb: 1,
                overflowWrap: "anywhere",
              },
            }}
          >
            {draft.items.map((item, index) => (
              <li key={index}>
                {item.trim() || "Elemento pendiente"}
              </li>
            ))}
          </Box>
        )}

      {/* TABLA */}

      {section.contentType === "TABLA" &&
        draft?.kind === "TABLA" && (
          <TableContainer
            sx={{
              overflowX: "auto",
            }}
          >
            <Table
              size="small"
              sx={{
                minWidth: Math.max(
                  260,
                  columns.length * 130
                ),
                "& .MuiTableCell-root": {
                  border: "1px solid #E0CDBB",
                  fontSize: 10,
                  p: 0.8,
                  overflowWrap: "anywhere",
                },
              }}
            >
              <TableHead>
                <TableRow sx={{ bgcolor: "#F7E8D8" }}>
                  {columns.map((column) => (
                    <TableCell key={column.key}>
                      <Box sx={{ fontWeight: 800 }}>
                        {column.label}
                      </Box>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {draft.rows.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {columns.map((column) => (
                      <TableCell key={column.key}>
                        {row[column.key] || " "}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

      
{/* PARTICIPANTES */}

{section.contentType === "PARTICIPANTES" &&
  draft?.kind === "PARTICIPANTES" && (
    <TableContainer sx={{ overflowX: "auto" }}>
      <Table
        size="small"
        sx={{
          minWidth: 460,
          border: "1px solid #E0CDBB",

          "& .MuiTableCell-root": {
            border: "1px solid #E0CDBB",
            fontSize: 10,
            p: 0.8,
            overflowWrap: "anywhere",
          },
        }}
      >
        <TableHead>
          <TableRow sx={{ bgcolor: "#F7E8D8" }}>
            {[
              "Usuario",
              "Nombre",
              "Correo",
              "¿Asistió?",
            ].map((title) => (
              <TableCell key={title}>
                <Typography
                  sx={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: "#4B2E1F",
                  }}
                >
                  {title}
                </Typography>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
  {draft.participants.map((participant) => {
    const showData =
      participant.participantType === "EXTERNO" ||
      participant.verified;

    return (
      <TableRow key={participant.id}>
        <TableCell>
          {participant.participantType === "INTERNO" &&
          participant.verified
            ? participant.userLogin
            : "—"}
        </TableCell>

        <TableCell>
          {showData
            ? participant.userName.trim() || "—"
            : "—"}
        </TableCell>

        <TableCell>
          {showData
            ? participant.email.trim() || "—"
            : "—"}
        </TableCell>

        <TableCell>
          <Checkbox
            checked={participant.attended}
            disabled
            size="small"
            sx={{
              p: 0.5,
              "&.Mui-checked": {
                color: "#4B2E1F",
              },
            }}
          />
        </TableCell>
      </TableRow>
    );
  })}
</TableBody>
      </Table>
    </TableContainer>
  )}
    </Box>
  );
}

// ======================================================
// PÁGINA PRINCIPAL
// ======================================================

export function CreateActaPage() {
  const { templateVersionId } =
    useParams<{ templateVersionId: string }>();

  const [meetingDraft, setMeetingDraft] =
    useState<MeetingDraft>(initialMeetingDraft);

  const [template, setTemplate] =
    useState<TemplateVersionDetail | null>(null);

  const [drafts, setDrafts] = useState<ActaDrafts>({});

  // Se utiliza cuando la plantilla no tiene SUBTITULO.
  const [actaTitle, setActaTitle] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


const [submitting, setSubmitting] = useState(false);
const [submitError, setSubmitError] = useState("");

const [createdActa, setCreatedActa] =
  useState<ActaCreateResult | null>(null);

const submissionKeyRef = useRef<string | null>(null);
const sendingRef = useRef(false);


  // ====================================================
  // CONSULTAR VERSIÓN DE PLANTILLA
  // ====================================================

  useEffect(() => {
    let active = true;

    const loadTemplate = async () => {
      setLoading(true);
      setError("");
      setTemplate(null);
      setDrafts({});

      const versionId = Number(templateVersionId);

      if (
        !templateVersionId ||
        !Number.isSafeInteger(versionId) ||
        versionId <= 0
      ) {
        setError(
          "El identificador de la versión no es válido."
        );
        setLoading(false);
        return;
      }

      try {
        const response =
          await templateService.getVersionById(versionId);

        if (!active) return;

        if (!response.isSuccess || !response.result) {
          throw new Error(
            response.message ||
              "No fue posible consultar la plantilla."
          );
        }

        setTemplate(response.result);

        setDrafts(
          createInitialDrafts(response.result.sections)
        );

        setActaTitle("");
        setMeetingDraft({ ...initialMeetingDraft });
        setSubmitError("");
setCreatedActa(null);
submissionKeyRef.current = null;
      } catch (err) {
        if (!active) return;

        setError(getErrorMessage(err));
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadTemplate();

    return () => {
      active = false;
    };
  }, [templateVersionId]);

  // ====================================================
  // ACTUALIZAR TEXTO Y SUBTÍTULOS
  // ====================================================

  const updateText = (
    sectionId: number,
    text: string
  ) => {
    setDrafts((current) => {
      const draft = current[sectionId];

      if (
        draft?.kind !== "TEXTO" &&
        draft?.kind !== "SUBTITULO"
      ) {
        return current;
      }

      return {
        ...current,
        [sectionId]: {
          ...draft,
          text,
        },
      };
    });
  };

  // ====================================================
  // ACTUALIZAR CAMPO DE FORMULARIO
  // ====================================================

  const updateFormField = (
    sectionId: number,
    key: string,
    value: FormValue
  ) => {
    setDrafts((current) => {
      const draft = current[sectionId];

      if (draft?.kind !== "FORMULARIO") {
        return current;
      }

      return {
        ...current,
        [sectionId]: {
          ...draft,
          values: {
            ...draft.values,
            [key]: value,
          },
        },
      };
    });
  };

  // ====================================================
  // ACTUALIZAR ELEMENTOS DE LISTA
  // ====================================================

  const updateList = (
    sectionId: number,
    update: (items: string[]) => string[]
  ) => {
    setDrafts((current) => {
      const draft = current[sectionId];

      if (draft?.kind !== "LISTA") {
        return current;
      }

      return {
        ...current,
        [sectionId]: {
          ...draft,
          items: update(draft.items),
        },
      };
    });
  };

  // ====================================================
  // ACTUALIZAR FILAS DE TABLA
  // ====================================================

  const updateTable = (
    sectionId: number,
    update: (
      rows: TableRowValue[]
    ) => TableRowValue[]
  ) => {
    setDrafts((current) => {
      const draft = current[sectionId];

      if (draft?.kind !== "TABLA") {
        return current;
      }

      return {
        ...current,
        [sectionId]: {
          ...draft,
          rows: update(draft.rows),
        },
      };
    });
  };

  // ======================================================
  // ACTUALIZAR PARTICIPANTES
  // ======================================================

  const updateParticipants = (
    sectionId: number,
    update: (participants: ParticipantDraft[]) => ParticipantDraft[]
  ) => {
    setDrafts((current) => {
      const draft = current[sectionId];

      if (draft?.kind !== "PARTICIPANTES") {
        return current;
      }

      return {
        ...current,
        [sectionId]: {
          ...draft,
          participants: update(draft.participants),
        },
      };
    });
  };

  // ======================================================
  // MODIFICAR UN PARTICIPANTE
  // ======================================================

  const patchParticipant = (
    sectionId: number,
    participantId: string,
    patch: Partial<ParticipantDraft>
  ) => {
    updateParticipants(sectionId, (participants) =>
      participants.map((participant) =>
        participant.id === participantId
          ? { ...participant, ...patch }
          : participant
      )
    );
  };

  // ======================================================
  // CONSULTAR PARTICIPANTE EN WORDPRESS
  // ======================================================

  const searchWordpressParticipant = async (
    sectionId: number,
    participantId: string,
    requestedLogin: string
  ) => {
    const login = requestedLogin.trim();

    if (!login) {
      updateParticipants(sectionId, (participants) =>
        participants.map((participant) =>
          participant.id === participantId
            ? {
                ...participant,
                error: "Debes ingresar un usuario.",
              }
            : participant
        )
      );

      return;
    }

    // Iniciar consulta.
    updateParticipants(sectionId, (participants) =>
      participants.map((participant) =>
        participant.id === participantId &&
          participant.participantType === "INTERNO"
            ? {
                ...participant,
                loading: true,
                verified: false,
                attended: false,
                userName: "",
                email: "",
                error: "",
              }
            : participant
      )
    );

    try {
      const response =
        await userService.getWordpressUser(login);

      if (!response.isSuccess || !response.result) {
        throw new Error(
          response.message ||
            "No fue posible consultar el usuario en WordPress."
        );
      }

      const user = response.result;

      if (
        !user.wordpressUserLogin?.trim() ||
        !user.wordpressDisplayName?.trim() ||
        !user.wordpressUserEmail?.trim()
      ) {
        throw new Error(
          "El usuario consultado no tiene todos los datos requeridos."
        );
      }

      updateParticipants(sectionId, (participants) => {
        // Evita escribir el resultado en una fila que fue
        // eliminada o cuyo login cambió durante la consulta.
        const currentParticipant = participants.find(
          (participant) => participant.id === participantId
        );

        if (
  !currentParticipant ||
  currentParticipant.participantType !== "INTERNO" ||
  currentParticipant.userLogin.trim().toLowerCase() !==
    login.toLowerCase()
) {
  return participants;
}

        // Evitar participantes duplicados.
        const duplicated = participants.some(
          (participant) =>
            participant.id !== participantId &&
(participant.verified ||
  participant.participantType === "EXTERNO") &&
            (
              participant.userLogin.toLowerCase() ===
                user.wordpressUserLogin.toLowerCase() ||
              participant.email.toLowerCase() ===
                user.wordpressUserEmail.toLowerCase()
            )
        );

        return participants.map((participant) => {
          if (participant.id !== participantId) {
            return participant;
          }

          if (duplicated) {
            return {
              ...participant,
              loading: false,
              verified: false,
              userName: "",
              email: "",
              error: "Este participante ya fue agregado.",
            };
          }

          return {
            ...participant,
            userLogin: user.wordpressUserLogin,
            userName: user.wordpressDisplayName,
            email: user.wordpressUserEmail,
            loading: false,
            verified: true,
            error: "",
          };
        });
      });
    } catch (err) {
      updateParticipants(sectionId, (participants) =>
        participants.map((participant) =>
          participant.id === participantId &&
participant.participantType === "INTERNO" &&
participant.userLogin.trim().toLowerCase() ===
  login.toLowerCase()
            ? {
                ...participant,
                loading: false,
                verified: false,
                userName: "",
                email: "",
                error: getErrorMessage(err),
              }
            : participant
        )
      );
    }
  };

  // ====================================================
  // SECCIONES ORDENADAS
  // ====================================================

  const sections = [...(template?.sections ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  const firstSubtitleId = sections.find(
    (section) => section.contentType === "SUBTITULO"
  )?.templateSectionId;

  const hasSubtitle = firstSubtitleId !== undefined;


const buildActaRequest = (): ActaCreateRequest => {
  if (!template) {
    throw new Error("No se ha seleccionado una plantilla.");
  }

  // ================================================
  // TÍTULO DEL ACTA
  // ================================================

  const titleDraft =
    firstSubtitleId !== undefined
      ? drafts[firstSubtitleId]
      : undefined;

  const title = (
    titleDraft?.kind === "SUBTITULO"
      ? titleDraft.text
      : actaTitle
  ).trim();

  if (!title || title.length > 250) {
    throw new Error(
      "El título del acta es obligatorio y debe tener máximo 250 caracteres."
    );
  }

  // ================================================
  // SECCIONES Y PARTICIPANTES
  // ================================================

  const actaSections: ActaSectionInput[] = [];
  const participants: ActaParticipantInput[] = [];
  const participantEmails = new Set<string>();

  const addSection = (
    templateSectionId: number,
    contentJson: ActaJsonValue
  ) => {
    actaSections.push({
      templateSectionId,
      contentJson,
    });
  };

  for (const section of sections) {
    const sectionId = section.templateSectionId;
    const draft = drafts[sectionId];

    switch (section.contentType) {

      // ============================================
      // SUBTÍTULO
      // ============================================

      case "SUBTITULO": {
        if (draft?.kind !== "SUBTITULO") {
          throw new Error(
            `No se encontró el contenido de ${section.title}.`
          );
        }

        const text = draft.text.trim();

        if (sectionId === firstSubtitleId && !text) {
          throw new Error(
            "Debes ingresar el título del acta."
          );
        }

        if (text) {
          addSection(sectionId, text);
        }

        break;
      }

      // ============================================
      // TEXTO
      // ============================================

      case "TEXTO": {
        const settings = getTextSettings(section);

        // El backend conserva automáticamente
        // el texto FIXED de la plantilla.
        if (settings.mode === "FIXED") {
          break;
        }

        if (draft?.kind !== "TEXTO") {
          throw new Error(
            `No se encontró la sección ${section.title}.`
          );
        }

        if (!draft.text.trim()) {
          if (section.isRequired) {
            throw new Error(
              `La sección ${section.title} es obligatoria.`
            );
          }

          break;
        }

        addSection(sectionId, draft.text);
        break;
      }

      // ============================================
      // FORMULARIO
      // ============================================

      case "FORMULARIO": {
        if (draft?.kind !== "FORMULARIO") {
          throw new Error(
            `No se encontró el formulario ${section.title}.`
          );
        }

        const values: Record<string, ActaJsonValue> = {};

        for (const field of getFormFields(section)) {
          const rawValue = draft.values[field.key];

          if (rawValue === null || rawValue === "") {
            if (field.required) {
              throw new Error(
                `Debes diligenciar ${field.label} en ${section.title}.`
              );
            }

            continue;
          }

          if (field.type === "boolean") {
            if (typeof rawValue !== "boolean") {
              throw new Error(
                `El campo ${field.label} debe ser Sí o No.`
              );
            }

            values[field.key] = rawValue;
            continue;
          }

          if (field.type === "number") {
            if (typeof rawValue !== "string") {
              throw new Error(
                `El campo ${field.label} debe ser numérico.`
              );
            }

            const numberValue = Number(rawValue);

            if (!Number.isFinite(numberValue)) {
              throw new Error(
                `El campo ${field.label} debe contener un número válido.`
              );
            }

            values[field.key] = numberValue;
            continue;
          }

          if (typeof rawValue !== "string") {
            throw new Error(
              `El campo ${field.label} contiene un valor inválido.`
            );
          }

          if (
            field.type === "date" &&
            !/^\d{4}-\d{2}-\d{2}$/.test(rawValue)
          ) {
            throw new Error(
              `La fecha de ${field.label} no es válida.`
            );
          }

          if (
            field.type === "time" &&
            !/^\d{2}:\d{2}(:\d{2})?$/.test(rawValue)
          ) {
            throw new Error(
              `La hora de ${field.label} no es válida.`
            );
          }

          values[field.key] = rawValue;
        }

        if (
          section.isRequired ||
          Object.keys(values).length > 0
        ) {
          addSection(sectionId, values);
        }

        break;
      }

      // ============================================
      // LISTA
      // ============================================

      case "LISTA": {
        if (draft?.kind !== "LISTA") {
          throw new Error(
            `No se encontró la lista ${section.title}.`
          );
        }

        const items = draft.items
          .map((item) => item.trim())
          .filter(Boolean);

        // Las versiones históricas sin configuración
        // no admiten listas diligenciadas en el POST.
        if (!section.configurationJson) {
          if (items.length > 0 || section.isRequired) {
            throw new Error(
              `La sección ${section.title} necesita una versión de plantilla con modo de lista configurado.`
            );
          }

          break;
        }

        if (section.isRequired && items.length === 0) {
          throw new Error(
            `Debes agregar al menos un elemento a ${section.title}.`
          );
        }

        if (items.length > 0) {
          addSection(sectionId, items);
        }

        break;
      }

      // ============================================
      // TABLA
      // ============================================

      case "TABLA": {
        if (draft?.kind !== "TABLA") {
          throw new Error(
            `No se encontró la tabla ${section.title}.`
          );
        }

        const columns = resolveTableColumns(
          section.configurationJson
        );

        const rows = draft.rows.map((row) =>
          Object.fromEntries(
            columns.map((column) => [
              column.key,
              row[column.key] ?? "",
            ])
          ) as Record<string, string>
        );

        const filledRows = rows.filter((row) =>
          Object.values(row).some(
            (value) => value.trim() !== ""
          )
        );

        if (!section.configurationJson) {
          if (
            filledRows.length > 0 ||
            section.isRequired
          ) {
            throw new Error(
              `La tabla ${section.title} necesita columnas configuradas en una nueva versión.`
            );
          }

          break;
        }

        if (
          section.isRequired &&
          filledRows.length === 0
        ) {
          throw new Error(
            `Debes diligenciar al menos una fila de ${section.title}.`
          );
        }

        if (filledRows.length > 0) {
          addSection(sectionId, filledRows);
        }

        break;
      }

      // ============================================
      // PARTICIPANTES
      // ============================================

      case "PARTICIPANTES": {
        if (draft?.kind !== "PARTICIPANTES") {
          throw new Error(
            "No se encontró la sección de participantes."
          );
        }

        for (const participant of draft.participants) {
          const userLogin = participant.userLogin.trim();
          const userName = participant.userName.trim();
          const email = participant.email.trim().toLowerCase();

          // Ignorar la fila inicial vacía.
          if (!userLogin && !userName && !email) {
            continue;
          }

          if (
            participant.participantType === "INTERNO" &&
            !participant.verified
          ) {
            throw new Error(
              `Debes consultar y validar el usuario interno ${userLogin || "pendiente"}.`
            );
          }

          if (!userName || !email) {
            throw new Error(
              "Todos los participantes diligenciados requieren nombre y correo."
            );
          }

          if (
            participant.participantType === "INTERNO" &&
            !userLogin
          ) {
            throw new Error(
              "Los participantes internos requieren usuario de WordPress."
            );
          }

          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error(
              `El correo ${email} no es válido.`
            );
          }

          if (participantEmails.has(email)) {
            throw new Error(
              `El participante con correo ${email} está duplicado.`
            );
          }

          participantEmails.add(email);

          participants.push({
            userName,
            email,
            participantType: participant.participantType,
            userLogin:
              participant.participantType === "INTERNO"
                ? userLogin
                : null,
          });
        }

        // No se envía contentJson aquí.
        // El backend recibe los participantes
        // en el arreglo principal participants.
        break;
      }
    }
  }

  if (participants.length > 100) {
    throw new Error(
      "No puedes registrar más de 100 participantes."
    );
  }

  // ================================================
  // REUNIÓN ASOCIADA
  // ================================================

  let meeting: ActaCreateRequest["meeting"] = null;

  if (
    template.actaTypeId === 1 &&
    meetingDraft.hasMeeting
  ) {
    const timeZone = meetingDraft.timeZone.trim();

    if (!timeZone) {
      throw new Error(
        "Debes indicar la zona horaria de la reunión."
      );
    }

    if (!meetingDraft.startAt || !meetingDraft.endAt) {
      throw new Error(
        "Debes ingresar el inicio y fin de la reunión."
      );
    }

    const startAt = toMeetingIsoDateTime(
      meetingDraft.startAt,
      timeZone
    );

    const endAt = toMeetingIsoDateTime(
      meetingDraft.endAt,
      timeZone
    );

    if (
      new Date(endAt).getTime() <=
      new Date(startAt).getTime()
    ) {
      throw new Error(
        "La finalización de la reunión debe ser posterior al inicio."
      );
    }

    const isPresential =
      meetingDraft.modality === "PRESENCIAL";

    const reserveRoom =
      isPresential && meetingDraft.reserveRoom;

    const externalRoomId =
      reserveRoom
        ? meetingDraft.externalRoomId.trim()
        : null;

    if (reserveRoom && !externalRoomId) {
      throw new Error(
        "Debes seleccionar o indicar una sala para solicitar la reserva."
      );
    }

    meeting = {
      modality: meetingDraft.modality,
      startAt,
      endAt,
      timeZone,
      locationDescription: isPresential
        ? meetingDraft.locationDescription.trim() || null
        : null,
      externalRoomId,
      reserveRoom,
    };
  }

  // ================================================
  // REQUEST FINAL
  // ================================================

  return {
    templateVersionId: template.templateVersionId,
    title,
    sections: actaSections,
    participants,
    meeting,
  };
};


const handlePublish = async () => {
  if (
    !template ||
    sendingRef.current ||
    createdActa !== null
  ) {
    return;
  }

  setSubmitError("");

  let request: ActaCreateRequest;

  try {
    request = buildActaRequest();
  } catch (err) {
    setSubmitError(getErrorMessage(err));
    return;
  }

  sendingRef.current = true;
  setSubmitting(true);

  // Conservar el mismo identificador para evitar
  // registrar nuevamente una operación cuyo
  // resultado pudo haberse perdido en la red.
  submissionKeyRef.current ??= crypto.randomUUID();

  try {
    const response = await actaService.create(
      request,
      submissionKeyRef.current
    );

    if (!response.isSuccess || !response.result) {
      throw new Error(
        response.message ||
          "No fue posible crear el acta."
      );
    }

    setCreatedActa(response.result);

  } catch (err) {
    setSubmitError(
      `${getErrorMessage(err)}. Si hubo un error de conexión o del servidor, verifica Mis actas antes de intentar nuevamente, porque el registro podría haberse creado.`
    );

  } finally {
    sendingRef.current = false;
    setSubmitting(false);
  }
};



  // ====================================================
  // REUNIÓN EN LA VISTA PREVIA
  // ====================================================

  const meetingPreview =
    template?.actaTypeId === 1 && meetingDraft.hasMeeting ? (
      <Box sx={{ mb: 3.5, mt: 2.5 }}>
        <Typography
          sx={{
            color: "#4B2E1F",
            fontSize: 14,
            fontWeight: 800,
            borderBottom: "1px solid #E0CDBB",
            pb: 0.7,
            mb: 1.5,
          }}
        >
          Información de la reunión
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
            },
            gap: 1.5,
          }}
        >
          {[
            {
              label: "Modalidad",
              value:
                meetingDraft.modality === "PRESENCIAL"
                  ? "Presencial"
                  : "Virtual",
            },
            {
              label: "Lugar",
              value:
                meetingDraft.modality === "PRESENCIAL"
                  ? meetingDraft.locationDescription.trim() ||
                    "Por definir"
                  : "Reunión virtual",
            },
          ].map((item) => (
            <Box
              key={item.label}
              sx={{
                border: "1px solid #E0CDBB",
                borderRadius: 1.5,
                p: 1,
                minWidth: 0,
              }}
            >
              <Typography
                sx={{
                  fontSize: 10,
                  color: "#7A6252",
                  mb: 0.5,
                }}
              >
                {item.label}
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  color: "#4B2E1F",
                  overflowWrap: "anywhere",
                }}
              >
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    ) : null;

  // ====================================================
  // VISTA
  // ====================================================

  return (
    <Container
      maxWidth={false}
      sx={{
        width: "100%",
        maxWidth: 1320,
        mx: "auto",
        px: { xs: 2, sm: 3 },
        pb: 3,
      }}
    >
      {/* ENCABEZADO PRINCIPAL */}

      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
          mb: 3,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.3,
          }}
        >
          <AssignmentOutlinedIcon
            sx={{
              color: "#4B2E1F",
              fontSize: { xs: 28, sm: 33 },
            }}
          />

          <Typography
            component="h1"
            sx={{
              fontWeight: 750,
              fontSize: { xs: 24, sm: 28 },
              color: "#4B2E1F",
            }}
          >
            Crear acta
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: {
              xs: "flex-start",
              sm: "flex-end",
            },
            flexWrap: "wrap",
            gap: 1.5,
          }}
        >
          <Button
            component={Link}
            to="/actas/actas/nueva"
            variant="outlined"
            startIcon={<SwapHorizOutlinedIcon />}
            sx={{
              ...outlinedButtonSx,
              px: 2.4,
              minHeight: 44,
            }}
          >
            Cambiar plantilla
          </Button>

          <Button
            component={Link}
            to="/actas/actas"
            variant="outlined"
            startIcon={<ArrowBackOutlinedIcon />}
            sx={{
              ...outlinedButtonSx,
              px: 2.4,
              minHeight: 44,
            }}
          >
            Volver
          </Button>
        </Box>
      </Box>

      {/* ESTADOS DE CONSULTA */}

      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            py: 8,
          }}
        >
          <CircularProgress sx={{ color: "#4B2E1F" }} />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : template ? (
        <>
          {/* IDENTIFICACIÓN DE PLANTILLA */}

          <Typography
            sx={{
              color: "#7A6252",
              fontSize: 13,
              mb: 3,
            }}
          >
            Plantilla: {template.name} — Versión{" "}
            {template.versionNumber}
          </Typography>

          {/* EDITOR Y VISTA PREVIA */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                lg: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
              },
              gap: 3,
              alignItems: "start",
            }}
          >
            {/* COLUMNA IZQUIERDA: DILIGENCIAMIENTO */}

            <Box sx={{ minWidth: 0 }}>

{/* ============================================== */}
{/* REUNIÓN ASOCIADA - SOLO ACTA TIPO 1 */}
{/* ============================================== */}

{template.actaTypeId === 1 && (
  <Paper
    elevation={0}
    sx={{
      ...paperSx,
      mb: 2.5,
    }}
  >
    <Typography
      sx={{
        color: "#4B2E1F",
        fontWeight: 800,
        fontSize: 16,
        mb: 0.5,
      }}
    >
      Reunión asociada
    </Typography>

    <Typography
      sx={{
        color: "#8B6A55",
        fontSize: 12,
        mb: 2.5,
      }}
    >
      Indica si esta acta estará asociada a una reunión.
      Por defecto, las actas se crean sin reunión.
    </Typography>

    {/* ¿TIENE REUNIÓN? */}

    <TextField
      select
      label="¿El acta tiene reunión?"
      value={meetingDraft.hasMeeting ? "SI" : "NO"}
      fullWidth
      sx={fieldSx}
      onChange={(event) => {
        if (event.target.value === "SI") {
          setMeetingDraft((current) => ({
            ...current,
            hasMeeting: true,
          }));
        } else {
          setMeetingDraft({ ...initialMeetingDraft });
        }
      }}
    >
      <MenuItem value="NO">No</MenuItem>
      <MenuItem value="SI">Sí</MenuItem>
    </TextField>

    {/* DATOS DE LA REUNIÓN */}

    {meetingDraft.hasMeeting && (
      <Box sx={{ mt: 3 }}>
        <Divider
          sx={{
            mb: 2.5,
            borderColor: "#EAD9C9",
          }}
        />

        <Typography
          sx={{
            color: "#4B2E1F",
            fontSize: 14,
            fontWeight: 800,
            mb: 2,
          }}
        >
          Información de la reunión
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: "repeat(2, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          {/* MODALIDAD */}

          <TextField
            select
            label="Modalidad"
            value={meetingDraft.modality}
            required
            fullWidth
            sx={fieldSx}
            onChange={(event) => {
              const modality = event.target
                .value as ActaMeetingModality;

              setMeetingDraft((current) => ({
                ...current,
                modality,
                locationDescription:
                  modality === "VIRTUAL"
                    ? ""
                    : current.locationDescription,
                reserveRoom:
                  modality === "PRESENCIAL"
                    ? current.reserveRoom
                    : false,
                externalRoomId:
                  modality === "PRESENCIAL"
                    ? current.externalRoomId
                    : "",
              }));
            }}
          >
            <MenuItem value="PRESENCIAL">
              Presencial
            </MenuItem>

            <MenuItem value="VIRTUAL">
              Virtual
            </MenuItem>
          </TextField>

          {/* ZONA HORARIA */}

          <TextField
            label="Zona horaria"
            value={meetingDraft.timeZone}
            required
            fullWidth
            sx={fieldSx}
            helperText="Ejemplo: America/Bogota"
            slotProps={{
              htmlInput: { maxLength: 60 },
            }}
            onChange={(event) =>
              setMeetingDraft((current) => ({
                ...current,
                timeZone: event.target.value,
              }))
            }
          />

          {/* FECHA Y HORA DE INICIO */}

          <TextField
            label="Inicio de la reunión"
            type="datetime-local"
            value={meetingDraft.startAt}
            required
            fullWidth
            sx={fieldSx}
            slotProps={{
              inputLabel: { shrink: true },
            }}
            onChange={(event) =>
              setMeetingDraft((current) => ({
                ...current,
                startAt: event.target.value,
              }))
            }
          />

          {/* FECHA Y HORA DE FIN */}

          <TextField
            label="Fin de la reunión"
            type="datetime-local"
            value={meetingDraft.endAt}
            required
            fullWidth
            sx={fieldSx}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: {
                min: meetingDraft.startAt || undefined,
              },
            }}
            onChange={(event) =>
              setMeetingDraft((current) => ({
                ...current,
                endAt: event.target.value,
              }))
            }
          />
        </Box>

        {/* VALIDACIÓN VISUAL DE HORARIOS */}

        {meetingDraft.startAt &&
          meetingDraft.endAt &&
          meetingDraft.endAt <= meetingDraft.startAt && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              La fecha y hora de finalización deben
              ser posteriores al inicio de la reunión.
            </Alert>
          )}

        {/* CONFIGURACIÓN PRESENCIAL */}

        {meetingDraft.modality === "PRESENCIAL" && (
          <Box sx={{ mt: 2.5 }}>
            <Divider
              sx={{
                mb: 2.5,
                borderColor: "#EAD9C9",
              }}
            />

            <Typography
              sx={{
                color: "#4B2E1F",
                fontWeight: 800,
                fontSize: 14,
                mb: 2,
              }}
            >
              Configuración presencial
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              <TextField
                label="Lugar de la reunión"
                value={meetingDraft.locationDescription}
                placeholder="Ej. Sala de juntas"
                fullWidth
                sx={fieldSx}
                slotProps={{
                  htmlInput: { maxLength: 250 },
                }}
                onChange={(event) =>
                  setMeetingDraft((current) => ({
                    ...current,
                    locationDescription: event.target.value,
                  }))
                }
              />

              <TextField
                select
                label="¿Solicitar reserva de sala?"
                value={meetingDraft.reserveRoom ? "SI" : "NO"}
                fullWidth
                sx={fieldSx}
                onChange={(event) => {
                  const reserveRoom =
                    event.target.value === "SI";

                  setMeetingDraft((current) => ({
                    ...current,
                    reserveRoom,
                    externalRoomId: reserveRoom
                      ? current.externalRoomId
                      : "",
                  }));
                }}
              >
                <MenuItem value="NO">
                  No
                </MenuItem>

                <MenuItem value="SI">
                  Sí
                </MenuItem>
              </TextField>

              {/* RECURSO DE SALA */}

              {meetingDraft.reserveRoom && (
                <TextField
                  label="Identificador de sala"
                  value={meetingDraft.externalRoomId}
                  placeholder="Identificador del recurso Microsoft 365"
                  required
                  fullWidth
                  sx={{
                    ...fieldSx,
                    gridColumn: "1 / -1",
                  }}
                  helperText={
                    "La reserva requiere identificar una sala física. " +
                    "Este campo podrá reemplazarse por un selector " +
                    "cuando integremos el catálogo de salas."
                  }
                  slotProps={{
                    htmlInput: { maxLength: 100 },
                  }}
                  onChange={(event) =>
                    setMeetingDraft((current) => ({
                      ...current,
                      externalRoomId: event.target.value,
                    }))
                  }
                />
              )}
            </Box>
          </Box>
        )}

        {/* INFORMACIÓN PARA REUNIONES VIRTUALES */}

        {meetingDraft.modality === "VIRTUAL" && (
          <Alert severity="info" sx={{ mt: 2.5 }}>
            Las reuniones virtuales no permiten
            solicitar reservas de salas físicas.
          </Alert>
        )}
      </Box>
    )}
  </Paper>
)}
              {!hasSubtitle && (
                <Paper
                  elevation={0}
                  sx={{ ...paperSx, mb: 2.5 }}
                >
                  <Typography
                    sx={{
                      color: "#4B2E1F",
                      fontWeight: 800,
                      mb: 2,
                    }}
                  >
                    Título del acta
                  </Typography>

                  <TextField
                    label="Título del acta"
                    value={actaTitle}
                    onChange={(event) =>
                      setActaTitle(event.target.value)
                    }
                    fullWidth
                    required
                    sx={fieldSx}
                    slotProps={{
                      htmlInput: { maxLength: 250 },
                    }}
                  />
                </Paper>
              )}

              {sections.map((section) => {
                const sectionId =
                  section.templateSectionId;

                const draft = drafts[sectionId];

                const fields = getFormFields(section);

                const columns = resolveTableColumns(
                  section.configurationJson
                );

                const isFixed =
                  section.contentType === "TEXTO" &&
                  getTextSettings(section).mode === "FIXED";

                const isFirstSubtitle =
                  section.contentType === "SUBTITULO" &&
                  sectionId === firstSubtitleId;

                return (
                  <Paper
                    key={sectionId}
                    elevation={0}
                    sx={{ ...paperSx, mb: 2.5 }}
                  >
                    {/* TÍTULO DE LA SECCIÓN */}

                    <Box sx={{ mb: 2 }}>
                      <Typography
                        sx={{
                          color: "#4B2E1F",
                          fontWeight: 800,
                          fontSize: 16,
                        }}
                      >
                        {section.contentType === "SUBTITULO"
                          ? isFirstSubtitle
                            ? "Título del acta"
                            : "Subtítulo"
                          : section.title}
                      </Typography>

                      <Typography
                        sx={{
                          color: "#8B6A55",
                          fontSize: 12,
                          mt: 0.5,
                        }}
                      >
                        {section.contentType === "SUBTITULO"
                          ? "Personaliza este título para el acta."
                          : isFixed
                            ? "Texto predeterminado de la plantilla."
                            : section.isRequired
                              ? "Sección obligatoria."
                              : "Sección opcional."}
                      </Typography>
                    </Box>

                    {/* SUBTÍTULO */}

                    {section.contentType === "SUBTITULO" &&
                      draft?.kind === "SUBTITULO" && (
                        <TextField
                          label={
                            isFirstSubtitle
                              ? "Título del acta"
                              : "Texto del subtítulo"
                          }
                          value={draft.text}
                          onChange={(event) =>
                            updateText(
                              sectionId,
                              event.target.value
                            )
                          }
                          required={isFirstSubtitle}
                          fullWidth
                          sx={fieldSx}
                          slotProps={{
                            htmlInput: {
                              maxLength: isFirstSubtitle
                                ? 250
                                : undefined,
                            },
                          }}
                          helperText={`Título definido en la plantilla: ${section.title}`}
                        />
                      )}

                    {/* FORMULARIO */}

                    {section.contentType === "FORMULARIO" &&
                      draft?.kind === "FORMULARIO" && (
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              sm: "repeat(2, minmax(0, 1fr))",
                            },
                            gap: 2,
                          }}
                        >
                          {fields.map((field) => {
                            const value =
                              draft.values[field.key];

                            // CAMPO SÍ / NO

                            if (field.type === "boolean") {
                              return (
                                <Box
                                  key={field.key}
                                  sx={{
                                    border:
                                      "1px solid #E0CDBB",
                                    borderRadius: 2,
                                    p: 1.5,
                                  }}
                                >
                                  <Typography
                                    sx={{
                                      color: "#4B2E1F",
                                      fontSize: 13,
                                      fontWeight: 700,
                                    }}
                                  >
                                    {field.label}
                                    {field.required ? " *" : ""}
                                  </Typography>

                                  <Box
                                    sx={{
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: 1,
                                    }}
                                  >
                                    <FormControlLabel
                                      control={
                                        <Checkbox
                                          checked={
                                            value === true
                                          }
                                          onChange={() =>
                                            updateFormField(
                                              sectionId,
                                              field.key,
                                              value === true
                                                ? null
                                                : true
                                            )
                                          }
                                        />
                                      }
                                      label="Sí"
                                    />

                                    <FormControlLabel
                                      control={
                                        <Checkbox
                                          checked={
                                            value === false
                                          }
                                          onChange={() =>
                                            updateFormField(
                                              sectionId,
                                              field.key,
                                              value === false
                                                ? null
                                                : false
                                            )
                                          }
                                        />
                                      }
                                      label="No"
                                    />
                                  </Box>
                                </Box>
                              );
                            }

                            // TEXTO, FECHA, HORA Y NÚMERO

                            return (
                              <TextField
                                key={field.key}
                                label={field.label}
                                type={field.type}
                                value={
                                  typeof value === "string"
                                    ? value
                                    : ""
                                }
                                onChange={(event) =>
                                  updateFormField(
                                    sectionId,
                                    field.key,
                                    event.target.value
                                  )
                                }
                                required={field.required}
                                fullWidth
                                sx={fieldSx}
                                slotProps={{
                                  inputLabel: {
                                    shrink:
                                      field.type === "date" ||
                                      field.type === "time",
                                  },
                                  htmlInput: {
                                    step:
                                      field.type === "number"
                                        ? "any"
                                        : undefined,
                                  },
                                }}
                              />
                            );
                          })}
                        </Box>
                      )}

                    {/* TEXTO */}

                    {section.contentType === "TEXTO" &&
                      draft?.kind === "TEXTO" && (
                        isFixed ? (
                          <Box
                            sx={{
                              bgcolor: "#F7E8D8",
                              borderRadius: 2,
                              p: 2,
                              border:
                                "1px solid #E0CDBB",
                            }}
                          >
                            <Typography
                              sx={{
                                color: "#4B2E1F",
                                fontSize: 13,
                                lineHeight: 1.8,
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                              }}
                            >
                              {draft.text}
                            </Typography>
                          </Box>
                        ) : (
                          <TextField
                            label="Contenido"
                            value={draft.text}
                            onChange={(event) =>
                              updateText(
                                sectionId,
                                event.target.value
                              )
                            }
                            multiline
                            minRows={4}
                            fullWidth
                            required={section.isRequired}
                            sx={fieldSx}
                          />
                        )
                      )}

                    {/* LISTA */}

                    {section.contentType === "LISTA" &&
                      draft?.kind === "LISTA" && (
                        <Box>
                          {draft.items.map((item, index) => (
                            <Box
                              key={index}
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                                mb: 2,
                              }}
                            >
                              <TextField
                                label={`Elemento ${index + 1}`}
                                value={item}
                                onChange={(event) => {
                                  const text =
                                    event.target.value;

                                  updateList(
                                    sectionId,
                                    (items) =>
                                      items.map(
                                        (current, i) =>
                                          i === index
                                            ? text
                                            : current
                                      )
                                  );
                                }}
                                fullWidth
                                size="small"
                                sx={fieldSx}
                              />

                              <IconButton
                                disabled={
                                  draft.items.length <= 1
                                }
                                onClick={() =>
                                  updateList(
                                    sectionId,
                                    (items) =>
                                      items.filter(
                                        (_, i) => i !== index
                                      )
                                  )
                                }
                                sx={{ color: "#C62828" }}
                              >
                                <DeleteOutlineOutlinedIcon />
                              </IconButton>
                            </Box>
                          ))}

                          <Button
                            type="button"
                            variant="outlined"
                            startIcon={
                              <AddCircleOutlineOutlinedIcon />
                            }
                            onClick={() =>
                              updateList(
                                sectionId,
                                (items) => [...items, ""]
                              )
                            }
                            sx={outlinedButtonSx}
                          >
                            Agregar elemento
                          </Button>
                        </Box>
                      )}

                    {/* TABLA */}

                    {section.contentType === "TABLA" &&
                      draft?.kind === "TABLA" && (
                        <Box>
                          <TableContainer
                            sx={{
                              overflowX: "auto",
                              mb: 2,
                            }}
                          >
                            <Table
                              size="small"
                              sx={{
                                minWidth: Math.max(
                                  320,
                                  columns.length * 160 + 48
                                ),
                                "& .MuiTableCell-root": {
                                  border:
                                    "1px solid #E0CDBB",
                                  p: 1,
                                },
                              }}
                            >
                              <TableHead>
                                <TableRow
                                  sx={{
                                    bgcolor: "#F7E8D8",
                                  }}
                                >
                                  {columns.map((column) => (
                                    <TableCell
                                      key={column.key}
                                    >
                                      <Typography
                                        sx={{
                                          fontWeight: 800,
                                          fontSize: 12,
                                          color: "#4B2E1F",
                                        }}
                                      >
                                        {column.label}
                                      </Typography>
                                    </TableCell>
                                  ))}

                                  <TableCell
                                    sx={{ width: 48 }}
                                  />
                                </TableRow>
                              </TableHead>

                              <TableBody>
                                {draft.rows.map(
                                  (row, rowIndex) => (
                                    <TableRow key={rowIndex}>
                                      {columns.map(
                                        (column) => (
                                          <TableCell
                                            key={column.key}
                                          >
                                            <TextField
                                              value={
                                                row[
                                                  column.key
                                                ] ?? ""
                                              }
                                              placeholder={
                                                column.label
                                              }
                                              size="small"
                                              fullWidth
                                              variant="standard"
                                              onChange={(
                                                event
                                              ) => {
                                                const value =
                                                  event.target
                                                    .value;

                                                updateTable(
                                                  sectionId,
                                                  (rows) =>
                                                    rows.map(
                                                      (
                                                        item,
                                                        i
                                                      ) =>
                                                        i ===
                                                        rowIndex
                                                          ? {
                                                              ...item,
                                                              [column.key]:
                                                                value,
                                                            }
                                                          : item
                                                    )
                                                );
                                              }}
                                            />
                                          </TableCell>
                                        )
                                      )}

                                      <TableCell>
                                        <IconButton
                                          size="small"
                                          disabled={
                                            draft.rows
                                              .length <= 1
                                          }
                                          onClick={() =>
                                            updateTable(
                                              sectionId,
                                              (rows) =>
                                                rows.filter(
                                                  (_, i) =>
                                                    i !==
                                                    rowIndex
                                                )
                                            )
                                          }
                                          sx={{
                                            color: "#C62828",
                                          }}
                                        >
                                          <DeleteOutlineOutlinedIcon />
                                        </IconButton>
                                      </TableCell>
                                    </TableRow>
                                  )
                                )}
                              </TableBody>
                            </Table>
                          </TableContainer>

                          <Button
                            type="button"
                            variant="outlined"
                            startIcon={
                              <AddCircleOutlineOutlinedIcon />
                            }
                            onClick={() =>
                              updateTable(
                                sectionId,
                                (rows) => [
                                  ...rows,
                                  Object.fromEntries(
                                    columns.map(
                                      (column) => [
                                        column.key,
                                        "",
                                      ]
                                    )
                                  ),
                                ]
                              )
                            }
                            sx={outlinedButtonSx}
                          >
                            Agregar fila
                          </Button>
                        </Box>
                      )}

                    
                    
{/* PARTICIPANTES */}

{section.contentType === "PARTICIPANTES" &&
  draft?.kind === "PARTICIPANTES" && (
    <Box>
      <Typography
        sx={{
          color: "#7A6252",
          fontSize: 12,
          mb: 2.5,
        }}
      >
        Agrega participantes internos mediante WordPress
        o registra participantes externos manualmente.
      </Typography>

      {draft.participants.map((participant, index) => (
        <Box
          key={participant.id}
          sx={{
            border: "1px solid #E0CDBB",
            borderRadius: 2.5,
            bgcolor: "#FFFBF7",
            p: { xs: 1.5, sm: 2.5 },
            mb: 2,
          }}
        >
          {/* ENCABEZADO DEL PARTICIPANTE */}

          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 1,
              mb: 2.5,
            }}
          >
            <Typography
              sx={{
                color: "#4B2E1F",
                fontSize: 14,
                fontWeight: 800,
              }}
            >
              Participante {index + 1}
            </Typography>

            <IconButton
              size="small"
              aria-label={`Eliminar participante ${index + 1}`}
              disabled={draft.participants.length <= 1}
              onClick={() =>
                updateParticipants(
                  sectionId,
                  (participants) =>
                    participants.filter(
                      (item) => item.id !== participant.id
                    )
                )
              }
              sx={{ color: "#C62828" }}
            >
              <DeleteOutlineOutlinedIcon />
            </IconButton>
          </Box>

          {/* TIPO DE PARTICIPANTE E IDENTIFICACIÓN */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "minmax(0, 0.8fr) minmax(0, 1.2fr)",
              },
              alignItems: "start",
              gap: 2,
              mb: 2.5,
            }}
          >
            <TextField
              select
              label="Tipo de participante"
              value={participant.participantType}
              fullWidth
              size="small"
              sx={fieldSx}
              onChange={(event) => {
                const participantType =
                  event.target.value as ActaParticipantType;

                patchParticipant(
                  sectionId,
                  participant.id,
                  {
                    participantType,
                    userLogin: "",
                    userName: "",
                    email: "",
                    attended: false,
                    verified: false,
                    loading: false,
                    error: "",
                  }
                );
              }}
            >
              <MenuItem value="INTERNO">
                Interno
              </MenuItem>

              <MenuItem value="EXTERNO">
                Externo
              </MenuItem>
            </TextField>

            {/* BÚSQUEDA SOLO PARA INTERNOS */}

            {participant.participantType === "INTERNO" && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: 1,
                  minWidth: 0,
                }}
              >
                <TextField
                  label="Usuario de WordPress"
                  placeholder="Ej. juan.eusse"
                  value={participant.userLogin}
                  disabled={participant.loading}
                  size="small"
                  sx={{
                    ...fieldSx,
                    flex: "1 1 160px",
                    minWidth: 0,
                  }}
                  slotProps={{
                    htmlInput: {
                      maxLength: 60,
                    },
                  }}
                  onChange={(event) =>
                    patchParticipant(
                      sectionId,
                      participant.id,
                      {
                        userLogin: event.target.value,
                        userName: "",
                        email: "",
                        attended: false,
                        verified: false,
                        loading: false,
                        error: "",
                      }
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();

                      if (
                        !participant.loading &&
                        participant.userLogin.trim()
                      ) {
                        void searchWordpressParticipant(
                          sectionId,
                          participant.id,
                          participant.userLogin
                        );
                      }
                    }
                  }}
                />

                <Button
                  type="button"
                  variant="outlined"
                  startIcon={
                    participant.loading ? (
                      <CircularProgress
                        size={16}
                        color="inherit"
                      />
                    ) : (
                      <SearchOutlinedIcon />
                    )
                  }
                  disabled={
                    participant.loading ||
                    !participant.userLogin.trim()
                  }
                  onClick={() =>
                    void searchWordpressParticipant(
                      sectionId,
                      participant.id,
                      participant.userLogin
                    )
                  }
                  sx={{
                    ...outlinedButtonSx,
                    minHeight: 40,
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  {participant.loading
                    ? "Consultando..."
                    : "Consultar"}
                </Button>
              </Box>
            )}
          </Box>

          {/* DATOS DEL PARTICIPANTE */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
              },
              gap: 2,
              mb: 2,
            }}
          >
            <TextField
              label="Nombre"
              value={participant.userName}
              required={
                participant.participantType === "EXTERNO"
              }
              fullWidth
              size="small"
              sx={fieldSx}
              slotProps={{
                input: {
                  readOnly:
                    participant.participantType === "INTERNO",
                },
                htmlInput: {
                  maxLength: 250,
                },
              }}
              onChange={(event) => {
                if (
                  participant.participantType === "EXTERNO"
                ) {
                  patchParticipant(
                    sectionId,
                    participant.id,
                    {
                      userName: event.target.value,
                    }
                  );
                }
              }}
            />

            <TextField
              label="Correo"
              type="email"
              value={participant.email}
              required={
                participant.participantType === "EXTERNO"
              }
              fullWidth
              size="small"
              sx={fieldSx}
              slotProps={{
                input: {
                  readOnly:
                    participant.participantType === "INTERNO",
                },
                htmlInput: {
                  maxLength: 254,
                },
              }}
              onChange={(event) => {
                if (
                  participant.participantType === "EXTERNO"
                ) {
                  patchParticipant(
                    sectionId,
                    participant.id,
                    {
                      email: event.target.value,
                    }
                  );
                }
              }}
            />
          </Box>

          {/* ASISTENCIA */}

          <Divider
            sx={{
              borderColor: "#EAD9C9",
              mb: 1,
            }}
          />

          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 1,
              minHeight: 42,
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={participant.attended}
                  disabled={
                    participant.participantType === "INTERNO" &&
                    !participant.verified
                  }
                  onChange={(event) =>
                    patchParticipant(
                      sectionId,
                      participant.id,
                      {
                        attended: event.target.checked,
                      }
                    )
                  }
                  sx={{
                    color: "#8B6A55",
                    "&.Mui-checked": {
                      color: "#4B2E1F",
                    },
                  }}
                />
              }
              label={
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#4B2E1F",
                  }}
                >
                  ¿Asistió?
                </Typography>
              }
            />

            {participant.participantType === "INTERNO" &&
              participant.verified && (
                <Typography
                  sx={{
                    color: "#2E7D32",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  Usuario consultado correctamente
                </Typography>
              )}
          </Box>

          {/* ERRORES DE WORDPRESS */}

          {participant.error && (
            <Alert
              severity="warning"
              sx={{ mt: 1.5 }}
            >
              {participant.error}
            </Alert>
          )}
        </Box>
      ))}

      {/* AGREGAR PARTICIPANTE */}

      <Button
        type="button"
        variant="outlined"
        startIcon={<AddCircleOutlineOutlinedIcon />}
        disabled={draft.participants.length >= 100}
        onClick={() =>
          updateParticipants(sectionId, (participants) => [
            ...participants,
            createEmptyParticipant(),
          ])
        }
        sx={{
          ...outlinedButtonSx,
          minHeight: 42,
          px: 2,
        }}
      >
        Agregar participante
      </Button>
    </Box>
  )}
                  </Paper>
                );
              })}
            </Box>

            {/* COLUMNA DERECHA: VISTA PREVIA */}

            <Paper
              elevation={0}
              sx={{
                ...paperSx,
                minWidth: 0,
                position: {
                  xs: "static",
                  lg: "sticky",
                },
                top: 16,
                alignSelf: "start",
                maxHeight: {
                  lg: "calc(100dvh - 32px)",
                },
                overflowY: {
                  lg: "auto",
                },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  mb: 2,
                }}
              >
                <VisibilityOutlinedIcon
                  sx={{ color: "#4B2E1F" }}
                />

                <Typography
                  sx={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#4B2E1F",
                  }}
                >
                  Vista previa
                </Typography>
              </Box>

              {/* HOJA DEL DOCUMENTO */}

              <Box
                sx={{
                  bgcolor: "#FFFFFF",
                  border: "1px solid #E0CDBB",
                  boxShadow:
                    "0 5px 20px rgba(75,46,31,0.10)",
                  width: "100%",
                  maxWidth: 520,
                  minHeight: {
                    xs: 450,
                    md: 620,
                  },
                  mx: "auto",
                  p: { xs: 2, sm: 4 },
                  overflowWrap: "anywhere",
                }}
              >
                {/* ENCABEZADO CORPORATIVO */}

                <Box sx={{ mb: 3 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box
                      component="img"
                      src="/images/MonedaCrepes.png"
                      alt="Crepes & Waffles"
                      sx={{
                        width: {
                          xs: 35,
                          sm: 43,
                        },
                        height: {
                          xs: 35,
                          sm: 43,
                        },
                        objectFit: "contain",
                        flexShrink: 0,
                      }}
                    />

                    <Typography
                      sx={{
                        fontSize: {
                          xs: 8,
                          sm: 10,
                        },
                        fontWeight: 700,
                        color: "#4B2E1F",
                        textAlign: "right",
                        lineHeight: 1.4,
                        maxWidth: "80%",
                      }}
                    >
                      COMPAÑÍA DE ALIMENTOS COLOMBIANOS
                      CALCO S.A.
                    </Typography>
                  </Box>

                  <Divider
                    sx={{
                      my: 2,
                      borderColor: "#EAD9C9",
                    }}
                  />

                  <Typography
                    sx={{
                      fontSize: 12,
                      color: "#4B2E1F",
                      textAlign: "center",
                      lineHeight: 1.5,
                    }}
                  >
                    {template.name}
                  </Typography>
                </Box>

                
{/* TÍTULO SI NO EXISTE SUBTÍTULO */}

{!hasSubtitle && (
  <>
    <Typography
      sx={{
        fontSize: 20,
        color: "#4B2E1F",
        textAlign: "center",
        fontWeight: 800,
        mb: 3,
        overflowWrap: "anywhere",
      }}
    >
      {actaTitle.trim() || "Título del acta"}
    </Typography>

    {/* REUNIÓN CUANDO NO HAY SUBTÍTULO */}
    {meetingPreview}
  </>
)}

{/* SECCIONES DILIGENCIADAS */}

{sections.map((section) => (
  <Box key={section.templateSectionId}>
    <ActaSectionPreview
      section={section}
      draft={drafts[section.templateSectionId]}
    />

    {/* REUNIÓN DESPUÉS DEL PRIMER SUBTÍTULO */}
    {section.templateSectionId === firstSubtitleId &&
      meetingPreview}
  </Box>
))}

              </Box>

              <Typography
                sx={{
                  color: "#8B6A55",
                  fontSize: 11,
                  textAlign: "center",
                  mt: 2,
                }}
              >
                Vista previa del acta en construcción.
                Los cambios aún no están guardados.
              </Typography>

{/* ============================================== */}
{/* ACCIONES DE CREACIÓN DEL ACTA */}
{/* ============================================== */}

<Divider
  sx={{
    my: 2.5,
    borderColor: "#EAD9C9",
  }}
/>

{createdActa ? (
  <Alert severity="success" sx={{ mb: 2 }}>
    El acta se creó correctamente.

    <Typography
      sx={{
        fontSize: 12,
        mt: 1,
        overflowWrap: "anywhere",
      }}
    >
      Código: {createdActa.actaCode}
    </Typography>

    <Typography sx={{ fontSize: 12 }}>
      Estado: {createdActa.status}
    </Typography>

    <Button
      component={Link}
      to="/actas/actas"
      size="small"
      sx={{
        mt: 1,
        color: "#4B2E1F",
        fontWeight: 700,
      }}
    >
      Ir a Mis actas
    </Button>
  </Alert>
) : (
  <>
    {submitError && (
      <Alert severity="error" sx={{ mb: 2 }}>
        {submitError}
      </Alert>
    )}

    <Typography
      sx={{
        color: "#7A6252",
        fontSize: 12,
        lineHeight: 1.6,
        mb: 2,
      }}
    >
      Al seleccionar Publicar, se creará el acta
      en estado BORRADOR. La publicación definitiva
      se realizará posteriormente.
    </Typography>

    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: {
          xs: "stretch",
          sm: "flex-end",
        },
        flexDirection: {
          xs: "column",
          sm: "row",
        },
        gap: 1.5,
      }}
    >
      {/* GUARDAR AVANCE: PENDIENTE */}

      <Button
        type="button"
        variant="outlined"
        startIcon={<SaveOutlinedIcon />}
        disabled
        sx={{
          ...outlinedButtonSx,
          width: { xs: "100%", sm: "auto" },
          minHeight: 44,
          px: 2.5,
        }}
      >
        Guardar avance
      </Button>

      {/* PUBLICAR: POST /api/v1/actas */}

      <Button
        type="button"
        variant="contained"
        startIcon={
          submitting ? (
            <CircularProgress
              size={17}
              color="inherit"
            />
          ) : (
            <PublishOutlinedIcon />
          )
        }
        onClick={() => void handlePublish()}
        disabled={submitting}
        sx={{
          bgcolor: "#4B2E1F",
          color: "#FFFFFF",
          borderRadius: "13px",
          textTransform: "none",
          fontWeight: 700,
          minHeight: 44,
          px: 3,
          width: { xs: "100%", sm: "auto" },

          "&:hover": {
            bgcolor: "#3A2318",
          },
        }}
      >
        {submitting ? "Creando acta..." : "Publicar"}
      </Button>
    </Box>
  </>
)}

            </Paper>
          </Box>
        </>
      ) : null}
    </Container>
  );
}
2679