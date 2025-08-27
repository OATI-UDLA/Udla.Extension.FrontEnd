import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ProyectoCompleto } from '../model/ProyectoCompleto.model';
import { environment } from 'src/environment/environment.development';
import { DetalleProyectosUsuario } from '../model/ProyectoUsuario.model';
import { CronogramaPresupuestoDTo } from '../model/Cronograma.model';
import { ActualizarProyectoCompleto } from '../model/ActualizarProyecto.model';

@Injectable({
  providedIn: 'root'
})
export class ProyectoService {

  private apiUrl = `${environment.apiUrl}/Proyectos`;
  constructor(private http: HttpClient) { }

  crearProyecto(proyecto: ProyectoCompleto): Observable<any> {
    const url = `${this.apiUrl}/crearProyecto`;
    return this.http.post<any>(url, proyecto);
  }
  obtenerProyectosUsuario(documento: string): Observable<DetalleProyectosUsuario> {
    const url = `${this.apiUrl}/obtenerProyectosUsuario/${documento}`;
    return this.http.get<DetalleProyectosUsuario>(url);
  }
  obtenerIndicadoresProyecto(idProyecto: number): Observable<any> {
    const url = `${this.apiUrl}/obtenerIndicadoresProyecto/${idProyecto}`;
    return this.http.get<any>(url);
  }
  obtenerCronogramaProyecto(idProyecto: number): Observable<CronogramaPresupuestoDTo> {
    const url = `${this.apiUrl}/obtenerCronogramaProyecto/${idProyecto}`;
    return this.http.get<CronogramaPresupuestoDTo>(url);
  }
  actualizarProyecto(actualizarProyecto: ActualizarProyectoCompleto): Observable<any> {
    const url = `${this.apiUrl}/actualizarProyecto`;
    return this.http.post<any>(url, actualizarProyecto);
  }
}
