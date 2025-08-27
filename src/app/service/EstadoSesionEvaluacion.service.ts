import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface EstadoSesionEvaluacion {
  idProyecto: number | null;
  idJurado: number | null;
  puedeEditar: boolean;
  primeraVez: boolean;
  puntajes: number[];          
  observaciones: string[];      
  observacionGeneral: string;    
}


@Injectable({ providedIn: 'root' })
export class EvaluacionSesionService {
  private _estado$ = new BehaviorSubject<EstadoSesionEvaluacion>({
    idProyecto: null,
    idJurado: null,
    puedeEditar: false,
    primeraVez: false,
    puntajes: [],           
    observaciones: [],       
    observacionGeneral: ''   
  });

  estado$ = this._estado$.asObservable();

  set(e: Partial<EstadoSesionEvaluacion>) {
    this._estado$.next({ ...this._estado$.value, ...e });
  }

  reset() {
    this._estado$.next({
      idProyecto: null,
      idJurado: null,
      puedeEditar: false,
      primeraVez: false,
      puntajes: [],
      observaciones: [],
      observacionGeneral: ''
    });
  }

  get snapshot() { return this._estado$.value; }

}
