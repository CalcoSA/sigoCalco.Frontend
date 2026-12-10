export type TrashItemType =
  | "FOLDER"
  | "DOCUMENT"
  | "DOCUMENT_VERSION";

export interface TrashItem {
  trash_id: number | null;
  root_trash_id: number | null;
  type: TrashItemType;
  uuid: string;
  name: string;
  folder_id: number | null;
  parent_folder_id: number | null;
  document_id: number | null;
  document_version_id: number | null;
  document_name: string | null;
  location_name: string | null;
  version_number: number | null;
  format: string | null;
  content_type: string | null;
  file_size: number | null;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_by: number | null;
  updated_by_name: string | null;
  updated_at: string | null;
  deleted_by: number | null;
  deleted_by_name: string | null;
  deleted_at: string;
  expires_at: string;
  status: string;
  children: TrashItem[];
}

export interface RestoreTrashResult {
  trash_id: number;
  document_version_id: number | null;
}

export interface PurgeTrashResult {
  trash_id: number;
  document_version_id: number | null;
  deleted_folders: number;
  deleted_documents: number;
  deleted_versions: number;
  deleted_files: number;
  deleted_trash_records: number;
}