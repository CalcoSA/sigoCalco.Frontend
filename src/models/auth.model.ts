import type { MenuOption } from "./menu-option.model";

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthUser {
  idUser: number;
  wordpressUserId: number;
  userLogin: string;
  userName: string;
  email: string;
  statusUser: boolean;
  idRole: number;
  nameRole: string;
  statusRole: number;
}

export interface AuthSession {
  tokenType: string;
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  sessionExpiresAt: string;
  user: AuthUser;
  menuOptions: MenuOption[];
}

export interface ActivityResult {
  sessionExpiresAt: string;
}

export interface ApiErrorResult {
  code?: string;
  sessionExpiresAt?: string | null;
  retryAfterSeconds?: number | null;
}

export interface IntranetAccessRequest {
  userLogin: string;
  ts: number;
  sig: string;
}