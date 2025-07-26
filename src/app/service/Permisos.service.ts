import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';
import { Permisos } from '../model/Permisos.model';
import { PermisoRol, Rol } from '../model/Rol.model';
import { RolConConteoUsuarios } from '../model/RolConConteoUsuarios.model';
import { AsignarRolUsuario } from '../model/AsignarUsuarioRol.model';

@Injectable({
    providedIn: 'root'
})
export class PermisosService {
    private apiUrl = `${environment.apiUrl}/RolesPermiso`;
    private apiUrl1 = `${environment.apiUrl}/Usuario`;
    private permisosSubject = new BehaviorSubject<Permisos[]>([]);
    permisos$ = this.permisosSubject.asObservable();
    private httpOptions = {
        headers: new HttpHeaders({ 'Content-Type': 'application/json' })
    };

    constructor(private http: HttpClient) { }

    ObtenerPermisos(): Observable<Permisos[]> {
        return this.http.get<Permisos[]>(`${this.apiUrl}/obtenerPermisos`);
    }
    crearRol(rol: Rol): Observable<any> {
        return this.http.post(`${this.apiUrl}/CrearRol`, rol);
    }
    ObtenerPermisoRol(): Observable<PermisoRol[]> {
        return this.http.get<PermisoRol[]>(`${this.apiUrl}/obtenerPermisoRol`)
    }
    editarRol(rol: PermisoRol): Observable<any> {
        return this.http.put(`${this.apiUrl}/ActualizarRol`, rol, this.httpOptions);
    }
    eliminarRol(idRol: number) {
        return this.http.delete(`${this.apiUrl}/EliminarRol/${idRol}`, this.httpOptions);
    }
    contarUsuariosPorRol() {
        return this.http.get<RolConConteoUsuarios[]>(`${this.apiUrl}/contarUsuariosPorRol`);
    }
    asignarRol(usuariorol: AsignarRolUsuario): Observable<any> {
        return this.http.post(`${this.apiUrl}/asignarRol`, usuariorol);
    }
    ObtenerPermisoRolUsuario(pegeId: number = 1): Observable<PermisoRol[]> {
        return this.http.get<PermisoRol[]>(`${this.apiUrl1}/roles/${pegeId}`);
    }
    obtenerUsuariosPorRol(idRol: number): Observable<any[]> {
        return this.http.get<any[]>(`${this.apiUrl}/usuarios-por-rol/${idRol}`);
    }
    desactivarRolUsuario(pegeId: number, idRol: number): Observable<any> {
        const body = { pegeId, idRol };
        return this.http.put(`${this.apiUrl}/desactivarUsuarioRol`, body, this.httpOptions);
    }
    actualizarPermisos(permisos: Permisos[]) {
        this.permisosSubject.next(permisos);
    }
}
