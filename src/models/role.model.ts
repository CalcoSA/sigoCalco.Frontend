import type { MenuOption } from "./menu-option.model";

export interface Role {
  idRole: number;
  nameRole: string;
  roleCode: string | null;
  statusRole: number;
}

export interface RoleDetail extends Role {
  menuOptions: MenuOption[];
}

export interface CreateRoleRequest {
  nameRole: string;
  statusRole: number;
  menuOptionIds: number[];
}

export interface UpdateRoleRequest extends CreateRoleRequest {
  idRole: number;
}