export interface IndicadoresProyecto {
  objetivosEspecificos: ObjetivoEspecifico[];
  areasTrabajo: AreaTrabajo[];
  ciclosVida: CicloVital[];
  poblacionesCondicion: PoblacionCondicion[];
  gruposProyecto: GrupoProyecto[];
}

export interface ObjetivoEspecifico {
  idObjetivoEspecifico: number;
  descripcion: string;
  estado: string;
  fk_IdProyecto: number;
}

export interface AreaTrabajo {
  idAreaTrabajo: number;
  descripcion: string;
  estado: string;
}

export interface CicloVital {
  idCicloVital: number;
  descripcion: string;
  estado: string;
}

export interface PoblacionCondicion {
  idPoblacion: number;
  descripcion: string;
  estado: string;
}

export interface GrupoProyecto {
  idGrupo: number;
  descripcion: string;
  estado: string;
}
