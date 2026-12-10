import { Navigate, Outlet, } from "react-router";
import { useAuth } from "../context/AuthContext";

interface ModuleAccessRouteProps {
  path: string;
}

export function ModuleAccessRoute({path,}: ModuleAccessRouteProps) {
  const { hasPermission } = useAuth();

  if (!hasPermission(path)) {
    return <Navigate to="/inicio" replace />;
  }

  return <Outlet />;
}