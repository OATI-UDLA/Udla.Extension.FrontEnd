import { ObtenerItemEstandar, ObtenerObjetivo, ObtenertLinea } from "./ObtenerObjetivo.model";

export interface ConvocatoriaCompleta {
    idConvocatoria: number;
    titulo: string;
    descripcion: string;
    resolucion: string;
    nResolucion: string;
    fechaInicio: string; 
    fechaFin: string;    
    duracion: number;
    estado: string;
    idModalidad: number | null;
    modalidadNombre: string | null;
    objetivos: ObtenerObjetivo[];
    lineas: ObtenertLinea[];
    items: ObtenerItemEstandar[];
  }