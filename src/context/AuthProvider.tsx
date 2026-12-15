import { login as loginService, intranetAccess as intranetAccessService, logout as logoutService, registerActivity, } from "../services/authService";
import { getSession, subscribeSession, registerLocalActivity, isSessionExpired, clearSession, } from "../services/authSession";
import type { AuthSession, LoginRequest, ApiErrorResult, IntranetAccessRequest } from "../models/auth.model";
import { useCallback, useEffect, useMemo, useState, } from "react";
import type { ApiResponse, } from "../models/api-response.model";
import type { MenuOption } from "../models/menu-option.model";
import type { AuthContextValue, } from "./AuthContext";
import { AuthContext, } from "./AuthContext";
import { environment } from "@environment";
import type { ReactNode } from "react";
import axios from "axios";

interface AuthProviderProps {
  children: ReactNode;
}

function normalizePath(path: string): string {
  return path.replace(/\/+$/, "") || "/";
}

export function AuthProvider({ children, }: AuthProviderProps) {
  const [session, setSession] = useState<AuthSession | null>(getSession);

  useEffect(() => {
    return subscribeSession(setSession);
  }, []);

  const isAuthenticated = session !== null;
  const user = session?.user ?? null;
  const menuOptions = useMemo(() => session?.menuOptions ?? [], [session]);

  const login = useCallback( async (credentials: LoginRequest) => { await loginService(credentials); }, []);

  const intranetAccess = useCallback(async (request: IntranetAccessRequest) => { await intranetAccessService(request); },[]);
  
  const logout = useCallback(async () => { await logoutService(); }, []);  
  
  const hasPermission = useCallback(
    (path: string): boolean => {
      if (!session) {
        return false;
      }

      const requestedPath = normalizePath(path);

      if (requestedPath === "/inicio") {
        return true;
      }

      return menuOptions.some((option) => option.statusMenuOption === 1 && option.pathMenuOption !== null && normalizePath(option.pathMenuOption) === requestedPath);
    },
    [session, menuOptions]
  );
  
  const getModuleOptions = useCallback(
    (modulePath: string): MenuOption[] => {
      if (!session) {
        return [];
      }

      const normalizedModulePath = normalizePath(modulePath);

      const parent = menuOptions.find((option) => option.statusMenuOption === 1 && option.parentMenuOption === null && option.pathMenuOption !== null && normalizePath(option.pathMenuOption) === normalizedModulePath);

      if (!parent) {
        return [];
      }

      return menuOptions
        .filter((option) => option.statusMenuOption === 1 && option.parentMenuOption === parent.idMenuOption && option.pathMenuOption !== null && normalizePath(option.pathMenuOption).startsWith(`${normalizedModulePath}/`))
        .sort((a, b) => a.orderMenuOption - b.orderMenuOption);
    },
    [session, menuOptions]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    const activityIntervalMs = environment.activityIntervalSeconds * 1000;

    let nextActivityAllowedAt = Date.now() + activityIntervalMs;
    let activityInProgress = false;
    let lastPointerMoveAt = 0;

    const checkExpiration = (): boolean => {
      if (!getSession()) {
        return true;
      }

      if (isSessionExpired()) {
        clearSession();
        return true;
      }

      return false;
    };

    const handleActivity = (): void => {
      if (checkExpiration()) {
        return;
      }

      registerLocalActivity();

      const now = Date.now();

      if (activityInProgress || now < nextActivityAllowedAt) {
        return;
      }

      activityInProgress = true;
      nextActivityAllowedAt = now + activityIntervalMs;

      void registerActivity()
        .catch((error: unknown) => {
          if (!axios.isAxiosError<ApiResponse<ApiErrorResult>>(error)) {
            return;
          }

          if (error.response?.status === 429) {
            const retryAfter = error.response.data?.result ?.retryAfterSeconds;
            nextActivityAllowedAt = Date.now() + (retryAfter && retryAfter > 0 ? retryAfter * 1000 : activityIntervalMs);
          }
        })
        .finally(() => {
          activityInProgress = false;
        });
    };

    const handlePointerMove = (): void => {
      const now = Date.now();

      if (now - lastPointerMoveAt < 1000) {
        return;
      }

      lastPointerMoveAt = now;
      handleActivity();
    };

    const events = [
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ] as const;

    events.forEach((eventName) => {
      document.addEventListener(
        eventName,
        handleActivity,
        { passive: true }
      );
    });

    document.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkExpiration();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    const timerId = window.setInterval(() => {
      checkExpiration();
    }, 1000);

    return () => {
      window.clearInterval(timerId);

      events.forEach((eventName) => {
        document.removeEventListener(
          eventName,
          handleActivity
        );
      });

      document.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isAuthenticated]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      menuOptions,
      isAuthenticated,
      login,
      intranetAccess,
      logout,
      hasPermission,
      getModuleOptions,
    }),
    [
      session,
      user,
      menuOptions,
      isAuthenticated,
      login,
      intranetAccess,
      logout,
      hasPermission,
      getModuleOptions,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}