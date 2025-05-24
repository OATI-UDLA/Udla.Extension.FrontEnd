import { EstadoPersona } from "./EstadoPersona.model";

export interface Usuario {
  mensaje: string;
  usuario: {
    pegE_ID: number;
    nombre: string;
    correo: string;
    documento: string;
    telefono: string;
    estatus: EstadoPersona[]; 
  };
}
