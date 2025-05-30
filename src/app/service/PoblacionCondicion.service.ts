import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { PoblacionCondicion } from '../model/PoblacionCondicion.model';
@Injectable({
  providedIn: 'root'
})
export class    PoblacionCondicionService {
  private apiUrl = `${environment.apiUrl}/Poblacion`;

constructor(private http: HttpClient) { }

 crearPoblacion(poblacion: PoblacionCondicion): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/crearPoblacion`, poblacion);
  }
  
  obtenerPoblacion(): Observable<PoblacionCondicion[]> {
    return this.http.get<PoblacionCondicion[]>(`${this.apiUrl}/obtenerPoblacion`);
  }
  eliminarPoblacion(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/eliminarPoblacion/${id}`);
  }
  editarPoblacion(poblacion: PoblacionCondicion): Observable<any> {
    return this.http.put(`${this.apiUrl}/editarPoblacion`, poblacion);
  }
}
