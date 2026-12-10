import type { TemplateItem, TemplateCreatedSection, } from "./template.model";

export interface AvailableActaTemplate
  extends Pick<
    TemplateItem,
    | "templateId"
    | "name"
    | "actaTypeId"
    | "scope"
    | "solutionCenterCode"
  > {
  templateVersionId: number;
  versionNumber: number;
  sections: TemplateCreatedSection[];
  canCreateActa: boolean;
}

export type ActaJsonValue =
  | string
  | number
  | boolean
  | null
  | ActaJsonValue[]
  | { [key: string]: ActaJsonValue };

export interface ActaSectionInput {
  templateSectionId: number;
  contentJson: ActaJsonValue;
}

export type ActaParticipantType = "INTERNO" | "EXTERNO";

export interface ActaParticipantInput {
  userName: string;
  email: string;
  participantType: ActaParticipantType;
  userLogin: string | null;
}

export type ActaMeetingModality = "PRESENCIAL" | "VIRTUAL";

export interface ActaMeetingInput {
  modality: ActaMeetingModality;
  startAt: string;
  endAt: string;
  timeZone: string;
  locationDescription?: string | null;
  externalRoomId?: string | null;
  reserveRoom?: boolean | null;
}

export interface ActaCreateRequest {
  templateVersionId: number;
  title: string;
  sections: ActaSectionInput[];
  participants: ActaParticipantInput[];
  meeting?: ActaMeetingInput | null;
}

export interface ActaCreateResult {
  actaId: number;
  actaCode: string;
  meetingId: number | null;
  modality: ActaMeetingModality | null;
  integration: unknown;
  notifications?: unknown;
  status: ActaStatus;
}

export type ActaStatus =
  | "BORRADOR"
  | "PUBLICADA"
  | "ANULADA";

export interface ActaItem {
  actaId: number;
  actaCode: string;
  title: string;
  documentDate: string;
  actaTypeId: number;
  actaTypeName: string;
  actaStatusId: number;
  status: ActaStatus;
  solutionCenterCode: string;
  createdByUser: number;
  createdAt: string;
  updatedAt: string;
  hasMeeting: boolean;
  modality: ActaMeetingModality | null;
}