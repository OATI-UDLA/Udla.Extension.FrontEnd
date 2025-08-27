export interface SolicitudCambioLiderDto {
  idGrupo: number;
  solicitanteId: number;
  nuevoLiderId: number;
  observacion?: string;
  archivoSoporte?: File | null;
}

export interface SolicitudCambioLiderRespuestaDto {
  idSolicitud: number;
  idGrupo: number;
  nombreGrupo: string;
  idSolicitante: number;
  nombreSolicitante: string;
  idNuevoLider: number;
  nombreNuevoLider: string;
  fechaSolicitud: string; 
  estadoSolicitud: string;
  observacion?: string;
  archivoSoporte?: string; 
}
