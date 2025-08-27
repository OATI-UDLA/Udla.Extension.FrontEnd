import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { Subscription } from 'rxjs';
import { ProgresoEvaluacionService, EstadoEvaluacion } from 'src/app/service/progreso-evaluacion.service';
import { ItemsEvaluacion } from 'src/app/model/ItemsEvaluacion.model';
import { RegistrarCalificacionPayload } from 'src/app/model/RegistrarCalificacion.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { Router } from '@angular/router';
import { RangoService } from 'src/app/service/RangoCalificacion.service';
import { cargarRango } from 'src/app/model/RangoCalificacion.model';

@Component({
  selector: 'app-resumen-evaluacion',
  templateUrl: './resumen-evaluacion.component.html',
  styleUrls: ['./resumen-evaluacion.component.css']
})
export class ResumenEvaluacionComponent implements OnInit, OnDestroy {
  @Input() idProyecto!: number;
  @Input() puedeEditar: boolean = false;
  @Input() primeraVez: boolean = false;
  @Input() idJurado!: number | null;
  @Input() formBloqueado: boolean = false;
  @Output() progresoActualizado = new EventEmitter<{ completados: number, total: number, puntajeTotal: number }>();
  @Input() sesionTemporal!: {
    puntajes: number[];
    observaciones: string[];
    observacionGeneral: string;
  } | null;
  mostrarConfirmacion = false;
  yaEvaluo = false;
  guardando = false;
  estado: EstadoEvaluacion = {
    puntajeTotal: 0,
    puntajeMaximo: 0,
    porcentaje: 0,
    completados: 0,
    totalItems: 0
  };
  itemsCargados = false;

  items: ItemsEvaluacion[] = [];
  puntajes: number[] = [];
  observaciones: string[] = [];
  barras: Array<{ titulo: string; valor: number; max: number; pct: number }> = [];

  observacionGeneral = '';
  maxObs = 500;

  cargandoJurado = false;
  evaluacionCargada = false;

  alertaVisible = false;
  alertaTexto = '';
  alertaClase = '';
  alertaIcono = '';

  private sub?: Subscription;
  loadingPermisos = true;
  estadoDescripcion: string = '';

  constructor(
    private progreso: ProgresoEvaluacionService,
    private EvaluadoresService: EvaluadoresService,
    private router: Router,
    private rangoService: RangoService

  ) { }

