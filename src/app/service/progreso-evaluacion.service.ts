import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface EstadoEvaluacion {
  puntajeTotal: number;
  puntajeMaximo: number;
  porcentaje: number;
  completados: number;
  totalItems: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProgresoEvaluacionService {

  private estadoSubject = new BehaviorSubject<EstadoEvaluacion>({
    puntajeTotal: 0,
    puntajeMaximo: 0,
    porcentaje: 0,
    completados: 0,
    totalItems: 0
  });

  estado$ = this.estadoSubject.asObservable();

  actualizarEstado(estado: EstadoEvaluacion) {
    this.estadoSubject.next(estado);
  }
  reset() {
    this.actualizarEstado({
      puntajeTotal: 0,
      puntajeMaximo: 0,
      porcentaje: 0,
      completados: 0,
      totalItems: 0
    });
  }
}
