export interface Integrante {
  pege_id: number;
  documento: string;
  nombreCompleto: string;
  esLider: boolean;
}

  export interface InscripcionGrupo {
    titulo: string;
    idAreaTrabajo: number | null;
    integrantes: Integrante[];
    objetivos: string[];
    estado?: string;
  }

export interface UsuarioInterno {
  pege_id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  dependencia: string;
  programa: string;
  eps: string;
  tipoVinculacion: string;
  estatus: string;
  esLider: boolean;
}

export interface UsuarioExterno {
  documentoIdentidad: number;
  nombres: string;
  apellidos: string;
  correo: string;
  eps: string;
}

export interface GrupoInscrito {
  objetivos: string[];
  idGrupo: number;
  titulo: string;
  areaTrabajo: string;
  fechaCreacion: string;
  internos: UsuarioInterno[];
  externos: UsuarioExterno[];
  liderNombreCompleto?: string;
  liderDocumento?: string;
  estadoActual: string;
  observacion: string;
  esLiderDelGrupo?: boolean;
}
