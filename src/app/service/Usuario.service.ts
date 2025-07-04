import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { Usuario } from '../model/Usuario.model';
import { LoginRequest } from '../model/LoginRequest.model';
import { InformacionUsuario } from '../model/InformacionUsuario.model';

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private apiUrl = `${environment.apiUrl}/Login`;
  private apiURLBusqeuda = `${environment.apiUrl}/Usuario`
  constructor(private http: HttpClient) { }

  loginUsuario(credentials: LoginRequest): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.apiUrl}/LoginUsuario`, credentials, {
      withCredentials: true,
    }).pipe(
      tap((response) => {
        console.log('Respuesta de la API:', response);
      })
    );
  }
  buscarUsuariosPorPrefijo(documento: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiURLBusqeuda}/BuscarPrefijo?documento=${documento}`);
  }

  InformacionUsuario(documento: string): Observable<InformacionUsuario[]> {
    return this.http.get<InformacionUsuario[]>(`${this.apiURLBusqeuda}/ConsultarInformacion?documento=${documento}`, {
      withCredentials: true,
    });
  }


}
