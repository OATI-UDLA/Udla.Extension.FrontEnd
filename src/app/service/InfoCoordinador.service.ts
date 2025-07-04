import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { InforCoordinador } from '../model/InforCoordinador.model';
import { environment } from 'src/environment/environment.development';
import { Semestre } from '../model/Semestre.model';

@Injectable({
    providedIn: 'root'
})
export class InfoCoordinadorService {

    private apiUrl = `${environment.apiUrl}/InfoCoordinador`;
    constructor(private http: HttpClient) { }

    obtenerInfoCoordinador(documento: string): Observable<InforCoordinador[]> {
        const url = `${this.apiUrl}/ObtenerInfoCoordinador/${documento}`;
        return this.http.get<InforCoordinador[]>(url);
    }
    obtenerSemestre(documento: string): Observable<Semestre[]> {
        const url = `${this.apiUrl}/ObtenerSemestre/${documento}`;
        return this.http.get<Semestre[]>(url);  
    }
}
