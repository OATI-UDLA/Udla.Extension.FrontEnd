import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Modalidad } from '../model/Modalidad.model';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class ModalidadService {
  private apiUrl = `${environment.apiUrl}/Modalidad`;

  constructor(private http: HttpClient) {}

  obtenerModalidades(): Observable<Modalidad[]> {
    return this.http.get<Modalidad[]>(`${this.apiUrl}/ObtenerModalidades`);
  }

  crearModalidad(modalidad: Modalidad): Observable<any> {
    return this.http.post(`${this.apiUrl}/CrearModalidad`, modalidad);
  }

  eliminarModalidad(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarModalidad/${id}`);
  }

  editarModalidad(modalidad: Modalidad): Observable<any> {
    return this.http.put(`${this.apiUrl}/EditarModalidad`, modalidad);
  }
}
