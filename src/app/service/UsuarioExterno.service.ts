import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { UsuarioExterno } from '../model/UsuarioExterno.model';
@Injectable({
  providedIn: 'root'
})
export class UsuarioExternoService {
  private apiUrl = `${environment.apiUrl}/UsuarioExterno`;

  constructor(private http: HttpClient) { }

  crearUsuarioExterno(UsuarioExterno: UsuarioExterno): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/CrearUsuarioExterno`, UsuarioExterno);
  }
  obtenerUsuariosExternos(documentoParcial: string): Observable<UsuarioExterno[]> {
    return this.http.get<UsuarioExterno[]>(`${this.apiUrl}/ObtenerUsuariosExternos`, {
      params: { documentoParcial }
    });
  }
}
