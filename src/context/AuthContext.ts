import type { AuthSession, AuthUser, IntranetAccessRequest, LoginRequest, } from "../models/auth.model";
import type { MenuOption } from "../models/menu-option.model";
import { createContext, useContext } from "react";

export interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  menuOptions: MenuOption[];
  isAuthenticated: boolean;

  login: (credentials: LoginRequest) => Promise<void>;
  intranetAccess: (request: IntranetAccessRequest) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (path: string) => boolean;
  getModuleOptions: (modulePath: string) => MenuOption[];
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }

  return context;
}