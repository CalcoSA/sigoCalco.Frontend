import { startSession, getSession, getSessionRevision, isSessionExpired, updateSessionExpiration, clearSession, } from "./authSession";
import type { LoginRequest, AuthSession, ActivityResult, } from "../models/auth.model";
import type { ApiResponse } from "../models/api-response.model";
import { authPublicApi, authPrivateApi, } from "./apiClient";

export async function login(credentials: LoginRequest): Promise<void> {
  const response = await authPublicApi.post<ApiResponse<AuthSession>>("/Auth/login", credentials);

  const data = response.data;

  if (!data.isSuccess || !data.result?.accessToken) {
    throw new Error(data.message || "No fue posible iniciar sesión.");
  }

  startSession(data.result);
}

export async function registerActivity(): Promise<void> {
  const revision = getSessionRevision();
  const response = await authPrivateApi.post<ApiResponse<ActivityResult>>("/Auth/activity");
  const data = response.data;

  if (!data.isSuccess) {
    throw new Error(data.message || "No fue posible registrar actividad.");
  }

  updateSessionExpiration(data.result.sessionExpiresAt, revision);
}

export async function logout(): Promise<void> {
  const revision = getSessionRevision();

  try {
    if (getSession() && !isSessionExpired()) {
      await authPrivateApi.post("/Auth/logout");
    }
  } finally {
    clearSession(revision);
  }
}