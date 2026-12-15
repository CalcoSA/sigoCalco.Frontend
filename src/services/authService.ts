import { startSession, getSession, getSessionRevision, isSessionExpired, updateSessionExpiration, clearSession, } from "./authSession";
import type { IntranetAccessRequest, LoginRequest, AuthSession, ActivityResult, } from "../models/auth.model";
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

export async function intranetAccess(request: IntranetAccessRequest): Promise<void> {
  const revision = getSessionRevision();

  const response = await authPublicApi.get<ApiResponse<AuthSession>>("/Auth/intranet-access", { params: { userLogin: request.userLogin, ts: request.ts, sig: request.sig, },});

  const data = response.data;

  if (!data.isSuccess || !data.result?.accessToken || !data.result?.refreshToken || !data.result?.user || !Array.isArray(data.result?.menuOptions) || !Number.isFinite(Date.parse(data.result.sessionExpiresAt)) || Date.parse(data.result.sessionExpiresAt) <= Date.now()) {
    throw new Error(data.message || "No fue posible iniciar sesión desde la intranet.");
  }

  if (getSessionRevision() !== revision) {
    throw new Error("La sesión cambió durante el proceso de autenticación.");
  }

  startSession(data.result);
}