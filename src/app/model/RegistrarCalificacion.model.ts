export interface CalificacionItemPayload {
  fk_IdItem: number;
  valorItem: number;
  observacion?: string | null;
}

export interface RegistrarCalificacionPayload {
  idProyecto: number;
  idJurado: number;
  observacionGeneral?: string | null;
  umbralAprobacion?: number;
  items: CalificacionItemPayload[];
}
