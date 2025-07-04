import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { AreaTrabajo } from '../model/AreaTrabajo.model';
@Injectable({
  providedIn: 'root'
})
export class AreaTrabajoService {
  private apiUrl = `${environment.apiUrl}/AreaTrabajo`;

constructor(private http: HttpClient) { }

 crearAreaTrabajo(AreaTrabajo: AreaTrabajo): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/CrearAreaTrabajo`, AreaTrabajo);
  }
  
  obtenerAreasTrabajo(): Observable<AreaTrabajo[]> {
    console.log('Obteniendo áreas de trabajo desde el servicio');
    return this.http.get<AreaTrabajo[]>(`${this.apiUrl}/ObtenerAreaTrabajo`);
  }
  eliminarAreaTrabajo(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarAreaTrabajo/${id}`);
  }
  editarAreaTrabajo(areaTrabajo: AreaTrabajo): Observable<any> {
    return this.http.put(`${this.apiUrl}/EditarAreaTrabajo`, areaTrabajo);
  }
}
