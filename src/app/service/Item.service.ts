import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ItemEstandar } from '../model/Item.model';
import { environment } from 'src/environment/environment.development';

export interface ItemConvocatoria {
  idConvocatoria: number;
  items: {
    titulo: string;
    pregunta: string;
    esEstandar: boolean;
    estado: boolean;
    puntajeMax: number;
    puntajeMin: number;
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class ItemService {

  private apiUrl = `${environment.apiUrl}/Item`;

  constructor(private http: HttpClient) { }

  getItemsEstandar(): Observable<ItemEstandar[]> {
    return this.http.get<ItemEstandar[]>(`${this.apiUrl}/ObtenerItemEstandar`);
  }
  asignarItems(dto: ItemConvocatoria): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/asignar-items`, dto);
  }
}
