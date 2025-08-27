import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { Convocatoria } from '../model/Convocatoria.model';
import { environment } from 'src/environment/environment.development';
import { ConvocatoriaCompleta } from '../model/ObtenerConvocatoria.models';

@Injectable({
  providedIn: 'root'
})
export class ConvocatoriaService {
  convocatoriaSeleccionada?: ConvocatoriaCompleta;
  private apiUrl = `${environment.apiUrl}/Convocatoria`;

  constructor(private http: HttpClient) { }

  crearConvocatoria(convocatoria: Convocatoria): Observable<any> {
    console.log('Objeto convocatoria a enviar:', convocatoria);
    return this.http.post<any>(`${this.apiUrl}/CrearConvocatoria`, convocatoria);
  }

  obtenerConvocatorias(): Observable<ConvocatoriaCompleta[]> {
    return this.http.get<ConvocatoriaCompleta[]>(`${this.apiUrl}/ObtenerConvocatoria`);
  }

  obtenerConvocatoriaPorId(id: number): Observable<Convocatoria> {
    return this.http.get<Convocatoria>(`${this.apiUrl}/${id}`);
  }

  actualizarConvocatoria(id: number, convocatoria: Convocatoria): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/editar/${id}`, convocatoria);
  }

  eliminarConvocatoria(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/eliminar/${id}`);
  }

  actualizarEstado(id: number, estado: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/estado/${id}`, { NuevoEstado: estado });
  }

  aplazarConvocatoria(data: {
    idConvocatoria: number;
    nuevaFechaInicio?: string;  
    nuevaFechaFin: string;      
    archivo: File;
  }) {
    const form = new FormData();
    form.append('IdConvocatoria', String(data.idConvocatoria));
    if (data.nuevaFechaInicio) form.append('NuevaFechaInicio', data.nuevaFechaInicio);
    form.append('NuevaFechaFin', data.nuevaFechaFin);
    form.append('Archivo', data.archivo);

    return this.http.post<any>(`${this.apiUrl}/Aplazar`, form);
  }

}
