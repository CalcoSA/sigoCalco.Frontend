import type { Environment } from "../src/models/environment.model";

export const environment: Environment = {
  production: false,
  environmentName: "qa",
  authApiUrl: "https://api-sigo-qa.calcoweb.co/auth/api",
  meetingsApiUrl: "https://api-sigo-qa.calcoweb.co/meetings/api",
  reservationsApiUrl: "",
  libraryApiUrl: "https://api-sigo-qa.calcoweb.co/library/api",
  sessionIdleTimeoutMinutes: 15,
  activityIntervalSeconds: 120,
};