import type { Role, RoleDetail, CreateRoleRequest, UpdateRoleRequest, } from "../models/role.model";
import type { ApiResponse } from "../models/api-response.model";
import { authPrivateApi } from "./apiClient";

export const roleService = {

  async getAll(): Promise<ApiResponse<Role[]>> {
    const response = await authPrivateApi.get<ApiResponse<Role[]>>("/Role");
    return response.data;
  },

  async getById(idRole: number): Promise<ApiResponse<RoleDetail>> {
    const response = await authPrivateApi.get<ApiResponse<RoleDetail>>(`/Role/${idRole}`);
    return response.data;
  },

  async create(data: CreateRoleRequest): Promise<ApiResponse<Record<string, never>>> {
    const response = await authPrivateApi.post<ApiResponse<Record<string, never>>>("/Role", data);
    return response.data;
  },

  async update(data: UpdateRoleRequest): Promise<ApiResponse<Record<string, never>>> {
    const response = await authPrivateApi.put<ApiResponse<Record<string, never>>>("/Role", data);
    return response.data;
  },
};
