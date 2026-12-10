import type { ApiResponse } from "../models/api-response.model";
import type { PaginatedResult } from "../models/pagination.model";
import type { Log } from "../models/log.model";
import { authPrivateApi } from "./apiClient";

export const logAuthService = {
    
  async getAll(page = 1, take = 10, from?: string, to?: string): Promise<ApiResponse<PaginatedResult<Log>>> {
    const response = await authPrivateApi.get<ApiResponse<PaginatedResult<Log>>>("/Log", { params: { page, take, ...(from ? { from } : {}), ...(to ? { to } : {}), },});
    return response.data;
  },
};