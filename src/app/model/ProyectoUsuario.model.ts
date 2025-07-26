export interface ProyectoUsuario {
  idProyecto: number;
  nombreProyecto: string;
  fechaPresentacion: Date
  fechaInicio: string;
  fechaFin: string;
  duracion: number;
  objetivoGeneral: string;
  planteamientoProblema: string;
  metodologia: string;
  justificacion: string;
  componenteInnovador: string;
  poblacionDirigida: string;
  resultadoAcciones3_1: string;
  estado: string;
  fk_IdConvocatoria: number;
  tituloConvocatoria: string;
  descripcion: string;
  estadoConvocatoria: string;
}

export interface ParticipanteInterno {
  pegeId: number;
  nombreCompleto: string;
  documentoIdentidad: string;
  tipoVinculacion: string;
  idGrupo: number;
  tituloGrupo: string;
  esLider: boolean;
  idProyecto: number;
}

export interface ParticipanteExterno {
  idUsuarioExterno: number;
  nombres: string;
  apellidos: string;
  documentoIdentidad: string;
  correo: string;
  eps: string;
  idProyecto: number;
}

export interface SeguimientoProyecto {
  idSeguimientoProyecto: number;
  fecha: string;
  estado: string;
  observacion: string;
  fK_IdProyecto: number; 
}
export interface DetalleProyectosUsuario {
  proyectos: ProyectoUsuario[];
  participantesInternos: ParticipanteInterno[];
  participantesExternos: ParticipanteExterno[];
  seguimientos: SeguimientoProyecto[];
}

