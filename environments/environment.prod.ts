import type { Environment } from "../src/models/environment.model";

export const environment: Environment = {
  production: true,
  environmentName: "production",
  authApiUrl: "https://api-sigo.calcoweb.co/auth/api",
  meetingsApiUrl: "https://api-sigo.calcoweb.co/meetings/api",
  reservationsApiUrl: "",
  libraryApiUrl: "https://api-sigo.calcoweb.co/library/api",
  sessionIdleTimeoutMinutes: 15,
  activityIntervalSeconds: 120,
};