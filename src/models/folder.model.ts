export type FolderAccessMode =
  | "INHERIT"
  | "ALL"
  | "SELECTED"
  | "NONE";

export interface Folder {
  folder_id: number;
  folder_uuid: string;
  parent_folder_id: number | null;
  folder_name: string;
  created_by: number | null;
  created_at: string;
  updated_by: number | null;
  updated_at: string | null;
  effective_permissions: string[];
}

export interface FolderPermissionInput {
  permission_id: number;
  access_mode: FolderAccessMode;
  role_ids: number[];
}

export interface CreateFolderRequest {
  parent_folder_id: number;
  folder_name: string;
  permissions: FolderPermissionInput[];
}

export interface CreateFolderResult {
  folder_id: number;
}

export interface FolderDetail extends Folder {
  deleted_by: number | null;
  deleted_at: string | null;
  permissions: FolderPermissionInput[];
}

export interface UpdateFolderRequest {
  folder_name: string;
  permissions: FolderPermissionInput[];
}

export type UpdateFolderResult = CreateFolderResult;


export interface MoveFolderRequest {
  parent_folder_id: number;
}

export interface MoveFolderResult {
  folder_id: number;
  parent_folder_id: number;
}

export interface DeleteFolderResult {
  folder_id: number;
  trash_id: number;
}