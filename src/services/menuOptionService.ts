import type { ApiResponse } from "../models/api-response.model";
import type { MenuOption } from "../models/menu-option.model";
import { authPrivateApi } from "./apiClient";

export const menuOptionService = {

  async getAll(): Promise<ApiResponse<MenuOption[]>> {
    const response = await authPrivateApi.get<ApiResponse<MenuOption[]>>("/MenuOption");
    return response.data;
  },
};
