import { useAuth } from "../context/AuthContext";
import { Navigate, Outlet } from "react-router";

export function PublicRoute() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/inicio" replace />;
  }

  return <Outlet />;
}