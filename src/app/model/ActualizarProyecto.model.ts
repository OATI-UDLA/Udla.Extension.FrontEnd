export interface ActualizarProyectoCompleto {
    idProyecto: number;
    nombreProyecto: string;
    fechaInicio: string;
    fechaFin: string;
    duracion: number;
    objetivoGeneral: string;
    planteamientoProblema: string;
    metodologia: string;
    justificacion: string;
    componenteInnovador: string;
    poblacionDirigida: string;
    resultadoAcciones: string;
    idConvocatoria: number | null;
    idGrupo: number | null;
    idPresupuesto: number;

    areasTrabajo: number[];
    ciclosVida: number[];
    condicionesPoblacion: number[];
    gruposPoblacionales: number[];
    objetivosEspecificos: ObjetivoEspecifico[];
    productos: ProductoPresupuesto[];
    fuentes: FuenteFinanciacionUpdate[];
}

export interface ObjetivoEspecifico {
    descripcion: string;
    metas: Meta[];
}

export interface Meta {
    descripcion: string;
    actividades: Actividad[];
}

export interface Actividad {
    descripcion: string;
    periodos: number[];
}

export interface ProductoPresupuesto {
  idProducto: number;
  cantidad: number;
  idUnidadMedida: number;
  valorUnitario: number; 
}

export interface FuenteFinanciacionUpdate {
  idFuenteFinanciacion: number; 
  entidad: string;
  valor: number;
}