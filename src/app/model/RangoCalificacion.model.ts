export interface cargarRango {
    id: number;
    estado: string;
    puntajeMinimo: number;
    puntajeMaximo: number;
}

export interface ActualizarRango {
    id: number;
    puntaje_minimo: number;
    puntaje_maximo: number;
}