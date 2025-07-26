import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class ClaeService {
  private apiUrl = `${environment.apiUrl}/Clase`;

  constructor(private http: HttpClient) { }

  crearClase(dto: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/crear`, dto);
  }

  obtenerClase(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/obtener`);
  }
  eliminarClase(idClase: number): Observable<any> {
  return this.http.delete(`${this.apiUrl}/EliminarClase/${idClase}`);
}

}
