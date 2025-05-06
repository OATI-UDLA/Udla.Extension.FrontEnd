        import { Injectable } from '@angular/core';
        import { HttpClient, HttpHeaders } from '@angular/common/http';
        import { Observable } from 'rxjs';
        import { Objetivo } from '../model/Objetivo.model'; 
    import { environment } from 'src/environment/environment.development';

        @Injectable({
        providedIn: 'root'
        })
        export class ObjetivoService {
            private apiUrl = `${environment.apiUrl}/objetivo`;

        private httpOptions = {
            headers: new HttpHeaders({ 'Content-Type': 'application/json' }) 
        };

        constructor(private http: HttpClient) { }

        getObjetivos(): Observable<Objetivo[]> {
            return this.http.get<Objetivo[]>(`${this.apiUrl}/obtenerObjetivo`);
        }

        crearObjetivo(objetivo: Objetivo): Observable<any> {
            return this.http.post(`${this.apiUrl}/crearObjetivo`, objetivo);
        }
        eliminarObjetivo(id: number): Observable<any> {
            return this.http.delete(`${this.apiUrl}/EliminarLinea/${id}`);
        }
        actualizarObjetivo(objetivo: Objetivo): Observable<void> {
            return this.http.put<void>(`${this.apiUrl}/editarObjetivo`, objetivo);
        }
}
