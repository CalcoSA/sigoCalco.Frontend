import type { SolutionCenter, } from "../models/solution-center.model";
import type { ApiResponse } from "../models/api-response.model";
import { authPrivateApi } from "./apiClient";

export const solutionCenterService = {

  async getAll(): Promise<ApiResponse<SolutionCenter[]>> {
    const response = await authPrivateApi.get<ApiResponse<SolutionCenter[]>>("/Authentication/SolutionCenters");
    return response.data;
  },
};