  ngOnInit(): void {
    if (this.idProyecto) {
      this.obtenerItemsEvaluacion();
    }
    if (this.idJurado == null || this.idProyecto == null) {
      this.mostrarAlerta('Falta idProyecto o idJurado', 'alert-danger', 'alert');
      return;
    }

    this.sub = this.progreso.estado$.subscribe(e => {
      if (e) this.estado = e;
    });

    if (this.sesionTemporal) {
      this.puntajes = [...this.sesionTemporal.puntajes];
      this.observaciones = [...this.sesionTemporal.observaciones];
      this.observacionGeneral = this.sesionTemporal.observacionGeneral;
      this.reconstruirBarras();
      this.puedeEditar = true;
      this.yaEvaluo = false;
      this.evaluacionCargada = true;
    } else {
      this.puntajes = new Array(this.items.length).fill(0);
      this.observaciones = new Array(this.items.length).fill('');
      this.observacionGeneral = '';
      this.reconstruirBarras();
      this.resolverIdJurado();
    }

  }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['sesionTemporal'] && this.sesionTemporal) {
      this.puntajes = [...this.sesionTemporal.puntajes];
      this.observaciones = [...this.sesionTemporal.observaciones];
      this.observacionGeneral = this.sesionTemporal.observacionGeneral;
      this.reconstruirBarras();
    }
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }
  get badgeClase(): 'critico' | 'medio' | 'ok' {
    if (this.estado.porcentaje >= 80) return 'ok';
    if (this.estado.porcentaje >= 50) return 'medio';
    return 'critico';
  }
  get badgeTexto(): string {
    if (this.estado.porcentaje >= 80) return 'Excelente';
    if (this.estado.porcentaje >= 50) return 'Aceptable';
    return 'Necesita Mejoras';
  }
  private reconstruirBarras(): void {
    if (!this.items || this.items.length === 0) {
      return;
    }
    if (!this.puntajes || this.puntajes.length === 0) {
      return;
    }
    this.barras = this.items.map((it, i) => {
      const max = it.puntajeMax || 0;
      const valor = this.puntajes[i] || 0;
      const pct = max > 0 ? Math.min(100, Math.max(0, (valor / max) * 100)) : 0;
      return {
        titulo: it.titulo,
        valor,
        max,
        pct
      };
    });
    this.obtenerDescripcionPorPuntaje(this.estado.puntajeTotal);

  }

  obtenerItemsEvaluacion(): void {
    this.EvaluadoresService.ObtenerItemsEvaluacion(this.idProyecto).subscribe({
      next: (data) => {
        this.items = data;
        this.itemsCargados = true;
        this.reconstruirBarras();
        this.loadingPermisos = false;
      },
      error: (err) => console.error('Error al obtener los items:', err)
    });
  }
  private buildPayload(): RegistrarCalificacionPayload {
    const items = this.items ?? [];
    const puntajes = this.puntajes ?? [];
    const observaciones = this.observaciones ?? [];
    const len = items.length;
    const safeP = Array.from({ length: len }, (_, i) => Number(puntajes[i] ?? 0));
    const safeO = Array.from({ length: len }, (_, i) => (observaciones[i] || '').trim());
    return {
      idProyecto: this.idProyecto,
      idJurado: this.idJurado!,
      observacionGeneral: (this.observacionGeneral || '').trim() || null,
      items: items.map((it, i) => ({
        fk_IdItem: it.idItem,
        valorItem: safeP[i],
        observacion: safeO[i]
      }))
    };
  }
  private resolverIdJurado(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.warn('No hay documento');
      return;
    }
    this.cargandoJurado = true;
    this.EvaluadoresService.obtenerEvaluadoresPorProyecto(this.idProyecto).subscribe({
      next: (evaluadores) => {
        const yo = (evaluadores || []).find((e: any) =>
          (e.documento ?? e.documentoIdentidad) === documento
        );
        this.idJurado = yo?.idJurado;

        this.cargandoJurado = false;
        this.cargarEvaluacionExistente(documento);
      },
      error: (err) => {
        console.error('Error resolviendo idJurado:', err);
        this.cargandoJurado = false;
      }
    });
  }

  private cargarEvaluacionExistente(documento: string): void {
    this.EvaluadoresService.obtenerCalificacionProyecto(this.idProyecto).subscribe({
      next: (data) => {
        const toArray = (x: any) =>
          Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []);

        const jurados = toArray(data?.resumenPorJurado);
        const detalleAll = toArray(data?.detalleItems);

        const miResumen: any = jurados.find((j: any) =>
          (j.documentoIdentidad ?? j.documento) === documento
        );

        const detalleMio = detalleAll.filter((d: any) => {
          if (this.idJurado != null && (d.idJurado ?? d.fk_IdJurado) != null) {
            return Number(d.idJurado ?? d.fk_IdJurado) === Number(this.idJurado);
          }
          return (d.documentoIdentidad ?? d.documento) === documento;
        });
        this.EvaluadoresService.ObtenerItemsEvaluacion(this.idProyecto).subscribe({
          next: (itemsOriginales) => {
            this.items = itemsOriginales.map((itemOriginal: any) => {
              const detalle = detalleMio.find((d: any) => d.idItem === itemOriginal.idItem);
              return {
                ...itemOriginal,
                ...detalle
              };
            });
            this.puntajes = this.items.map((item: any) => Number(item.valorItem ?? 0));
            this.observaciones = this.items.map((item: any) => item.observacion ?? '');
            this.reconstruirBarras();

            const esPrimeraVez = (miResumen?.ponderado == null || miResumen?.ponderado === 0) && !miResumen?.puedeEditar;
            this.puedeEditar = esPrimeraVez || !!miResumen?.puedeEditar;
            this.yaEvaluo = !esPrimeraVez && !this.puedeEditar;
            if (this.yaEvaluo) {
              this.observacionGeneral = String(miResumen?.observacionGeneral ?? '').trim();
              this.mostrarAlerta('Ya registraste esta evaluación. Vista de solo lectura.', 'alert-info', 'info');
            } else if (this.puedeEditar) {
              const mensaje = esPrimeraVez
                ? '✏️ Estás en realizando la evaluación. Completala.'
                : '✏️ Estás en modo edición. Puedes modificar tu evaluación.';
              this.mostrarAlerta(mensaje, 'alert-warning', 'edit');
            }

            this.evaluacionCargada = true;
          },
          error: (e) => console.error('❌ Error cargando items de evaluación:', e)
        });
      },
      error: (e) => console.error('❌ Error cargando evaluación existente:', e)
    });
  }
  abrirConfirmar(): void {
    this.mostrarConfirmacion = true;
    setTimeout(() => {
      const modal = document.querySelector('.modal') as HTMLElement | null;
      modal?.focus();
    });
  }
  private obtenerDescripcionPorPuntaje(puntajeTotal: number): void {
    this.rangoService.obtenerRangos().subscribe({
      next: (rangos: cargarRango[]) => {
        const estado = rangos.find(r =>
          puntajeTotal >= r.puntajeMinimo && puntajeTotal <= r.puntajeMaximo
        );
        this.estadoDescripcion = estado ? estado.estado : 'Sin Clasificación';
      },
      error: (e) => {
        console.error('Error al cargar rangos de calificación:', e);
        this.estadoDescripcion = 'Sin Clasificación';
      }
    });
  }

  cancelarConfirmar(): void {
    this.mostrarConfirmacion = false;
  }
  confirmar(): void {
    this.mostrarConfirmacion = false;
    if (this.idJurado == null || this.idProyecto == null) {
      this.mostrarAlerta('Falta idProyecto o idJurado', 'alert-danger', 'alert');
      return;
    }

    if (!this.puedeEditar) {
      this.mostrarAlerta('No tienes habilitada la edición.', 'alert-warning', 'alert');
      return;
    }
    const payload = this.buildPayload();
    this.EvaluadoresService.obtenerCalificacionProyecto(this.idProyecto).subscribe({
      next: (data) => {
        const miResumen = data.resumenPorJurado?.find((j: any) => j.idJurado === this.idJurado);

        if (miResumen && miResumen.ponderado > 0) {
          this.actualizarCalificacion(payload);
        } else {
          this.registrarCalificacion(payload);
        }
      },
      error: (e) => {
        this.mostrarAlerta('Error al verificar calificación existente.', 'alert-danger', 'alert');
        console.error(e);
      }
    });
  }

  actualizarCalificacion(payload: RegistrarCalificacionPayload): void {
    this.guardando = true;
    this.EvaluadoresService.actualizarCalificacion(payload).subscribe({
      next: () => {
        this.mostrarAlerta('✅ Modificación guardada.', 'alert-success', 'success');
        this.guardando = false;
        this.formBloqueado = true;
        this.router.navigate(['/gestionar-proyecto'], { queryParams: { tab: 'content3' } });

        //this.router.navigate(['/calificacion', this.idProyecto], { queryParams: { tab: 'info' } });
      },
      error: (e) => {
        this.mostrarAlerta('❌ No se pudo actualizar la calificación.', 'alert-danger', 'alert');
        this.guardando = false;
        console.error(e);
      }
    });
  }
  registrarCalificacion(payload: RegistrarCalificacionPayload): void {
    this.guardando = true;
    this.EvaluadoresService.registrarCalificacion(payload).subscribe({
      next: () => {
        this.mostrarAlerta('✅ Calificación registrada.', 'alert-success', 'success');
        this.guardando = false;
        this.formBloqueado = true;
        this.router.navigate(['/gestionar-proyecto'], { queryParams: { tab: 'content3' } });
        //this.router.navigate(['/calificacion', this.idProyecto], { queryParams: { tab: 'info' } });
      },
      error: (e) => {
        this.mostrarAlerta('❌ No se pudo registrar la calificación.', 'alert-danger', 'alert');
        this.guardando = false;
        console.error(e);
      }
    });
  }
  mostrarAlerta(texto: string, clase: string = 'alert-info', icono: string = 'info') {
    this.alertaTexto = texto;
    this.alertaClase = clase;
    this.alertaIcono = icono;
    this.alertaVisible = true;
  }
  cerrarAlerta(): void {
    this.alertaVisible = false;
  }
}
