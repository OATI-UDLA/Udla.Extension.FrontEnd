import { Permisos } from "./Permisos.model";

export interface Rol {
    nombre: string;
    colorHex: string;
    permisos: number[];
  }
  
  export interface PermisoRol{
    cantidadUsuarios: any;
    idRol: number;
    nombreRol: string;
    colorHex: string; 
    permisos: Permisos[];
    usuarioAsignados?: number;
  }
  export interface PermisoRolConConteo extends PermisoRol {
  usuarioAsignados: number;
}