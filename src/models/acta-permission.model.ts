export interface ActaPermission {
  permissionId: number;
  permissionKey: string;
  roles: string[];
}

export interface UpdateActaPermissionRequest {
  roles: string[];
}