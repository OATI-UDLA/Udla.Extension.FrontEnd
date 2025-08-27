export interface ProyectoJurado {
  idProyecto: number;
  nombreProyecto: string;
  fechaPresentacion: Date;
  fechaInicio: Date;
  fechaFin: Date;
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
  estadoProyecto: string;
  observacionProyecto: string;
  fechaEstadoProyecto: Date;
}

export interface ParticipanteInterno {
  pegeid: number;
  nombreCompleto: string;
  documentoIdentidad: string;
  tipoVinculacion: string;
  idGrupo: number;
  tituloGrupo: string | null;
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
  fk_IdProyecto: number;
}

export interface ProyectoJuradoCompleto {
  proyecto: ProyectoJurado;
  participantesInternos: ParticipanteInterno[]; 
  participantesExternos: ParticipanteExterno[];
}
