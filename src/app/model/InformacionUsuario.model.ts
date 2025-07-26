export interface InformacionUsuario {
  pege_id: number;
  documento: string;
  nombres: string;
  apellidos: string;
  dependencia: string;
  programa: string;
  eps: string;
  tipoVinculacion?: string;
  estatus: string;
  esLider?: boolean;
}
