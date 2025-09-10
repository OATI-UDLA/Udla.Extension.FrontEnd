import { Component, EventEmitter, Input, OnInit, OnChanges, SimpleChanges, Output } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Permisos } from 'src/app/model/Permisos.model';
import { cargarRango } from 'src/app/model/RangoCalificacion.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { PermisosService } from 'src/app/service/Permisos.service';
import { RangoService } from 'src/app/service/RangoCalificacion.service';
import { ProyectoService } from 'src/app/service/Proyecto.service'; 

@Component({
  selector: 'app-resultado-calificacion',
  templateUrl: './resultado-calificacion.component.html',
  styleUrls: ['./resultado-calificacion.component.css']
})
export class ResultadoCalificacionComponent implements OnInit, OnChanges {
  @Input() idProyecto?: number;
  @Output() conceptoEvaluacion = new EventEmitter<string>();

  permisosUsuario: Permisos[] = [];

  jurados: any[] = [];
  detalleItems: any[] = [];
  seguimiento: any[] = [];
  selectedJurado: any = null;

  rangos: cargarRango[] = [];
  rangosCargados = false;
  permisosCargados = false;

  currentPage = 1;
  pageSize = 6;
  private currentProyectoId = 0;

  /** Solo si el usuario logueado es líder de ESTE proyecto */
  isLiderActual = false; // <-- NUEVO

  constructor(
    private evaluadoresService: EvaluadoresService,
    private router: Router,
    private route: ActivatedRoute,
    private rangoService: RangoService,
    private permisosService: PermisosService,
    private proyectoService: ProyectoService
  ) { }

  ngOnInit(): void {
    let id = Number(this.idProyecto || 0);
    if (!id) {
      id = Number(this.route.snapshot.queryParamMap.get('idProyecto') || this.route.snapshot.paramMap.get('id') || 0);
    }
    if (!id) {
      console.warn('⚠️ No vino idProyecto; usando fallback 1 solo para DEV');
      id = 1;
    }

    this.currentProyectoId = id;

    this.permisosService.permisos$.subscribe((permisos) => {
      this.permisosUsuario = permisos;
      this.permisosCargados = true;
    });

    this.cargarRangos(() => this.loadCalificaciones(id));

    const documento = localStorage.getItem('documento');
    if (documento) {
      this.verificarSiEsLider(documento, id);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['idProyecto'] && Number(this.idProyecto) > 0) {
      this.currentProyectoId = Number(this.idProyecto);
      this.loadCalificaciones(this.currentProyectoId);

      const documento = localStorage.getItem('documento');
      if (documento) this.verificarSiEsLider(documento, this.currentProyectoId);
    }
  }

