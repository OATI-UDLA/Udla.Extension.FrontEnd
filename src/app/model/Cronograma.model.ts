export interface CronogramaDTo {
  idMeta: number;
  metaDescripcion: string;
  fK_IdObjetivo: number;
  idActividad: number;
  actividadDescripcion: string;
  fK_IdMeta: number;
  idPeriodo: number;
  nombreSemana: string;
}

export interface PresupuestoProductoDTo {
  idPresupuesto: number;
  idProducto: number;
  codigo: string;
  nombre: string;
  total: number;
  nombreUnidad: string;
  descripcionUnidad: string;
  cantidad: number;
  valorUnitario: number;
}

export interface FuenteFinanciacionDTo {
  idFuenteFinanciacion: number;
  entidad: string;
  valor: number;
}
export interface CronogramaPresupuestoDTo {
  cronograma: CronogramaDTo[];
  presupuestoProductos: PresupuestoProductoDTo[];
  fuentesFinanciacion: FuenteFinanciacionDTo[];
}
