export type TemplateScope = "GLOBAL" | "CENTRO";

export type TemplateTextMode = "FIXED" | "EDITABLE";

export type TemplateContentType =
  | "TEXTO"
  | "SUBTITULO"
  | "LISTA"
  | "TABLA"
  | "FORMULARIO"
  | "PARTICIPANTES"
  | "ENCABEZADO"
  | "FIRMA";

export type TemplateFieldType =
  | "text"
  | "date"
  | "time"
  | "number"
  | "boolean";

export interface TemplateFormField {
  key: string;
  label: string;
  type: TemplateFieldType;
  required: boolean;
}

export interface TemplateFormConfiguration {
  fields: TemplateFormField[];
}

export interface TemplateTextConfiguration {
  mode: TemplateTextMode;
  defaultText: string;
}

export interface TemplateTableColumn {
  key: string;
  label: string;
}

export interface TemplateHeaderConfiguration {
  macroprocess: string;
  code: string;
}

export interface TemplateSigner {
  key: string;
  label: string;
  required: boolean;
  requireName: boolean;
  requireIdentification: boolean;
}

export interface TemplateSignatureConfiguration {
  columns: number;
  signers: TemplateSigner[];
}

export interface TemplateTableConfiguration {
  columns: TemplateTableColumn[];
}

export interface TemplateSectionRequest {
  title: string;
  contentType: TemplateContentType;
  sortOrder: number;
  isRequired: boolean;
  configurationJson:
    | TemplateFormConfiguration
    | TemplateTextConfiguration
    | TemplateTableConfiguration
    | TemplateHeaderConfiguration
    | TemplateSignatureConfiguration
    | null;
}

export interface TemplateCreateRequest {
  actaTypeId: number;
  name: string;
  scope: TemplateScope;
  solutionCenterCode: string | null;
  sections: TemplateSectionRequest[];
}

export interface TemplateCreatedSection
  extends TemplateSectionRequest {
  templateSectionId: number;
}

export interface TemplateCreateResult {
  templateId: number;
  templateVersionId: number;
  versionNumber: number;
  sections: TemplateCreatedSection[];
}

export interface TemplateEditorSection {
  id: string;
  title: string;
  contentType: TemplateContentType;
  isRequired: boolean;
  fields: TemplateFormField[];
  textMode: TemplateTextMode;
  tableColumns: TemplateTableColumn[];
  defaultText: string;
  header?: TemplateHeaderConfiguration;
  signature?: TemplateSignatureConfiguration;
}

export const TEMPLATE_CONTENT_TYPES: {
  value: TemplateContentType;
  label: string;
}[] = [
  { value: "ENCABEZADO", label: "Encabezado" },
  { value: "SUBTITULO", label: "Subtítulo" },
  { value: "TEXTO", label: "Texto" },
  { value: "LISTA", label: "Lista" },
  { value: "TABLA", label: "Tabla" },
  { value: "FORMULARIO", label: "Formulario" },
  { value: "PARTICIPANTES", label: "Participantes" },
  { value: "FIRMA", label: "Firma" },
];

export const TEMPLATE_FIELD_TYPES: {
  value: TemplateFieldType;
  label: string;
}[] = [
  { value: "text", label: "Texto" },
  { value: "date", label: "Fecha" },
  { value: "time", label: "Hora" },
  { value: "number", label: "Número" },
  { value: "boolean", label: "Sí / No" },
];

export const DEFAULT_TABLE_COLUMNS: TemplateTableColumn[] = [
  { key: "columna_1", label: "Actividad" },
  { key: "columna_2", label: "Responsable" },
];

export function resolveTableColumns(configuration: TemplateSectionRequest["configurationJson"]): TemplateTableColumn[] {
  return configuration && "columns" in configuration &&
    Array.isArray(configuration.columns)
      ? configuration.columns
      : DEFAULT_TABLE_COLUMNS;
}

export function resolveHeaderConfiguration(configuration: TemplateSectionRequest["configurationJson"]): TemplateHeaderConfiguration {
  if (configuration && "macroprocess" in configuration && "code" in configuration) {
    return {
      macroprocess: configuration.macroprocess,
      code: configuration.code,
    };
  }

  return {
    macroprocess: "",
    code: "",
  };
}

export function resolveSignatureConfiguration(configuration: TemplateSectionRequest["configurationJson"]): TemplateSignatureConfiguration {
  if (configuration && "columns" in configuration && typeof configuration.columns === "number" && "signers" in configuration && Array.isArray(configuration.signers)) {
    return {
      columns: configuration.columns,
      signers: configuration.signers,
    };
  }

  return {
    columns: 2,
    signers: [],
  };
}

export interface TemplateVersion {
  templateVersionId: number;
  versionNumber: number;
  createdByUser: number;
  createdAt: string;
  sections: TemplateCreatedSection[];
}

export interface TemplateItem {
  templateId: number;
  actaTypeId: number;
  name: string;
  scope: TemplateScope;
  solutionCenterCode: string | null;
  createdByUser: number;
  createdAt: string;
  versions: TemplateVersion[];
}

export interface TemplateVersionCreateRequest {
  sections: TemplateSectionRequest[];
}

export interface TemplateVersionDetail extends TemplateVersion {
  templateId: number;
  name: string;
  actaTypeId: number;
  actaTypeName: string;
  scope: TemplateScope;
  solutionCenterCode: string | null;
}