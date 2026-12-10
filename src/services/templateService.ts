import type { TemplateCreateRequest, TemplateCreateResult, TemplateItem, TemplateScope, TemplateVersion, TemplateVersionCreateRequest, TemplateVersionDetail } from "../models/template.model";
import type { ApiResponse } from "../models/api-response.model";
import type { MeetingsPage } from "../models/pagination.model";
import { meetingsPrivateApi } from "./apiClient";

export const templateService = {

  async getAll(page: number = 1, take: number = 10, actaTypeId?: number, scope?: TemplateScope): Promise<ApiResponse<MeetingsPage<TemplateItem>>> {
    const response = await meetingsPrivateApi.get<ApiResponse<MeetingsPage<TemplateItem>>>("/v1/templates", { params: { Page: page, PageSize: take, ActaTypeId: actaTypeId, Scope: scope, LatestVersionOnly: true, },});
    return response.data;
  },

  async getVersions(templateId: number): Promise<ApiResponse<TemplateVersion[]>> {
    const response = await meetingsPrivateApi.get<ApiResponse<TemplateVersion[]>>(`/v1/templates/${templateId}/versions`);
    return response.data;
  },

  async getVersionById(templateVersionId: number): Promise<ApiResponse<TemplateVersionDetail>> {
    const response = await meetingsPrivateApi.get<ApiResponse<TemplateVersionDetail>>(`/v1/template-versions/${templateVersionId}`);
    return response.data;
  },

  async createWithVersion(data: TemplateCreateRequest): Promise<ApiResponse<TemplateCreateResult>> {
    const response = await meetingsPrivateApi.post<ApiResponse<TemplateCreateResult>>("/v1/templates/with-version", data);
    return response.data;
  },

  async createVersion(templateId: number, data: TemplateVersionCreateRequest): Promise<ApiResponse<TemplateVersion>> {
    const response = await meetingsPrivateApi.post<ApiResponse<TemplateVersion>>(`/v1/templates/${templateId}/versions`, data);
    return response.data;
  },
};