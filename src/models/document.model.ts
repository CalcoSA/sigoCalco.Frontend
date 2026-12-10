export interface LibraryDocument {
  document_id: number;
  document_uuid: string;
  folder_id: number;
  document_version_id: number;
  document_version_uuid: string;
  version_number: number;
  document_name: string;
  content_type: string;
  file_size: number;
  created_by: number;
  created_at: string;
}

export interface UploadDocumentRequest {
  folder_id: number;
  file: File;
}

export interface UploadDocumentResult {
  document_id: number;
  folder_id: number;
  version_number: number;
}

export interface DocumentVersion {
  document_version_id: number;
  document_version_uuid: string;
  document_id: number;
  version_number: number;
  document_name: string;
  format: string;
  content_type: string;
  file_size: number;
  created_by: number;
  created_by_name: string;
  created_at: string;
}

export interface DocumentDetail {
  document_id: number;
  document_uuid: string;
  folder_id: number;
  folder_name: string;
  folder_path: string;
  document_name: string;
  created_by: number;
  created_by_name: string;
  created_at: string;
  updated_by: number | null;
  updated_by_name: string | null;
  updated_at: string | null;
  total_versions: number;
  current_version_number: number;
  versions: DocumentVersion[];
  trashed_versions: TrashedDocumentVersion[];
}

export interface CreateDocumentVersionRequest {
  file: File;
}

export interface DeleteDocumentVersionResult {
  document_version_id: number;
  trash_id: number;
}

export interface TrashedDocumentVersion extends DocumentVersion {
  trash_id: number;
  deleted_by: number;
  deleted_by_name: string;
  deleted_at: string;
  expires_at: string;
  status: string;
}