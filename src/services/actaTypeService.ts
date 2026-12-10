import type { ApiResponse } from "../models/api-response.model";
import type { ActaType } from "../models/acta-type.model";
import { meetingsPrivateApi } from "./apiClient";

export const actaTypeService = {

  async getAll(): Promise<ApiResponse<ActaType[]>> {
    const response = await meetingsPrivateApi.get<ApiResponse<ActaType[]>>("/v1/acta-types");
    return response.data;
  },
};