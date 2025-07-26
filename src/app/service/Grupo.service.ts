import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class GrupoService {
  private apiUrl = `${environment.apiUrl}/Grupo`;

  constructor(private http: HttpClient) { }

  crearGrupo(dto: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/crear`, dto);
  }

  obtenerGrupo(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/obtener`);
  }
  eliminarGrupo(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarGrupo/${id}`);
  }
}
