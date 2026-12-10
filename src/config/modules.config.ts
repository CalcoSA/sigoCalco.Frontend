export type ModuleKey =
  | "configuration"
  | "library"
  | "meetings"
  | "reservations";

export interface ModuleConfig {
  key: ModuleKey;
  title: string;
  path: string;
  image: string;
}

export const modules: ModuleConfig[] = [
  {
    key: "configuration",
    title: "Configuración",
    path: "/configuracion",
    image: "/images/Boton1.jpg",
  },
  {
    key: "library",
    title: "Biblioteca",
    path: "/biblioteca",
    image: "/images/Boton2.jpg",
  },
  {
    key: "meetings",
    title: "Actas",
    path: "/actas",
    image: "/images/Boton3.jpg",
  },
  {
    key: "reservations",
    title: "Reserva de Salas",
    path: "/reservas",
    image: "/images/Boton4.jpg",
  },
];

export function getModule(key: ModuleKey): ModuleConfig {
  const module = modules.find((item) => item.key === key);

  if (!module) {
    throw new Error(`Módulo no encontrado: ${key}`);
  }

  return module;
}