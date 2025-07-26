import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class DivisionService {
  private apiUrl = `${environment.apiUrl}/Division`;

  constructor(private http: HttpClient) { }

  crearDivision(dto: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/crear`, dto);
  }

  obtenerDivisiones(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/obtener`);
  }
  eliminarDivision(idDivison: number): Observable<any> {
  return this.http.delete(`${this.apiUrl}/EliminarDivision/${idDivison}`);
}

}
