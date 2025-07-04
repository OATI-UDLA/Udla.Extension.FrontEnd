import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { PoblacionGrupo } from '../model/PoblacionGrupo.model';
@Injectable({
  providedIn: 'root'
})
export class PoblacionGrupoService {
  private apiUrl = `${environment.apiUrl}/PoblacionGrupo`;

constructor(private http: HttpClient) { }

 crearPoblacionGrupo(poblacionGrupo: PoblacionGrupo): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/CrearPoblacionGrupo`, poblacionGrupo);
  }
  
  obtenerPoblacionGrupo(): Observable<PoblacionGrupo[]> {
    return this.http.get<PoblacionGrupo[]>(`${this.apiUrl}/ObtenerPoblacionGrupo`);
  }
  eliminarPoblacionGrupo(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarPoblacionGrupo/${id}`);
  }
  editarPoblacionGrupo(poblacionGrupo: PoblacionGrupo): Observable<any> {
    return this.http.put(`${this.apiUrl}/EditarPoblacionGrupo`, poblacionGrupo);
  }
}
