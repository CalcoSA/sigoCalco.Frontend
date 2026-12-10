import type { DocumentDetail, DocumentVersion, LibraryDocument, UploadDocumentRequest, UploadDocumentResult, CreateDocumentVersionRequest, DeleteDocumentVersionResult, } from "../models/document.model";
import type { ApiResponse } from "../models/api-response.model";
import { libraryPrivateApi } from "./apiClient";

export const documentService = {

  async getByFolder(folderId: number): Promise<ApiResponse<LibraryDocument[]>> {
    const response = await libraryPrivateApi.get<ApiResponse<LibraryDocument[]>>(`/Document/folder/${folderId}`);
    return response.data;
  },

  async getById(documentId: number): Promise<ApiResponse<DocumentDetail>> {
    const response = await libraryPrivateApi.get<ApiResponse<DocumentDetail>>(`/Document/${documentId}`);
    return response.data;
  },

  async getPreview(documentVersionId: number, signal?: AbortSignal): Promise<Blob> {
    const response = await libraryPrivateApi.get<Blob>(`/Document/versions/${documentVersionId}/preview`, { responseType: "blob", signal, });
    return response.data;
  },

  async upload(data: UploadDocumentRequest): Promise<ApiResponse<UploadDocumentResult>> {
    const formData = new FormData();

    formData.append("folder_id", String(data.folder_id));
    formData.append("file", data.file, data.file.name);

    const response = await libraryPrivateApi.post<ApiResponse<UploadDocumentResult>>("/Document", formData);
    return response.data;
  },

  async createVersion(documentId: number, data: CreateDocumentVersionRequest): Promise<ApiResponse<DocumentVersion>> {

    const formData = new FormData();

    formData.append("file", data.file, data.file.name);

    const response = await libraryPrivateApi.post<ApiResponse<DocumentVersion>>(`/Document/${documentId}/versions`, formData);
    return response.data;
  },

  async download(documentVersionId: number): Promise<Blob> {
    const response = await libraryPrivateApi.get<Blob>(`/Document/versions/${documentVersionId}/download`, { responseType: "blob", });
    return response.data;
  },

  async deleteVersion(documentVersionId: number): Promise<ApiResponse<DeleteDocumentVersionResult>> {
    const response = await libraryPrivateApi.delete<ApiResponse<DeleteDocumentVersionResult>>(`/Document/versions/${documentVersionId}`);
    return response.data;
  },
};