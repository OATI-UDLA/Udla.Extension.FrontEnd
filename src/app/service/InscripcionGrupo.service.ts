import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { GrupoInscrito, InscripcionGrupo } from '../model/InscripcionGrupo.model';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { ObjetivoGrupo } from '../model/ObjetivoGrupo.model';
import { EstadoGrupo } from '../model/EstadoGrupo.model';

@Injectable({
  providedIn: 'root'
})
export class InscripcionGrupoService {
  private baseUrl = `${environment.apiUrl}/InscripcionGrupo`

  constructor(private http: HttpClient) { }

  crearGrupo(data: InscripcionGrupo): Observable<number> {
    return this.http.post<number>(`${this.baseUrl}/CrearInscripcionGrupo`, data);
  }

  obtenerGruposInscritos(): Observable<GrupoInscrito[]> {
    return this.http.get<GrupoInscrito[]>(`${this.baseUrl}/ObtenerInscripciones`);
  }
  obtenerObjetivosGrupo(idGrupo: string): Observable<ObjetivoGrupo[]> {
    return this.http.get<ObjetivoGrupo[]>(`${this.baseUrl}/ObtenerObjetivosGrupo/${idGrupo}`);
  }
  ActualizarEstadoGrupo(data: EstadoGrupo): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/actualizar-estado`, data);
  }
  obtenerHistorialGrupo(documento: string): Observable<GrupoInscrito[]> {
    return this.http.get<GrupoInscrito[]>(`${this.baseUrl}/historial?documento=${documento}`);
  }
  editarGrupo(idGrupo: number, grupo: InscripcionGrupo): Observable<any> {
    return this.http.put(`${this.baseUrl}/EditarInscripcionGrupo?idGrupo=${idGrupo}`, grupo);
  }
  asignarLiderConArchivo(data: FormData): Observable<any> {
    return this.http.post(`${this.baseUrl}/asignar-lider-con-archivo`, data);
  }


}
