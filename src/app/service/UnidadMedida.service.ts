import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class UnidadMedidaService {
  private apiUrl = `${environment.apiUrl}/UnidadMedida`;

  constructor(private http: HttpClient) { }

  crearUnidadMedida(dto: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/CrearUnidadMedida`, dto);
  }

  obtenerUnidadMedida(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/ObtenerUnidadMedida`);
  }
  eliminarUnidadMedida(idUnidad: number): Observable<any> {
  return this.http.delete(`${this.apiUrl}/EliminarUnidadMedida/${idUnidad}`);
}

}
