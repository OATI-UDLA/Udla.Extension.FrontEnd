export interface ResultadoProyecto {
    idResultadoProyecto: number;
    fk_IdProyecto: number;
    descripcionAcciones: string;
    enumeracionResultados: string;
    gradoImpacto: string;
    aportePerspectiva: string;
    actoresRelevantes: string;
    conclusiones: string;
    fechaRegistro: string; 
}
export interface CrearResultadoProyecto {
  fk_IdProyecto: number;
  descripcionAcciones: string;
  enumeracionResultados: string;
  gradoImpacto: string;
  aportePerspectiva: string;
  actoresRelevantes: string;
  conclusiones: string;
}