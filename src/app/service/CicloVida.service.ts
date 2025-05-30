import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { CicloVida } from '../model/CicloVida.model';
@Injectable({
  providedIn: 'root'
})
export class CicloVidaService {
  private apiUrl = `${environment.apiUrl}/CicloVida`;

constructor(private http: HttpClient) { }

 crear(CicloVida: CicloVida): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/CrearCicloVida`, CicloVida);
  }
  
  obtenerCicloVida(): Observable<CicloVida[]> {
    return this.http.get<CicloVida[]>(`${this.apiUrl}/ObtenerCicloVida`);
  }
  eliminarCicloVida(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarCicloVida/${id}`);
  }
  editarCicloVida(CicloVida: CicloVida): Observable<any> {
    return this.http.put(`${this.apiUrl}/EditarCicloVida`, CicloVida);
  }
}
