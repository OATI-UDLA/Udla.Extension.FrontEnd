export interface AsignarEvaluador {
  IdProyecto: number;
  pege_id: number;
  Documento: string;
  NombreCompleto: string;
  IdTipoJurado: number;
}

export interface JuradoEdicion {
  pegeId: number;
  documento: string;
  nombreCompleto: string;
  idTipoJurado: number; 
}

export interface EditarJuradosPayload {
  idProyecto: number;
  jurados: JuradoEdicion[]; 
}