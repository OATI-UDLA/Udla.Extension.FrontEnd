import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment.development';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private apiUrl = `${environment.apiUrl}/Producto`;

  constructor(private http: HttpClient) { }

  crearProducto(dto: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/crear`, dto);
  }

  obtenerProducto(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/obtener`);
  }
  eliminarProducto(idProducto: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/EliminarProducto/${idProducto}`);
  }

}
