import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import {  AsignarEvaluador } from '../model/AsignarEvaluador.model';

@Injectable({
  providedIn: 'root'
})
export class EvaluadoresService {
  private apiUrl = `${environment.apiUrl}/Evaluadores`;

  constructor(private http: HttpClient) { }

  AsignarEvaluadores(dto: AsignarEvaluador): Observable<any> {
    return this.http.post(`${this.apiUrl}/AsignarEvaluadores`, dto);
  }
  obtenerEvaluadoresPorProyecto(idProyecto: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/EvaluadoresPorProyecto/${idProyecto}`);
  }
}
