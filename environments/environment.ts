import type { Environment } from "../src/models/environment.model";

export const environment: Environment = {
  production: false,
  environmentName: "development",
  authApiUrl: "https://localhost:64845/api",
  meetingsApiUrl: "https://localhost:7298/api",
  reservationsApiUrl: "",
  libraryApiUrl: "https://localhost:7087/api",
  sessionIdleTimeoutMinutes: 15,
  activityIntervalSeconds: 120,
};