import { Component } from '@angular/core';
import { ActualizarRango, cargarRango } from 'src/app/model/RangoCalificacion.model';
import { RangoService } from 'src/app/service/RangoCalificacion.service';

@Component({
  selector: 'app-parametrizacion',
  templateUrl: './parametrizacion.component.html',
  styleUrls: ['./parametrizacion.component.css']
})
export class ParametrizacionComponent {
  aprobadoMin = 0;
  aprobadoMax = 0;

  aplazadoMin = 0;
  aplazadoMax = 0;

  rechazadoMin = 0;
  rechazadoMax = 0;

  errorMsg = '';
  alerta: { tipo: string, mensaje: string } | null = null;
  isEditable = true;
  originalData: any;
  showEditButtons = false;
  rangosConId: ActualizarRango[] = [];

  constructor(private rangoService: RangoService) { }

  ngOnInit(): void {
    this.obtenerRangos();
  }

  obtenerRangos(): void {
    this.rangoService.obtenerRangos().subscribe(
      (rangos) => {
        if (rangos && rangos.length > 0) {
          this.rangosConId = rangos.map(rango => ({
            id: rango.id,
            puntaje_minimo: rango.puntajeMinimo,
            puntaje_maximo: rango.puntajeMaximo
          }));
          this.aprobadoMin = this.rangosConId[0].puntaje_minimo;
          this.aprobadoMax = this.rangosConId[0].puntaje_maximo;

          this.aplazadoMin = this.rangosConId[1].puntaje_minimo;
          this.aplazadoMax = this.rangosConId[1].puntaje_maximo;

          this.rechazadoMin = this.rangosConId[2].puntaje_minimo;
          this.rechazadoMax = this.rangosConId[2].puntaje_maximo;

          this.originalData = { ...this.rangosConId };
          this.isEditable = false;
        }
      },
      (error) => {
        console.error('Error al obtener los rangos:', error);
      }
    );
  }
  onRangeChange() {
    this.aprobadoMin = clamp(this.aprobadoMin);
    this.aprobadoMax = clamp(this.aprobadoMax);
    this.aplazadoMin = clamp(this.aplazadoMin);
    this.aplazadoMax = clamp(this.aplazadoMax);
    this.rechazadoMin = clamp(this.rechazadoMin);
    this.rechazadoMax = clamp(this.rechazadoMax);
    if (this.aprobadoMin > this.aprobadoMax) {
      this.aprobadoMax = this.aprobadoMin;
    }
    if (this.aplazadoMin > this.aplazadoMax) {
      this.aplazadoMax = this.aplazadoMin;
    }
    if (this.rechazadoMin > this.rechazadoMax) {
      this.rechazadoMax = this.rechazadoMin;
    }
    const overlaps =
      rangeOverlap(this.rechazadoMin, this.rechazadoMax, this.aplazadoMin, this.aplazadoMax) ||
      rangeOverlap(this.rechazadoMin, this.rechazadoMax, this.aprobadoMin, this.aprobadoMax) ||
      rangeOverlap(this.aplazadoMin, this.aplazadoMax, this.aprobadoMin, this.aprobadoMax);

    if (overlaps) {
      this.errorMsg = 'Hay rangos superpuestos. Ajusta los valores para que no se crucen.';
    } else {
      this.errorMsg = '';
    }

    function clamp(n: any): number {
      const v = Number(n ?? 0);
      if (isNaN(v)) return 0;
      return Math.max(0, Math.min(100, v));
    }

    function rangeOverlap(aMin: number, aMax: number, bMin: number, bMax: number) {
      return Math.max(aMin, bMin) <= Math.min(aMax, bMax);
    }
  }

  guardarParametrizacion() {
    if (this.errorMsg) {
      return;
    }
    const rangos: cargarRango[] = [
      {
        id: 0,
        estado: 'Aprobado',
        puntajeMinimo: this.aprobadoMin,
        puntajeMaximo: this.aprobadoMax
      },
      {
        id: 0,
        estado: 'Aplazado',
        puntajeMinimo: this.aplazadoMin,
        puntajeMaximo: this.aplazadoMax
      },
      {
        id: 0,
        estado: 'Rechazado',
        puntajeMinimo: this.rechazadoMin,
        puntajeMaximo: this.rechazadoMax
      }
    ];
    this.rangoService.crearRango(rangos).subscribe(
      response => {
        this.alerta = { tipo: 'success', mensaje: 'Rangos creados con éxito.' };
        this.isEditable = false;
        this.showEditButtons = false;
        setTimeout(() => {
          this.alerta = null;
        }, 5000);
      },
      error => {
        this.alerta = { tipo: 'error', mensaje: 'Error al crear los rangos.' };
        setTimeout(() => {
          this.alerta = null;
        }, 5000);
      }
    );
  }

  actualizarParametrizacion() {
    if (this.errorMsg) {
      return;
    }
    const rangos: ActualizarRango[] = [
      {
        id: this.rangosConId[0].id,
        puntaje_minimo: this.aprobadoMin,
        puntaje_maximo: this.aprobadoMax
      },
      {
        id: this.rangosConId[1].id,
        puntaje_minimo: this.aplazadoMin,
        puntaje_maximo: this.aplazadoMax
      },
      {
        id: this.rangosConId[2].id,
        puntaje_minimo: this.rechazadoMin,
        puntaje_maximo: this.rechazadoMax
      }
    ];
    this.rangoService.actualizarRango(rangos).subscribe(
      response => {
        this.alerta = { tipo: 'success', mensaje: 'Rangos actualizados con éxito.' };
        this.isEditable = false;
        this.showEditButtons = false;
        setTimeout(() => {
          this.alerta = null;
        }, 5000);
      },
      error => {
        this.alerta = { tipo: 'error', mensaje: 'Error al actualizar los rangos.' };
        setTimeout(() => {
          this.alerta = null;
        }, 5000);
      }
    );
  }
  cerrarAlerta() {
    this.alerta = null;
  }
  editarParametrizacion() {
    this.isEditable = true;
    this.showEditButtons = true;
  }
  cancelarEdicion() {
    this.isEditable = false;
    this.showEditButtons = false;
  }
}
