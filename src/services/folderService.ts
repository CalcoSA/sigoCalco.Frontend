import type { CreateFolderRequest, CreateFolderResult, DeleteFolderResult, Folder, FolderDetail, MoveFolderRequest, MoveFolderResult, UpdateFolderRequest, UpdateFolderResult } from "../models/folder.model";
import type { ApiResponse } from "../models/api-response.model";
import { libraryPrivateApi } from "./apiClient";

export const folderService = {

  async getAll(): Promise<ApiResponse<Folder[]>> {
    const response = await libraryPrivateApi.get<ApiResponse<Folder[]>>("/Folder");
    return response.data;
  },

  async getById(folderId: number): Promise<ApiResponse<FolderDetail>> {
    const response = await libraryPrivateApi.get<ApiResponse<FolderDetail>>(`/Folder/${folderId}`);
    return response.data;
  },

  async create(data: CreateFolderRequest): Promise<ApiResponse<CreateFolderResult>> {
    const response = await libraryPrivateApi.post<ApiResponse<CreateFolderResult>>("/Folder", data);
    return response.data;
  },

  async update(folderId: number, data: UpdateFolderRequest): Promise<ApiResponse<UpdateFolderResult>> {
    const response = await libraryPrivateApi.put<ApiResponse<UpdateFolderResult>>(`/Folder/${folderId}`, data);
    return response.data;
  },

  async move(folderId: number, data: MoveFolderRequest): Promise<ApiResponse<MoveFolderResult>> {
    const response = await libraryPrivateApi.put<ApiResponse<MoveFolderResult>>(`/Folder/${folderId}/move`, data);
    return response.data;
  },

  async delete(folderId: number): Promise<ApiResponse<DeleteFolderResult>> {
    const response = await libraryPrivateApi.delete<ApiResponse<DeleteFolderResult>>(`/Folder/${folderId}`);
    return response.data;
  },
};