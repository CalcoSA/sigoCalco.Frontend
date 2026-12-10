export interface Environment {
  production: boolean;
  environmentName: "development" | "qa" | "production";
  authApiUrl: string;
  meetingsApiUrl: string;
  reservationsApiUrl: string;
  libraryApiUrl: string;
  sessionIdleTimeoutMinutes: number;
  activityIntervalSeconds: number;
}