export interface ObtenerObjetivo {
  idObjetivo: number;
  nombre: string;
}

export interface ObtenertLinea {
    idLinea: number;
    nombre: string;
}
  
export interface ObtenerItemEstandar {
  idItem: number;
  titulo: string;
  pregunta: string;
  puntajeMax: number;
  puntajeMin: number;
}