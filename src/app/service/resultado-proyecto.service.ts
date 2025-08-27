import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { ResultadoProyecto, CrearResultadoProyecto } from '../model/ResultadoProyecto.model';

@Injectable({
    providedIn: 'root'
})
export class ResultadoProyectoService {

    private apiUrl = `${environment.apiUrl}/ResultadoProyecto`;

    constructor(private http: HttpClient) { }

    insertarResultado(dto: CrearResultadoProyecto): Observable<any> {
        return this.http.post(`${this.apiUrl}/insertar`, dto);
    }

    obtenerResultado(idProyecto: number): Observable<ResultadoProyecto> {
        return this.http.get<ResultadoProyecto>(`${this.apiUrl}/obtener/${idProyecto}`);
    }
    subirArchivosResultado(idProyecto: number, archivos: File[]): Observable<any> {
        const formData = new FormData();
        formData.append('idProyecto', idProyecto.toString());

        for (const archivo of archivos) {
            formData.append('archivos', archivo);
        }

        return this.http.post(`${this.apiUrl}/subir-archivos`, formData);
    }
    obtenerRutasArchivos(idProyecto: number): Observable<string[]> {
        return this.http.get<string[]>(`${this.apiUrl}/rutas`, {
            params: { idProyecto: idProyecto.toString() }
        });
    }
    obtenerUrlDescarga(nombreArchivo: string): string {
        return `${this.apiUrl}/descargar?id=${encodeURIComponent(nombreArchivo)}`;
    }

}
