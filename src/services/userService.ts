import type { WordpressUser, User, UserCreate, UserUpdate, } from "../models/user.model";
import type { PaginatedResult } from "../models/pagination.model";
import type { ApiResponse } from "../models/api-response.model";
import { authPrivateApi } from "./apiClient";

export const userService = {

  async getWordpressUser(userLogin: string): Promise<ApiResponse<WordpressUser>> {
    const response = await authPrivateApi.get<ApiResponse<WordpressUser>>(`/WordpressUser/${encodeURIComponent(userLogin)}`);
    return response.data;
  },

  async getAll(page: number = 1, take: number = 10, search: string = ""): Promise<ApiResponse<PaginatedResult<User>>> {
    const response = await authPrivateApi.get<ApiResponse<PaginatedResult<User>>>("/User", { params: { page, take, ...(search.trim() ? { search: search.trim() } : {}), },});
    return response.data;
  },

  async create(data: UserCreate): Promise<ApiResponse<User>> {
    const response = await authPrivateApi.post<ApiResponse<User>>("/User", data);
    return response.data;
  },

  async update(data: UserUpdate): Promise<ApiResponse<User>> {
    const response = await authPrivateApi.put<ApiResponse<User>>("/User", data);
    return response.data;
  },
};