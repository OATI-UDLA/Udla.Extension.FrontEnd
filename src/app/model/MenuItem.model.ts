export interface MenuItem {
  titulo: string;
  ruta?: string;
  icono?: string;
  permisosRequeridos: number[];
  submenus?: MenuItem[];
  requiereSerLider?: boolean;
}