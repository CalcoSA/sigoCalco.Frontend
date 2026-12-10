import type { RestoreTrashResult, PurgeTrashResult, TrashItem } from "../models/trash.model";
import type { PaginatedResult } from "../models/pagination.model";
import type { ApiResponse } from "../models/api-response.model";
import { libraryPrivateApi } from "./apiClient";

export const trashService = {
  async getAll(page: number = 1, take: number = 10): Promise<ApiResponse<PaginatedResult<TrashItem>>> {
    const response = await libraryPrivateApi.get<ApiResponse<PaginatedResult<TrashItem>>>("/Trash", { params: { page, take, },});
    return response.data;
  },

  async restore(trashId: number): Promise<ApiResponse<RestoreTrashResult>> {
    const response = await libraryPrivateApi.put<ApiResponse<RestoreTrashResult>>(`/Trash/${trashId}/restore`);
    return response.data;
  },

  async purge(trashId: number): Promise<ApiResponse<PurgeTrashResult>> {
    const response = await libraryPrivateApi.delete<ApiResponse<PurgeTrashResult>>(`/Trash/${trashId}/purge`);
    return response.data;
  },
};