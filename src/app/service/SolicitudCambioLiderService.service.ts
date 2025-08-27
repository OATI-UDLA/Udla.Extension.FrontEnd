import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
    providedIn: 'root'
})
export class SolicitudCambioLiderService {
    private apiUrl = `${environment.apiUrl}/CambioLider`;

    constructor(private http: HttpClient) { }

    crearSolicitud(dto: any): Observable<number> {
        return this.http.post<number>(`${this.apiUrl}/solicitar`, dto);
    }
    obtenerSolicitudes(documento: string): Observable<any[]> {
        const params = new HttpParams().set('documento', (documento ?? '').trim());
        return this.http.get<any[]>(`${this.apiUrl}/solicitudes`, { params });
    }
    procesarSolicitudCambioLider(command: { idSolicitud: number, accion: string, documentoSesion: string }): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/procesar`, command);
    }
}
