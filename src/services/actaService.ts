import type { AvailableActaTemplate, ActaCreateRequest, ActaCreateResult, ActaItem } from "../models/acta.model";
import type { ApiResponse } from "../models/api-response.model";
import type { MeetingsPage } from "../models/pagination.model";
import { meetingsPrivateApi } from "./apiClient";

export const actaService = {

  async getAll(page: number = 1, take: number = 10): Promise<ApiResponse<MeetingsPage<ActaItem>>> {
    const response = await meetingsPrivateApi.get<ApiResponse<MeetingsPage<ActaItem>>>("/v1/actas", { params: { Page: page, PageSize: take, },});
    return response.data;
  },

  async getAllAvailableTemplates(): Promise<AvailableActaTemplate[]> {
    const templates: AvailableActaTemplate[] = [];
    const pageSize = 100;

    let page = 1;

    while (true) {
      const response = await meetingsPrivateApi.get<ApiResponse<MeetingsPage<AvailableActaTemplate>>>("/v1/actas/available-templates", { params: { Page: page, PageSize: pageSize, LatestVersionOnly: true, },});

      if (!response.data.isSuccess || !response.data.result) {
        throw new Error(response.data.message || "No fue posible consultar las plantillas disponibles.");
      }

      const result = response.data.result;

      if (!Array.isArray(result.items)) {
        throw new Error("La respuesta de plantillas no es válida.");
      }

      templates.push(...result.items);

      if (page >= result.totalPages) {
        break;
      }

      if (result.items.length === 0) {
        throw new Error("El servidor devolvió una página vacía antes de completar la consulta.");
      }

      page++;
    }

    return templates;
  },

  async create(data: ActaCreateRequest, idempotencyKey: string): Promise<ApiResponse<ActaCreateResult>> {
    const response = await meetingsPrivateApi.post<ApiResponse<ActaCreateResult>>("/v1/actas", data, { headers: { "Idempotency-Key": idempotencyKey, },});
    return response.data;
  },
};