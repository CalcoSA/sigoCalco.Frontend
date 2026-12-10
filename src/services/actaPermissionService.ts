import type { ActaPermission, UpdateActaPermissionRequest, } from "../models/acta-permission.model";
import type { ApiResponse } from "../models/api-response.model";
import { meetingsPrivateApi } from "./apiClient";

export const actaPermissionService = {

  async getAll(): Promise<ApiResponse<ActaPermission[]>> {
    const response = await meetingsPrivateApi.get<ApiResponse<ActaPermission[]>>("/v1/permissions");
    return response.data;
  },

  async update(permissionKey: string, data: UpdateActaPermissionRequest): Promise<ApiResponse<ActaPermission>> {
    const response = await meetingsPrivateApi.put<ApiResponse<ActaPermission>>(`/v1/permissions/${encodeURIComponent(permissionKey)}`, data);
    return response.data;
  },
};