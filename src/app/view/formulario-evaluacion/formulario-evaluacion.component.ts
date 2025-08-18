import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ItemsEvaluacion } from 'src/app/model/ItemsEvaluacion.model';
import { EvaluacionCacheService } from 'src/app/service/EvaluacionCache.service';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { ProgresoEvaluacionService } from 'src/app/service/progreso-evaluacion.service';

@Component({
  selector: 'app-formulario-evaluacion',
  templateUrl: './formulario-evaluacion.component.html',
  styleUrls: ['./formulario-evaluacion.component.css']
})
export class FormularioEvaluacionComponent implements OnInit {
  idProyecto!: number;
  items: ItemsEvaluacion[] = [];
  puntajes: number[] = [];
  observaciones: string[] = [];
  evaluacionCompleta = false;
  itemsCargados = false;
  idJurado?: number;
  @Output() continuar = new EventEmitter<void>();
  observacionGeneral: string = '';
  puedeEditar: boolean = false;
  evaluacionCargada = false

  constructor(
    private route: ActivatedRoute,
    private evaluadorService: EvaluadoresService,
    private progresoService: ProgresoEvaluacionService,
    private cache: EvaluacionCacheService
  ) { }
  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (!id) return;
      this.idProyecto = +id;

      const storedPuedeEditar = localStorage.getItem('puedeEditar');
      if (storedPuedeEditar) {
        this.puedeEditar = JSON.parse(storedPuedeEditar);
      }

      this.resolverIdJurado();
    });
  }
  obtenerItemsEvaluacion(): void {
    this.evaluadorService.ObtenerItemsEvaluacion(this.idProyecto).subscribe({
      next: (data) => {
        this.items = data;
        this.puntajes = new Array(data.length).fill(0);
        this.observaciones = new Array(data.length).fill('');
        this.itemsCargados = true;
        this.actualizarProgreso();
        this.cargarEvaluacionExistente(true);
      },
      error: (err) => console.error(err)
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

    this.cache.guardar(this.puntajes, this.observaciones, this.items);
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
  onPuntajeChange(i: number, value: any) {
    this.puntajes[i] = Number(value) || 0;
    this.cache.guardar(this.puntajes, this.observaciones, this.items);
    this.actualizarProgreso();
  }

  onObservacionChange(i: number, value: string) {
    this.observaciones[i] = value;
    this.cache.guardar(this.puntajes, this.observaciones, this.items);
    this.actualizarProgreso();
  }
  get completados(): number {
    return this.puntajes.filter(p => p > 0).length;
  }

  continuarResumen(): void {
    if (this.evaluacionCompleta) {
      this.continuar.emit();
    } else {
      alert('⚠️ Debes completar todos los ítems con puntaje y observación antes de continuar.');
    }
  }
  private resolverIdJurado(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      this.cache.setContext(this.idProyecto, undefined);
      this.cargarDesdeCacheOServicio();
      return;
    }

    this.evaluadorService.obtenerEvaluadoresPorProyecto(this.idProyecto).subscribe({
      next: (evaluadores) => {
        const yo = (evaluadores || []).find((e: any) =>
          (e.documento ?? e.documentoIdentidad) === documento
        );
        this.idJurado = yo?.idJurado;
        this.cache.setContext(this.idProyecto, this.idJurado);
        this.cargarDesdeCacheOServicio();
      },
      error: (_) => {
        this.cache.setContext(this.idProyecto, undefined);
        this.cargarDesdeCacheOServicio();
      }
    });
  }
  private cargarDesdeCacheOServicio() {
    if (this.cache.items.length > 0) {
      this.items = [...this.cache.items];
      this.puntajes = [...this.cache.puntajes];
      this.observaciones = [...this.cache.observaciones];
      this.itemsCargados = true;
      this.actualizarProgreso();
      this.cargarEvaluacionExistente(false);
    } else {
      this.obtenerItemsEvaluacion();
    }
  }
  private cargarEvaluacionExistente(pisarConDetalle: boolean = true): void {
    const documento = localStorage.getItem('documento');
    if (!documento || !this.idProyecto) return;
    if (this.evaluacionCargada && pisarConDetalle) return;

    this.evaluadorService.obtenerCalificacionProyecto(this.idProyecto).subscribe({
      next: (data) => {
        const jurados = Array.isArray(data?.resumenPorJurado)
          ? data.resumenPorJurado
          : (data?.resumenPorJurado && typeof data?.resumenPorJurado === 'object'
            ? Object.values(data?.resumenPorJurado)
            : []);

        const miResumen = jurados.find((j: any) =>
          this.idJurado != null
            ? (j.idJurado ? Number(j.idJurado) === Number(this.idJurado) : (j.documentoIdentidad ?? j.documento) === documento)
            : (j.documentoIdentidad ?? j.documento) === documento
        );

        this.puedeEditar = !!miResumen?.puedeEditar;
        localStorage.setItem('puedeEditar', JSON.stringify(this.puedeEditar));
        if (miResumen?.observacionGeneral) {
          this.observacionGeneral = String(miResumen.observacionGeneral);
        }

        if (pisarConDetalle) {
          const detalleAll = Array.isArray(data?.detalleItems)
            ? data.detalleItems
            : (data?.detalleItems && typeof data?.detalleItems === 'object'
              ? Object.values(data?.detalleItems)
              : []);

          const detalle = detalleAll.filter((d: any) => {
            if (this.idJurado != null && (d.idJurado ?? d.fk_IdJurado) != null) {
              return Number(d.idJurado ?? d.fk_IdJurado) === Number(this.idJurado);
            }
            return (d.documentoIdentidad ?? d.documento) === documento;
          });

          const idxPorTitulo = new Map<string, number>();
          this.items.forEach((it, i) =>
            idxPorTitulo.set((it.titulo || '').toLowerCase().replace(/\s+/g, ' ').trim(), i)
          );

          // inicializa si vinieron vacíos
          if (!this.puntajes?.length) this.puntajes = new Array(this.items.length).fill(0);
          if (!this.observaciones?.length) this.observaciones = new Array(this.items.length).fill('');

          detalle.forEach((d: any) => {
            const key = (d.titulo || '').toLowerCase().replace(/\s+/g, ' ').trim();
            const idx = idxPorTitulo.get(key);
            if (idx !== undefined) {
              this.puntajes[idx] = Number(d.valorItem ?? 0);
              this.observaciones[idx] = (d.observacion ?? '').toString();
            }
          });
        }

        this.actualizarProgreso();
        this.cache.guardar(this.puntajes, this.observaciones, this.items);

        // marca que ya cargaste
        this.evaluacionCargada = true;
      },
      error: (e) => console.error('Error cargando evaluación existente:', e)
    });
  }
}
