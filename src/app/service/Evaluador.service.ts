import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { AsignarEvaluador, EditarJuradosPayload } from '../model/AsignarEvaluador.model';
import { ProyectoJurado, ProyectoJuradoCompleto } from '../model/ProyectoJurado.model';
import { ItemsEvaluacion } from '../model/ItemsEvaluacion.model';
import { RegistrarCalificacionPayload } from '../model/RegistrarCalificacion.model';
import { HabilitarEdicionEvaluacion } from '../model/HabilitarEdicionEvaluacion.model';
import { AsignarJuradoExtra } from '../model/AsignarJuradoExtra.model';

@Injectable({
  providedIn: 'root'
})
export class EvaluadoresService {
  private apiUrl = `${environment.apiUrl}/Evaluadores`;
  private proyecto!: ProyectoJuradoCompleto;

  constructor(private http: HttpClient) { }

  asignarEvaluadores(evaluadores: AsignarEvaluador[]) {
    return this.http.post(`${this.apiUrl}/AsignarEvaluadores`, evaluadores);
  }

  obtenerEvaluadoresPorProyecto(idProyecto: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/EvaluadoresPorProyecto/${idProyecto}`);
  }
  ObtenerProyectosJurado(documento: string): Observable<ProyectoJuradoCompleto[]> {
    return this.http.get<ProyectoJuradoCompleto[]>(`${this.apiUrl}/ProyectosPorJurado/${documento}`);
  }

  setProyecto(proyecto: ProyectoJuradoCompleto) {
    this.proyecto = proyecto;
  }

  getProyecto(): ProyectoJuradoCompleto {
    return this.proyecto;
  }
  ObtenerItemsEvaluacion(idProyecto: number): Observable<ItemsEvaluacion[]> {
    return this.http.get<ItemsEvaluacion[]>(`${this.apiUrl}/items-evaluacion/${idProyecto}`);
  }
  registrarCalificacion(payload: RegistrarCalificacionPayload) {
    return this.http.post<{ message: string }>(`${this.apiUrl}/registrar-calificacion`, payload);
  }
  obtenerCalificacionProyecto(idProyecto: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/calificacion-proyecto/${idProyecto}`);
  }
  habilitarEdicionCalificacion(evaluacion: HabilitarEdicionEvaluacion): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/habilitar-edicion`, evaluacion
    );
  }
  actualizarCalificacion(payload: RegistrarCalificacionPayload) {
    return this.http.put<{ message: string }>(
      `${this.apiUrl}/actualizar`,
      payload
    );
  }
  asignarJuradoExtraManual(dto: AsignarJuradoExtra): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/jurado-extra`, dto);
  }
   editarJurados(dto: EditarJuradosPayload) {
      return this.http.put<{ message: string }>(`${this.apiUrl}/Editarjurados`, dto);
  }
}