  private verificarSiEsLider(documento: string, idProyecto: number) {
    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: (detalle: any) => {
        const internos = detalle?.participantesInternos || [];
        this.isLiderActual = internos.some(
          (p: any) => Number(p.idProyecto) === Number(idProyecto) && !!p.esLider && String(p.documentoIdentidad) === String(documento)
        );
      },
      error: () => { this.isLiderActual = false; }
    });
  }

  private cargarRangos(onDone?: () => void) {
    this.rangoService.obtenerRangos().subscribe({
      next: (rs) => {
        this.rangos = (rs || []).sort((a, b) => a.puntajeMinimo - b.puntajeMinimo);
        this.rangosCargados = true;
        if (onDone) onDone();
      },
      error: () => {
        this.rangos = [];
        this.rangosCargados = true;
        if (onDone) onDone();
      }
    });
  }

  private emitirConcepto() {
    const concepto = this.conceptoFinal;
    if (concepto && concepto !== 'No disponible' && concepto !== 'Calculando…') {
      this.conceptoEvaluacion.emit(concepto);
    }
  }

  get rangoAplicado(): string {
    const p = this.selectedJurado?.ponderado;
    if (p == null || !this.rangos.length) return '';
    const r = this.rangos.find(x => p >= x.puntajeMinimo && p <= x.puntajeMaximo);
    return r ? `[${r.puntajeMinimo} – ${r.puntajeMaximo}]` : '';
  }

  get totalItems(): number { return this.seguimiento?.length ?? 0; }
  get totalPages(): number { return Math.max(1, Math.ceil(this.totalItems / this.pageSize)); }
  get pagedSeguimiento() {
    const start = (this.currentPage - 1) * this.pageSize;
    return (this.seguimiento || []).slice(start, start + this.pageSize);
  }
  refreshPage() {
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
  }
  goToPage(n: number) { this.currentPage = Math.min(Math.max(1, n), this.totalPages); }
  nextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
  prevPage() { if (this.currentPage > 1) this.currentPage--; }

  loadCalificaciones(idProyecto: number) {
    this.currentProyectoId = idProyecto;
    this.evaluadoresService.obtenerCalificacionProyecto(idProyecto).subscribe(data => {
      if (!data) return;

      this.jurados = Array.isArray(data.resumenPorJurado) ? data.resumenPorJurado : Object.values(data.resumenPorJurado || {});
      this.detalleItems = Array.isArray(data.detalleItems) ? data.detalleItems : Object.values(data.detalleItems || {});
      this.seguimiento = data.seguimiento || [];

      const doc = localStorage.getItem('documento');
      if (doc) {
        const yo = this.jurados.find((j: any) => (j.documentoIdentidad ?? j.documento) === doc);
        if (yo) {
          this.selectedJurado = yo;
          this.selectedJurado.detalleItems = this.detalleItems.filter(
            (it: any) => (it.documentoIdentidad ?? it.documento) === (yo.documentoIdentidad ?? yo.documento)
          );
          this.emitirConcepto();
          this.refreshPage();
        }
      }
    });
  }

  onJuradoSelect(event: Event) {
    const selectedValue = String((event.target as HTMLSelectElement).value);
    this.selectedJurado = this.jurados.find((j: any) => String(j.documentoIdentidad) === selectedValue);
    if (this.selectedJurado) {
      this.selectedJurado.detalleItems = this.detalleItems.filter(
        (it: any) => String(it.documentoIdentidad) === String(this.selectedJurado.documentoIdentidad)
      );
      this.emitirConcepto();
    }
  }

  private conceptoPorPuntaje(ponderado: number | null | undefined): string {
    if (ponderado == null) return 'No disponible';
    if (!this.rangosCargados) return 'Calculando…';
    if (!this.rangos.length) return 'Sin rangos configurados';

    const r = this.rangos.find(x => ponderado >= x.puntajeMinimo && ponderado <= x.puntajeMaximo);
    return r ? (r.estado || '—') : `Fuera de rango (${ponderado})`;
  }
  get conceptoFinal(): string {
    return this.conceptoPorPuntaje(this.selectedJurado?.ponderado);
  }
  get conceptoFinalClass(): string {
    const c = this.conceptoFinal
      .normalize('NFD').replace(/\p{Diacritic}/gu, '')
      .toUpperCase();

    if (c.includes('APROB')) return 'badge aprobado';
    if (c.includes('APLAZ')) return 'badge aplazado';
    if (c.includes('RECHAZ')) return 'badge rechazado';
    return 'badge';
  }

  editarProyecto() {
    const id = Number(this.currentProyectoId || 0);
    if (!id) {
      console.error('❌ No se pudo determinar idProyecto para navegar');
      return;
    }
    this.router.navigate(
      ['/gestionar-proyecto'],
      {
        queryParams: {
          tab: 'content1',
          aplazado: '1',
          idProyecto: id
        }
      }
    );
  }
  private norm(s: any): string {
    return (s ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .trim();
  }
  get mostrarBtnEditarProyecto(): boolean {
    const ultimo = this.norm(this.ultimoEstado);
    const conceptoSel = this.norm(this.selectedJurado?.conceptoFinal || this.conceptoFinal);
    return this.tienePermiso(28)
      && this.isLiderActual
      && conceptoSel.includes('APLAZ')
      && ultimo !== 'PROYECTO MODIFICADO';
  }
  get ultimoEstado(): string {
    if (!Array.isArray(this.seguimiento) || !this.seguimiento.length) return '';
    const ordenado = [...this.seguimiento].sort((a, b) => {
      const fa = new Date(a.fecha).getTime() || 0;
      const fb = new Date(b.fecha).getTime() || 0;
      return fa - fb;
    });
    return (ordenado[ordenado.length - 1]?.estado || '').toUpperCase();
  }
  get puedeEditarEvaluacion(): boolean {
    const c = this.norm(this.selectedJurado?.conceptoFinal || this.conceptoFinal);
    return c.includes('APLAZ') && !c.includes('APROB');
  }
  get totalJurados(): number { return this.jurados?.length || 0; }

  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }
}
