import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { ActualizarRango, cargarRango } from '../model/RangoCalificacion.model';

@Injectable({
  providedIn: 'root'
})
export class RangoService {
  private apiUrl = `${environment.apiUrl}/RangoCalificacion`;  

  constructor(private http: HttpClient) { }

  crearRango(dto: cargarRango[]): Observable<any> {
    return this.http.post(`${this.apiUrl}/crear`, dto);
  }
  actualizarRango(dto: ActualizarRango[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/actualizar`, dto);
  }
  obtenerRangos(): Observable<cargarRango[]> {
    return this.http.get<cargarRango[]>(`${this.apiUrl}/obtener`);
  }
}
