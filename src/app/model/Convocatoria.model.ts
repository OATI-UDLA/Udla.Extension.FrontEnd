import { ItemParametrizado } from "./ItemParametrizado.model";
import { ReglaParametrizada } from "./ReglaParametrizada.model";

export interface Convocatoria {
  id?: number;
  titulo: string;
  resolucion: string;
  nResolucion: string; 
  descripcion: string;
  fechaInicio: Date | string | null;
  fechaFin: Date | string | null;  
  duracion: number;
  modalidadId?: number | null; 
  nombremodalidad?: string[];
  objetivos?: number[];
  lineas?: number[];
  estado?: string;
  nombreLineas?: string[];
  items?: ItemParametrizado[];
  reglas?: ReglaParametrizada[];
  nombreItems?: string[];
}
