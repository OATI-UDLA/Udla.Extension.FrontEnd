import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ItemsEvaluacion } from 'src/app/model/ItemsEvaluacion.model';
import { EvaluacionSesionService } from 'src/app/service/EstadoSesionEvaluacion.service';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { ProgresoEvaluacionService } from 'src/app/service/progreso-evaluacion.service';
import { RangoService } from 'src/app/service/RangoCalificacion.service';

@Component({
  selector: 'app-formulario-evaluacion',
  templateUrl: './formulario-evaluacion.component.html',
  styleUrls: ['./formulario-evaluacion.component.css']
})
export class FormularioEvaluacionComponent implements OnInit {
  @Input() puedeEditar: boolean = false;
  @Input() primeraVez: boolean = false;
  @Input() idProyecto!: number;
  @Input() idJurado!: number | null;
  @Output() sesionTemporalChange = new EventEmitter<any>();
  @Input() fechaFin!: string | Date;
  @Input() sesionTemporal!: {
    puntajes: number[],
    observaciones: string[],
    observacionGeneral: string
  } | null;
  @Output() progresoActualizado = new EventEmitter<{ completados: number, total: number, puntajeTotal: number }>();
  @Input() formBloqueado: boolean = false;

  items: ItemsEvaluacion[] = [];
  puntajes: number[] = [];
  observaciones: string[] = [];
  evaluacionCompleta = false;
  itemsCargados = false;
  @Output() continuar = new EventEmitter<void>();
  observacionGeneral: string = '';
  evaluacionCargada = false;
  loadingPermisos = true;
  rangos: any = {};
  constructor(
    private evaluadorService: EvaluadoresService,
    private rangoCalificacionService: RangoService,
    private progresoService: ProgresoEvaluacionService
  ) { }
  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['idProyecto'] || changes['idJurado']) && this.idProyecto && this.idJurado != null) {
      this.obtenerItemsEvaluacion();
    }
  }
  ngOnInit() {
    if (!this.idProyecto || this.idJurado == null) {
      console.warn('Faltan datos para cargar formulario.');
      return;
    }
    if (this.fueraDeFecha) {
      this.puntajes = [];
      this.observaciones = [];
    }
    this.obtenerRangos();

    if (this.sesionTemporal) {
      this.puntajes = [...this.sesionTemporal.puntajes];
      this.observaciones = [...this.sesionTemporal.observaciones];
      this.observacionGeneral = this.sesionTemporal.observacionGeneral;
    }
    if (this.puedeEditar) {
      this.obtenerCalificacionesPrevias();
    }
  }
  private dateOnly(v: any): Date | null {
    if (!v) return null;
    const d = new Date(v);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  private get today(): Date {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  get fueraDeFecha(): boolean {
    const fin = this.dateOnly(this.fechaFin);
    if (!fin) return false;
    return this.today > fin;
  }
  get bloqueado(): boolean {
    return !this.puedeEditar || this.loadingPermisos || this.formBloqueado || this.fueraDeFecha;
  }
  obtenerRangos(): void {
    this.rangoCalificacionService.obtenerRangos().subscribe(
      (rangos) => {
        this.rangos = rangos;
        this.actualizarProgreso();
      },
      (error) => {
        console.error('Error al obtener los rangos', error);
      }
    );
  }
  obtenerItemsEvaluacion(): void {
    this.evaluadorService.ObtenerItemsEvaluacion(this.idProyecto).subscribe({
      next: (data) => {
        this.items = data;
        this.itemsCargados = true;

        if (this.sesionTemporal && this.sesionTemporal.puntajes.length === data.length) {
          this.puntajes = [...this.sesionTemporal.puntajes];
          this.observaciones = [...this.sesionTemporal.observaciones];
          this.observacionGeneral = this.sesionTemporal.observacionGeneral;
        } else {
          this.puntajes = new Array(data.length).fill(0);
          this.observaciones = new Array(data.length).fill('');
          this.observacionGeneral = '';
        }
        this.actualizarProgreso();
        if (!this.puedeEditar && !this.primeraVez) {
          this.obtenerCalificacionesPrevias();
        }

        this.loadingPermisos = false;
      },
      error: (err) => console.error(err)
    });
  }

  emitirProgreso() {
    const completados = this.calcularItemsCompletos();
    const puntajeTotal = this.calcularPuntajeTotal();
    this.evaluacionCompleta = completados === this.items.length;

    this.progresoActualizado.emit({
      completados,
      total: this.items.length,
      puntajeTotal
    });
  }
  calcularItemsCompletos(): number {
    let completados = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const puntaje = this.puntajes[i];
      const observacion = (this.observaciones[i] || '').trim();
      const min = item.puntajeMin ?? 0;
      const max = item.puntajeMax ?? 10;
      if (puntaje >= min && puntaje <= max && observacion.length > 0) {
        completados++;
      }
    }
    return completados;
  }
  calcularPuntajeTotal(): number {
    return this.puntajes.reduce((acc, val) => acc + val, 0);
  }

  obtenerCalificacionesPrevias(): void {
    this.evaluadorService.obtenerCalificacionProyecto(this.idProyecto).subscribe({
      next: (data) => {
        const detalle = data.detalleItems ?? [];
        const misItems = detalle.filter((item: any) => item.idJurado === this.idJurado);
        this.puntajes = this.items.map((original) => {
          const evaluado = misItems.find((e: any) => e.idItem === original.idItem);
          return evaluado ? Number(evaluado.valorItem ?? 0) : 0;
        });

        this.observaciones = this.items.map((original) => {
          const evaluado = misItems.find((e: any) => e.idItem === original.idItem);
          return evaluado?.observacion ?? '';
        });

        this.itemsCargados = true;
        this.actualizarProgreso();
      },
      error: (err) => {
        console.error('❌ Error al obtener la calificación previa:', err);
      }
    });
  }

  actualizarProgreso(): void {
    if (!this.itemsCargados || this.items.length === 0) {
      this.evaluacionCompleta = false;
      this.progresoService.actualizarEstado({
        puntajeTotal: 0,
        puntajeMaximo: 0,
        porcentaje: 0,
        completados: 0,
        totalItems: this.items.length
      });
      return;
    }

    let completosValidos = 0;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const p = this.puntajes[i];
      const o = (this.observaciones[i] || '').trim();
      const min = item.puntajeMin ?? 0;
      const max = item.puntajeMax ?? 10;
      if (p >= min && p <= max && o.length > 0) completosValidos++;
    }
    this.evaluacionCompleta = (completosValidos === this.items.length);
    this.progresoService.actualizarEstado({
      puntajeTotal: this.puntajeTotal,
      puntajeMaximo: this.puntajeMaximoTotal,
      porcentaje: this.puntajeMaximoTotal
        ? Math.round((this.puntajeTotal / this.puntajeMaximoTotal) * 100)
        : 0,
      completados: completosValidos,
      totalItems: this.items.length
    });

  }
  get puntajeTotal(): number {
    return this.puntajes.reduce((acc, val) => acc + val, 0);
  }

  get porcentaje(): number {
    const maxTotal = this.items.reduce((acc, item) => acc + (item.puntajeMax || 0), 0);
    return maxTotal ? Math.round((this.puntajeTotal / maxTotal) * 100) : 0;
  }

  get puntajeMaximoTotal(): number {
    return this.items.reduce((acc, item) => acc + (item.puntajeMax || 0), 0);
  }
  get estadoEvaluacion(): string {
    if (this.rangos.length === 0) return 'En Progreso';

    const rangoAprobado = this.rangos.find((r: any) => r.estado === 'Aprobado');
    const rangoAplazado = this.rangos.find((r: any) => r.estado === 'Aplazado');
    const rangoRechazado = this.rangos.find((r: any) => r.estado === 'Rechazado');

    if (this.puntajeTotal >= rangoAprobado.puntajeMinimo && this.puntajeTotal <= rangoAprobado.puntajeMaximo) {
      return 'Aprobado';
    } else if (this.puntajeTotal >= rangoAplazado.puntajeMinimo && this.puntajeTotal <= rangoAplazado.puntajeMaximo) {
      return 'Aplazado';
    } else if (this.puntajeTotal >= rangoRechazado.puntajeMinimo && this.puntajeTotal <= rangoRechazado.puntajeMaximo) {
      return 'Rechazado';
    } else {
      return 'En Progreso';
    }
  }
  onPuntajeChange(i: number, value: number) {
    if (this.bloqueado) return;  
    this.puntajes[i] = value;
    this.emitirSesionTemporal();
  }

  onObservacionChange(i: number, value: string) {
    if (this.bloqueado) return; 
    this.observaciones[i] = value;
    this.emitirSesionTemporal();
  }
  get completados(): number {
    return this.puntajes.filter(p => p > 0).length;
  }
  emitirSesionTemporal() {
    this.sesionTemporalChange.emit({
      puntajes: this.puntajes,
      observaciones: this.observaciones,
      observacionGeneral: this.observacionGeneral
    });
  }
  continuarResumen(): void {
    if (this.fueraDeFecha) {
    alert('⛔ El período de evaluación finalizó. No es posible continuar.');
    return;
  }
    if (this.evaluacionCompleta) {
      this.continuar.emit();
    } else {
      alert('⚠️ Debes completar todos los ítems con puntaje y observación antes de continuar.');
    }
  }
}
