export interface ProyectoCompleto {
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
    areasTrabajo: number[];
    ciclosVida: number[];
    condicionesPoblacion: number[];
    gruposPoblacionales: number[];
    objetivosEspecificos: ObjetivoEspecifico[];
    productos: ProductoPresupuesto[];
    fuentes: FuenteFinanciacion[];
    documentosInternos: string[];
    documentosExternos: string[];
    nombreGrupo: string;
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

export interface FuenteFinanciacion {
    entidad: string;
    valor: number;
}
