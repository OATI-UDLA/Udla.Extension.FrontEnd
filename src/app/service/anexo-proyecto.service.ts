import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { AnexoProyecto, ObtenerAnexoProyecto } from '../model/AnexoProyecto.model';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
    providedIn: 'root'
})
export class AnexoProyectoService {
    private apiUrl = `${environment.apiUrl}/ProyectoAnexo`;
    constructor(private http: HttpClient) { }

    guardarAnexos(formData: FormData): Observable<any> {
        return this.http.post(this.apiUrl, formData);
    }
    obtenerAnexos(idProyecto: string): Observable<ObtenerAnexoProyecto> {
        console.log(`Obteniendo anexos para el proyecto: ${idProyecto}`);
        const url = `${this.apiUrl}/anexos/${idProyecto}`;
        return this.http.get<ObtenerAnexoProyecto>(url);
    }
    getUrlArchivo(ruta: string): string {
        return `${environment.apiUrl}/archivo/${ruta}`;
    }

}
