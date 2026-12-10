import type { ApiResponse } from "../models/api-response.model";
import type { ApiErrorResult, } from "../models/auth.model";
import axios from "axios";

export function getErrorMessage(error: unknown): string {

  if (axios.isAxiosError<ApiResponse<ApiErrorResult>>(error)) {
    
    if (!error.response) {
      return "No fue posible conectar con Authentication.";
    }

    if (error.response.data?.message) {
      return error.response.data.message;
    }

    switch (error.response.status) {
      case 400:
        return "Los datos enviados no son válidos.";
      case 401:
        return "Usuario, contraseña o sesión inválidos.";
      case 403:
        return "No tienes permisos para realizar esta operación.";
      case 429:
        return "Demasiadas solicitudes. Intenta nuevamente.";
      case 503:
        return "El servicio no está disponible temporalmente.";
      default:
        return "Ocurrió un error inesperado.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Ocurrió un error inesperado.";
}