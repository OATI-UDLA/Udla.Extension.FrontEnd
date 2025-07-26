export interface AnexoProyecto {
  idProyecto: string;
  referencias: string;
  anexosTexto: string;
  archivos: File[];
}

export interface ObtenerAnexoProyecto {
  idProyecto: string;
  referencias: string[];
  anexosTexto: string;
  archivos: AnexoArchivo[];
}

export interface AnexoArchivo {
  nombre: string;
  tipo: string;
  ruta: string;
}
