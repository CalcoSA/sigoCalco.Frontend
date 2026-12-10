import type { LibraryPermission, LibraryPermissionRoles, UpdateLibraryPermissionRolesRequest, UpdateLibraryPermissionRolesResult } from "../models/library-permission.model";
import type { ApiResponse } from "../models/api-response.model";
import { libraryPrivateApi } from "./apiClient";

export const libraryPermissionService = {

  async getAll(): Promise<ApiResponse<LibraryPermission[]>> {
    const response = await libraryPrivateApi.get<ApiResponse<LibraryPermission[]>>("/Permission");
    return response.data;
  },

  async getRoles(): Promise<ApiResponse<LibraryPermissionRoles[]>> {
    const response = await libraryPrivateApi.get<ApiResponse<LibraryPermissionRoles[]>>("/Permission/roles");
    return response.data;
  },

  async updateRoles(permissionId: number, data: UpdateLibraryPermissionRolesRequest): Promise<ApiResponse<UpdateLibraryPermissionRolesResult>> {
    const response = await libraryPrivateApi.put<ApiResponse<UpdateLibraryPermissionRolesResult>>(`/Permission/${permissionId}/roles`, data);
    return response.data;
  },
};