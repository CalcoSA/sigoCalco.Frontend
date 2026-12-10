import type { PaginatedResult } from "../models/pagination.model";
import type { ApiResponse } from "../models/api-response.model";
import type { LibraryLog } from "../models/log-library.model";
import { libraryPrivateApi } from "./apiClient";

export const logLibraryService = {

  async getAll(page: number = 1, take: number = 10, from?: string, to?: string): Promise<ApiResponse<PaginatedResult<LibraryLog>>> {
    const response = await libraryPrivateApi.get<ApiResponse<PaginatedResult<LibraryLog>>>("/Log", { params: { page, take, ...(from ? { from } : {}), ...(to ? { to } : {}), },});
    return response.data;
  },
};
