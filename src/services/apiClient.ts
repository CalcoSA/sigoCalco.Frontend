import { getSession, getSessionRevision, isSessionExpired, replaceSession, clearSession, } from "./authSession";
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig, } from "axios";
import type { ApiErrorResult, AuthSession, } from "../models/auth.model";
import type { ApiResponse } from "../models/api-response.model";
import { environment } from "@environment";
import axios from "axios";

interface AuthRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _sessionRevision?: number;
}

type ApiEnvironmentKey = | "authApiUrl" | "meetingsApiUrl" | "libraryApiUrl";

function validateEnvironment(key: ApiEnvironmentKey): void {
  if (!environment[key]?.trim()) {
    throw new Error(`No se ha configurado ${key} para el ambiente actual.`);
  }
}

export const authPublicApi = axios.create({
  baseURL: environment.authApiUrl,
  timeout: 15000,
});

export const authPrivateApi = axios.create({
  baseURL: environment.authApiUrl,
  timeout: 15000,
});

export const meetingsPrivateApi = axios.create({
  baseURL: environment.meetingsApiUrl,
  timeout: 15000,
});

export const libraryPrivateApi = axios.create({
  baseURL: environment.libraryApiUrl,
  timeout: 15000,
});

authPublicApi.interceptors.request.use((config) => {
  validateEnvironment("authApiUrl");
  return config;
});

function requireValidSession(): AuthSession {
  const current = getSession();

  if (!current || isSessionExpired()) {
    clearSession();

    throw new Error("La sesión ha expirado. Inicia sesión nuevamente.");
  }

  return current;
}

let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (refreshPromise) {
    return refreshPromise;
  }

  const current = requireValidSession();
  const revision = getSessionRevision();

  refreshPromise = (async () => {
    try {
      const response = await authPublicApi.post<ApiResponse<AuthSession>>("/Auth/refresh", { refreshToken: current.refreshToken, });
      const data = response.data;

      if (!data.isSuccess || !data.result?.accessToken) {
        throw new Error(data.message || "No fue posible renovar el token.");
      }

      if (!replaceSession(data.result, revision)) {
        throw new Error("La sesión cambió durante la renovación." );
      }

      return data.result.accessToken;
    } catch (error) {
      if (
        axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)
      ) {
        clearSession(revision);
      }

      throw error;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function configurePrivateApi(client: AxiosInstance, environmentKey: ApiEnvironmentKey): void {
  client.interceptors.request.use(
    async (config: AuthRequestConfig) => {
      validateEnvironment(environmentKey);

      const current = requireValidSession();
      const revision = getSessionRevision();

      config._sessionRevision = revision;

      let accessToken = current.accessToken;

      const millisecondsUntilExpiration = Date.parse(current.expiresAt) - Date.now();

      if (!Number.isFinite(millisecondsUntilExpiration) || millisecondsUntilExpiration <= 60_000) {
        accessToken = await refreshAccessToken();
      }

      if (getSessionRevision() !== revision || isSessionExpired()) {
        throw new Error("La sesión dejó de ser válida durante la solicitud.");
      }

      config.headers.set("Authorization", `Bearer ${accessToken}`);

      return config;
    }
  );

  client.interceptors.response.use(
    (response) => response,

    async (error: AxiosError<ApiResponse<ApiErrorResult>>) => {
      const original = error.config as | AuthRequestConfig | undefined;
      const status = error.response?.status;
      const code = error.response?.data?.result?.code;

      if (status === 401 && code === "TOKEN_EXPIRED" && original && !original._retry && original._sessionRevision === getSessionRevision()) {
        original._retry = true;

        try {
          const activeSession = requireValidSession();
          const sentAuthorization = original.headers.get("Authorization");
          const sentToken = typeof sentAuthorization === "string" ? sentAuthorization.replace(/^Bearer\s+/i, "") : "";

          let accessToken = activeSession.accessToken;

          if (sentToken === accessToken) {
            accessToken = await refreshAccessToken();
          }

          original.headers.set("Authorization", `Bearer ${accessToken}`);

          return client.request(original);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }

      if (status === 401 && original?._sessionRevision === getSessionRevision()) {
        clearSession(original._sessionRevision);
      }

      return Promise.reject(error);
    }
  );
}

configurePrivateApi(authPrivateApi, "authApiUrl");
configurePrivateApi(meetingsPrivateApi, "meetingsApiUrl");
configurePrivateApi(libraryPrivateApi, "libraryApiUrl");