import { Component, Input, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { Subscription } from 'rxjs';
import { EvaluacionCacheService } from 'src/app/service/EvaluacionCache.service';
import { ProgresoEvaluacionService, EstadoEvaluacion } from 'src/app/service/progreso-evaluacion.service';
import { ItemsEvaluacion } from 'src/app/model/ItemsEvaluacion.model';
import { RegistrarCalificacionPayload } from 'src/app/model/RegistrarCalificacion.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-resumen-evaluacion',
  templateUrl: './resumen-evaluacion.component.html',
  styleUrls: ['./resumen-evaluacion.component.css']
})
export class ResumenEvaluacionComponent implements OnInit, OnDestroy {
  @Input() idProyecto!: number;

  mostrarConfirmacion = false;
  puedeEditar = false;
  yaEvaluo = false;
  guardando = false;

  estado: EstadoEvaluacion = {
    puntajeTotal: 0,
    puntajeMaximo: 0,
    porcentaje: 0,
    completados: 0,
    totalItems: 0
  };
  items: ItemsEvaluacion[] = [];
  puntajes: number[] = [];
  observaciones: string[] = [];
  barras: Array<{ titulo: string; valor: number; max: number; pct: number }> = [];

  observacionGeneral = '';
  maxObs = 500;

  idJurado?: number;
  cargandoJurado = false;
  evaluacionCargada = false;

  alertaVisible = false;
  alertaTexto = '';
  alertaClase = '';
  alertaIcono = '';

  private sub?: Subscription;

  constructor(
    private cache: EvaluacionCacheService,
    private progreso: ProgresoEvaluacionService,
    private EvaluadoresService: EvaluadoresService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.sub = this.progreso.estado$.subscribe(e => {
      if (e) this.estado = e;
    });

    this.items = this.cache.items || [];
    this.puntajes = this.cache.puntajes || [];
    this.observaciones = this.cache.observaciones || [];
    this.reconstruirBarras();

    if (this.idProyecto && !this.evaluacionCargada) {
      this.resolverIdJurado();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['idProyecto'] && this.idProyecto) {
      this.resolverIdJurado();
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
    this.barras = this.items.map((it, i) => {
      const max = (it.puntajeMax ?? 0) || 0;
      const valor = Number(this.puntajes[i] ?? 0);
      const pct = max > 0 ? Math.min(100, Math.max(0, (valor / max) * 100)) : 0;
      return { titulo: it.titulo, valor, max, pct };
    });
  }

  private buildPayload(): RegistrarCalificacionPayload {
    const items = this.cache.items;
    const puntajes = this.cache.puntajes;
    const observaciones = this.cache.observaciones;

    return {
      idProyecto: this.idProyecto,
      idJurado: this.idJurado!,
      observacionGeneral: (this.observacionGeneral || '').trim() || null,
      items: items.map((it, i) => ({
        fk_IdItem: it.idItem,
        valorItem: Number(puntajes[i] ?? 0),
        observacion: (observaciones[i] || '').trim()
      }))
    };
  }

  private resolverIdJurado(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.warn('No hay documento en localStorage.');
      return;
    }

    this.cargandoJurado = true;
    this.EvaluadoresService.obtenerEvaluadoresPorProyecto(this.idProyecto).subscribe({
      next: (evaluadores) => {
        const yo = (evaluadores || []).find((e: any) => (e.documento ?? e.documentoIdentidad) === documento);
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
        const jurados = Array.isArray(data?.resumenPorJurado)
          ? data.resumenPorJurado
          : (data?.resumenPorJurado && typeof data.resumenPorJurado === 'object'
            ? Object.values(data.resumenPorJurado)
            : []);

        const miResumen: any = jurados.find((j: any) =>
          (j.documentoIdentidad ?? j.documento) === documento
        );
        this.puedeEditar = miResumen?.puedeEditar ?? false;
        this.yaEvaluo = !!miResumen?.ponderado
          || !!miResumen?.observacionGeneral
          || !!miResumen?.fechacalificacion;

        if (this.yaEvaluo) {
          this.observacionGeneral = String(miResumen?.observacionGeneral ?? '').trim();
          if (this.puedeEditar) {
            this.mostrarAlerta('✏️ Estás en modo edición. Puedes modificar tu evaluación.', 'alert-warning', 'edit');
          } else {
            this.mostrarAlerta('Ya registraste esta evaluación. Vista de solo lectura.', 'alert-info', 'info');
          }
        } else {
          if (this.puedeEditar) {
            this.mostrarAlerta('✏️ Estás en modo edición. Completa tu evaluación.', 'alert-warning', 'edit');
          }
        }

        this.evaluacionCargada = true;
      },
      error: (e) => console.error('Error cargando evaluación existente:', e)
    });
  }

  abrirConfirmar(): void {
    this.mostrarConfirmacion = true;
    setTimeout(() => {
      const modal = document.querySelector('.modal') as HTMLElement | null;
      modal?.focus();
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
    this.guardando = true;

    const req$ = this.yaEvaluo
      ? this.EvaluadoresService.actualizarCalificacion(payload)
      : this.EvaluadoresService.registrarCalificacion(payload);

    req$.subscribe({
      next: () => {
        this.mostrarAlerta(
          this.yaEvaluo ? '✅ Modificación guardada.' : '✅ Calificación registrada.',
          'alert-success',
          'success'
        );
        if (!this.yaEvaluo) this.yaEvaluo = true;
        this.guardando = false;
        this.router.navigate(
          ['/calificacion', this.idProyecto],
          { queryParams: { tab: 'info' } }
        );
      },
      error: (e) => {
        this.mostrarAlerta(
          e?.error?.message ?? (this.yaEvaluo ? 'No se pudo actualizar la calificación.' : 'No se pudo registrar la calificación.'),
          'alert-danger',
          'alert'
        );
        this.guardando = false;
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
