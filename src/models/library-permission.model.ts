export interface LibraryPermission {
  permission_id: number;
  permission_name: string;
}

export interface LibraryPermissionRoles extends LibraryPermission {
  role_ids: number[];
}

export interface UpdateLibraryPermissionRolesRequest {
  role_ids: number[];
}

export interface UpdateLibraryPermissionRolesResult {
  permission_id: number;
  role_ids: number[];
}