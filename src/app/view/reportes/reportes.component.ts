import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { forkJoin, map, of, Subject, takeUntil, tap } from 'rxjs';
import * as XLSX from 'xlsx';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';

import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';

import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { PermisosService } from 'src/app/service/Permisos.service';

import { ProyectoService } from 'src/app/service/Proyecto.service';
import { DetalleProyectosUsuario } from 'src/app/model/ProyectoUsuario.model';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { GrupoInscrito } from 'src/app/model/InscripcionGrupo.model';

Chart.register(...registerables);
type CategoriaIndicador = 'todos' | 'areas' | 'ciclos' | 'pobCond' | 'pobGrupo';

@Component({
  selector: 'app-reportes',
  templateUrl: './reportes.component.html',
  styleUrls: ['./reportes.component.css']
})

export class ReportesComponent implements OnInit, AfterViewInit, OnDestroy {

  private destroy$ = new Subject<void>();
  private schedulePie?: number;
  isSidebarReduced = false;
  convocatorias: ConvocatoriaCompleta[] = [];
  convocatoriasMostradas: ConvocatoriaCompleta[] = [];
  cantidadActivas = 0;
  cantidadInactivas = 0;
  private rolesChart!: Chart;
  rolesConUsuarios: { nombreRol: string; usuarioAsignados: number }[] = [];
  roles: { nombre: string; cantidad: number }[] = [];
  rolMasUtilizado = '';
  rolMenosUtilizado = '';
  private indicadoresPieChart?: Chart;

  items = [
    { titulo: 'Pertinencia', puntajeMax: 20, vecesUsado: 50 },
    { titulo: 'Impacto Social', puntajeMax: 25, vecesUsado: 65 },
    { titulo: 'Viabilidad Económica', puntajeMax: 15, vecesUsado: 22 },
    { titulo: 'Innovación', puntajeMax: 30, vecesUsado: 90 }
  ];
  grupoMap = new Map<number, GrupoInscrito>();

  estudiantesPorPrograma: { programa: string; cantidad: number }[] = [];
  private estudiantesChart!: Chart;

  proyectosPorArea: { area: string; ejecutados: number; enProceso: number; totalProyectos: number; grupos: number }[] = [];
  private areasStackedChart!: Chart;

  private todosProyectos: Array<{ idProyecto?: number; estado?: string; idAreaTrabajo?: number; idGrupo?: number }> = [];
  areasTrabajo: Array<{ idAreaTrabajo: number; nombre?: string; nombreArea?: string; descripcion?: string }> = [];
  ciclosVida: Array<{ idCicloVida: number; nombre?: string; descripcion?: string }> = [];
  poblacionCondicion: Array<{ idPoblacion: number; nombre?: string; descripcion?: string }> = [];
  gruposPoblacionales: { idGrupoPoblacional: number; nombre?: string; descripcion?: string }[] = [];
  filtroFechaPor: 'presentacion' | 'conv_inicio' | 'conv_rango' = 'presentacion';

  private indicadoresCache = new Map<number, {
    areas: Set<number>;
    ciclos: Set<number>;
    pobCond: Set<number>;
    pobGrupo: Set<number>;
  }>();

  private selectedProjectIndicators:
    | { areas: Set<number>; ciclos: Set<number>; pobCond: Set<number>; pobGrupo: Set<number>; }
    | null = null;

  selectedProjectId: number | null = null;
  selectedDocumento: string | null = null;

  private get proyectosAll() { return this.proyectosUsuario?.proyectos ?? []; }
  private get internosAll() { return this.internosUnicos ?? []; }
  private get externosAll() { return this.externosUnicos ?? []; }
  private get seguimientosAll() { return this.seguimientosLista ?? []; }
  selectedConvocatoriaId: number | null = null;
  ordenIdAsc: boolean = false;

  statsOpen = false;
  proyectosUsuario?: DetalleProyectosUsuario;
  areasMap = new Map<number, string>();
  ciclosMap = new Map<number, string>();
  pobCondMap = new Map<number, string>();
  pobGrupoMap = new Map<number, string>();
  fechaDesde: string | null = null;
  fechaHasta: string | null = null;

  categorias: { key: CategoriaIndicador; label: string }[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'areas', label: 'Áreas de cobertura' },
    { key: 'ciclos', label: 'Ciclo de vida' },
    { key: 'pobCond', label: 'Población (condición)' },
    { key: 'pobGrupo', label: 'Grupos poblacionales' }
  ];
  @ViewChild('indicadoresPieCanvas') indicadoresPieCanvas?: ElementRef<HTMLCanvasElement>;
  gruposInscritos: any[] = [];
  private idAreaDe(a: any) { return a.idAreaTrabajo ?? a.id ?? a.areaTrabajoId; }
  private idCicloDe(c: any) { return c.idCicloVida ?? c.id; }
  private idPobCDe(p: any) { return p.idPoblacion ?? p.id; }
  private idPobGDe(g: any) { return g.idGrupoPoblacional ?? g.idPoblacionGrupo ?? g.id; }

  categoriaActiva: CategoriaIndicador = 'todos';
  busquedaTexto = '';
  private indicadoresProyectoSel: { areas: number; ciclos: number; pobCond: number; pobGrupo: number } | null = null;
  constructor(
    private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService,
    private router: Router,
    private permisosService: PermisosService,
    private inscripcionGrupoService: InscripcionGrupoService,
    private proyectoService: ProyectoService,

    private areaTrabajoService: AreaTrabajoService,
    private cicloVidaService: CicloVidaService,
    private poblacionCondicionService: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
    private UsuarioService: UsuarioService
  ) { }

  ngOnInit(): void {
    this.menuService.isSidebarReduced$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isReduced => this.isSidebarReduced = isReduced);

    this.obtenerResumenRoles();
    this.obtenerConvocatorias();
    this.cargarIndicadoresBase();
    this.cargarReportesDesdeServicios();
    console.log(this.cargarReportesDesdeServicios())

    this.cargarProyectosUsuario();
  }

  ngAfterViewInit() {
    this.initEstudiantesChart();
    this.initAreasStackedChart();
    setTimeout(() => this.ensurePieChart(), 0);

  }
  cargarProyectosUsuario(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible.');
      return;
    }
    this.proyectoService.obtenerProyectosUsuario(documento)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          console.log(res)
          this.proyectosUsuario = res;
          const internos = res?.participantesInternos ?? [];
          const docsUnicos = Array.from(
            new Set(
              internos
                .map((i: any) => (i?.documentoIdentidad || '').toString().trim())
                .filter((d: string) => !!d)
            )
          );
          if (!docsUnicos.length) return;

          const peticiones = docsUnicos.map(doc =>
            this.UsuarioService.InformacionUsuario(doc).pipe(
              map(lista => ({ doc, info: (lista ?? [])[0] }))
            )
          );

          forkJoin(peticiones)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (resultados) => {
                const mapa = new Map<string, any>(
                  resultados
                    .filter(r => r.info && (r.info.documento || r.doc))
                    .map(r => [(r.info.documento ?? r.doc).toString().trim(), r.info])
                );
                this.proyectosUsuario!.participantesInternos = internos.map((i: any) => {
                  const doc = (i?.documentoIdentidad || '').toString().trim();
                  const info = mapa.get(doc);

                  return info
                    ? {
                      ...i,
                      ...info,
                      tipoVinculacion: info?.vinculacion ?? info?.tipoVinculacion
                    }
                    : i;
                });

                console.log('[ParticipantesInternos enriquecidos]', this.proyectosUsuario!.participantesInternos);
              },
              error: (e) => console.error('[InformacionUsuario] Error enriqueciendo internos:', e)
            });
        },
        error: (e) => console.error('Error al cargar proyectos del usuario:', e)
      });
  }
  get tieneDatosUsuario(): boolean {
    return !!this.proyectosUsuario;
  }
  seguimientosDeProyecto(idProyecto: number) {
    const lista = (this.seguimientosLista || this.seguimientosAll || [])
      .filter((s: any) => s.fK_IdProyecto === idProyecto);
    return lista.sort(
      (a: any, b: any) =>
        new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    );
  }

  private contarUnicosPorVinculacion(arr: any[], vinc: 'docente' | 'estudiante'): number {
    const target = vinc.toLowerCase();
    const set = new Set<string>();
    arr?.forEach(i => {
      const rol = (i?.tipoVinculacion || i?.rol || '').toString().trim().toLowerCase();
      const doc = (i?.documentoIdentidad || i?.pegeId || '').toString().trim();
      if (rol === target && doc) set.add(doc);
    });
    return set.size;
  }
  private get internosBaseParaStats() {
    return (this.selectedProjectId != null) ? this.internosFiltrados : this.internosUnicos;
  }

  get docentesParticipantesVista(): number {
    return this.contarUnicosPorVinculacion(this.internosBaseParaStats, 'docente');
  }
  get estudiantesParticipantesVista(): number {
    return this.contarUnicosPorVinculacion(this.internosBaseParaStats, 'estudiante');
  }
  toggleOrdenId() {
    this.ordenIdAsc = !this.ordenIdAsc;
  }
  private isWithin(date: Date | null, dFrom: Date | null, dTo: Date | null): boolean {
    if (!date) return false;
    if (dFrom && date.getTime() < dFrom.getTime()) return false;
    if (dTo && date.getTime() > dTo.getTime()) return false;
    return true;
  }

  private rangesOverlap(aStart: Date | null, aEnd: Date | null, bStart: Date | null, bEnd: Date | null): boolean {
    if (!aStart || !aEnd || !bStart || !bEnd) return false;
    return aStart <= bEnd && aEnd >= bStart;
  }

  private findConvByProject(p: any) {
    const fk = Number(p?.fK_IdConvocatoria);
    if (!Number.isFinite(fk) || fk <= 0) return null;
    return this.convocatorias.find(c => Number(c.idConvocatoria) === fk) || null;
  }
  get proyectosUsuarioLista() {
    return this.proyectosUsuario?.proyectos ?? [];
  }
  private proyectosPorGrupo(idGrupo?: number) {
    if (idGrupo == null) return this.proyectosAll;
    return this.proyectosAll;
  }
  get proyectosFiltrados() {
    let base = this.proyectosAll;
    if (this.selectedConvocatoriaId != null) {
      base = base.filter((p: any) => this.getConvocatoriaIdDeProyecto(p) === this.selectedConvocatoriaId);
    }
    if (this.selectedDocumento) {
      const integ = this.internosAll.find((i: any) => (i.documentoIdentidad || '').toString() === this.selectedDocumento);
      if (integ?.idGrupo != null) {
        const porGrupo = this.proyectosPorGrupo(integ.idGrupo).filter((p: any) => base.includes(p));
        base = porGrupo.length ? porGrupo : base;
      }
    }
    if (this.selectedProjectId != null) {
      base = base.filter((p: any) => p.idProyecto === this.selectedProjectId);
    }

    const dFrom = this.toDateOnly(this.fechaDesde);
    const dTo = this.toDateOnly(this.fechaHasta);

    if (dFrom || dTo) {
      base = base.filter((p: any) => {
        if (this.filtroFechaPor === 'presentacion') {
          const fPres = p?.fechaPresentacion ? new Date(p.fechaPresentacion) : null;
          const fPresOnly = this.toDateOnly(fPres);
          return this.isWithin(fPresOnly, dFrom, dTo);
        }

        const conv = this.findConvByProject(p);
        if (!conv) return false;

        if (this.filtroFechaPor === 'conv_inicio') {
          const fIni = conv?.fechaInicio ? new Date(conv.fechaInicio) : null;
          const fIniOnly = this.toDateOnly(fIni);
          return this.isWithin(fIniOnly, dFrom, dTo);
        }

        const fIni = conv?.fechaInicio ? new Date(conv.fechaInicio) : null;
        const fFin = conv?.fechaFin ? new Date(conv.fechaFin) : null;
        const fIniOnly = this.toDateOnly(fIni);
        const fFinOnly = this.toDateOnly(fFin);

        const left = dFrom ?? new Date(-8640000000000000);
        const right = dTo ?? new Date(8640000000000000);

        return this.rangesOverlap(fIniOnly, fFinOnly, left, right);
      });
    }

    return base;
  }

  get selectedConvocatoriaTitulo(): string | null {
    if (this.selectedConvocatoriaId == null) return null;
    const c = this.convocatorias.find(x => x.idConvocatoria === this.selectedConvocatoriaId);
    return c?.titulo ?? null;
  }
  private getGrupoId(g: any): number | null {
    return this.toNumOrNull(g?.idGrupo ?? g?.id ?? g?.grupoId ?? g?.grupo?.id);
  }
  public toNumOrNull(x: any): number | null {
    const n = Number(x);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  private getConvocatoriaIdDeProyecto(p: any): number | null {
    return this.toNumOrNull(p?.fK_IdConvocatoria ?? p?.fk_IdConvocatoria ?? p?.idConvocatoria);
  }
  private nombreGrupoDe(g: any): string {
    return (
      g?.nombreGrupo ??
      g?.nombre ??
      g?.titulo ??
      g?.descripcion ??
      g?.grupo?.nombre ??
      g?.detalle?.nombreGrupo ??
      g?.detalle?.nombre ??
      ''
    )?.toString();
  }
  selectConvocatoria(conv: any) {
    const id = this.toNumOrNull(conv?.idConvocatoria);
    this.selectedConvocatoriaId = (this.selectedConvocatoriaId === id) ? null : id;
    if (this.selectedConvocatoriaId != null) this.filtroFechaPor = 'conv_rango';
  }
  private cargarIndicadoresDeProyecto(idProyecto: number) {
    const cached = this.indicadoresCache.get(idProyecto);
    if (cached) {
      this.selectedProjectIndicators = cached;
      return;
    }

    this.proyectoService.obtenerIndicadoresProyecto(idProyecto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (resp) => {
          console.log(resp)
          const norm = this.normalizarIndicadores(resp);
          this.indicadoresCache.set(idProyecto, norm);
          this.selectedProjectIndicators = norm;
        },
        error: (e) => {
          console.error('[IndicadoresProyecto] Error:', e);
          this.selectedProjectIndicators = null;
        }
      });
  }
  private programaGrupoDe(g: any): string {
    return (g?.programa ?? g?.carrera ?? '').toString();
  }
  private facultadGrupoDe(g: any): string {
    return (g?.facultad ?? g?.dependencia ?? '').toString();
  }
  private normalizarIndicadores(raw: any) {
    const toSet = (arr: any, keys: string[]) => {
      if (!Array.isArray(arr)) return new Set<number>();
      const ids = arr.map(it => {
        if (typeof it === 'number') return it;
        for (const k of keys) if (it?.[k] != null) return Number(it[k]);
        return NaN;
      }).filter(n => Number.isFinite(n)) as number[];
      return new Set(ids);
    };

    return {
      areas: toSet(raw?.areasTrabajo, ['idAreaTrabajo', 'areaTrabajoId', 'id']),
      ciclos: toSet(raw?.ciclosVida, ['idCicloVital', 'idCiclo', 'id']),
      pobCond: toSet(raw?.poblacionesCondicion, ['idPoblacion', 'id']),
      pobGrupo: toSet(raw?.gruposProyecto, ['idGrupo', 'idGrupoPoblacional', 'idPoblacionGrupo', 'id']),
    };
  }

  get internosFiltrados() {
    if (this.selectedDocumento) {
      return this.internosAll.filter((i: any) => (i.documentoIdentidad || '').toString() === this.selectedDocumento);
    }
    if (this.selectedProjectId != null) {
      const proj: any = this.proyectosAll.find((p: any) => p.idProyecto === this.selectedProjectId);
      if (proj?.idGrupo != null) {
        return this.internosAll.filter((i: any) => i.idGrupo === proj.idGrupo);
      }
    }
    if (this.selectedConvocatoriaId != null) {
      const proys = this.proyectosAll.filter((p: any) => this.getConvocatoriaIdDeProyecto(p) === this.selectedConvocatoriaId);
      const grupos = new Set(proys.map((p: any) => p.idGrupo).filter((g: any) => g != null));
      if (grupos.size) return this.internosAll.filter((i: any) => grupos.has(i.idGrupo));
    }

    return this.internosAll;
  }
  get externosFiltrados() {
    if (this.selectedDocumento) {
      const integ = this.internosAll.find((i: any) => (i.documentoIdentidad || '').toString() === this.selectedDocumento);
      if (integ?.idGrupo != null) {
        return this.externosAll.filter((e: any) => e.idGrupo === integ.idGrupo);
      }
    }
    if (this.selectedProjectId != null) {
      const proj: any = this.proyectosAll.find((p: any) => p.idProyecto === this.selectedProjectId);
      if (proj?.idGrupo != null) {
        return this.externosAll.filter((e: any) => e.idGrupo === proj.idGrupo);
      }
    }
    if (this.selectedConvocatoriaId != null) {
      const proys = this.proyectosAll.filter((p: any) => this.getConvocatoriaIdDeProyecto(p) === this.selectedConvocatoriaId);
      const grupos = new Set(proys.map((p: any) => p.idGrupo).filter((g: any) => g != null));
      if (grupos.size) return this.externosAll.filter((e: any) => grupos.has(e.idGrupo));
    }
    return this.externosAll;
  }

  get seguimientosFiltrados() {
    if (this.selectedProjectId != null) {
      return this.seguimientosAll.filter((s: any) => s.fK_IdProyecto === this.selectedProjectId);
    }
    if (this.selectedDocumento) {
      const integ = this.internosAll.find((i: any) => (i.documentoIdentidad || '').toString() === this.selectedDocumento);
      if (integ?.idGrupo != null) {
        const ids = new Set(this.proyectosIdsPorGrupo(integ.idGrupo));
        return this.seguimientosAll.filter((s: any) => ids.has(s.fK_IdProyecto));
      }
    }
    if (this.selectedConvocatoriaId != null) {
      const ids = new Set(
        this.proyectosAll
          .filter((p: any) => this.getConvocatoriaIdDeProyecto(p) === this.selectedConvocatoriaId)
          .map((p: any) => p.idProyecto)
      );
      return this.seguimientosAll.filter((s: any) => ids.has(s.fK_IdProyecto));
    }
    return this.seguimientosAll;
  }

  selectProyecto(p: any) {
    const id = p?.idProyecto ?? null;
    this.selectedProjectId = (this.selectedProjectId === id) ? null : id;

    if (this.selectedProjectId) {
      this.selectedDocumento = null;
      this.cargarIndicadoresDeProyecto(this.selectedProjectId);
    } else {
      this.selectedProjectIndicators = null;
    }
  }


  selectIntegrante(i: any) {
    const doc = (i?.documentoIdentidad || '').toString() || null;
    this.selectedDocumento = (this.selectedDocumento === doc) ? null : doc;
    if (this.selectedDocumento) {
      this.selectedProjectId = null;
    }
  }
  clearFiltros() {
    this.selectedProjectId = null;
    this.selectedDocumento = null;
  }
  private proyectosIdsPorGrupo(idGrupo?: number): number[] {
    const arr = this.proyectosPorGrupo(idGrupo);
    return arr.map((p: any) => p.idProyecto).filter((x: any) => x != null);
  }
  get internosUnicos() {
    const arr = this.proyectosUsuario?.participantesInternos ?? [];
    const mapa = new Map<string, any>();
    arr.forEach(p => mapa.set((p.documentoIdentidad || p.pegeId || Math.random()).toString(), p));
    return Array.from(mapa.values());
  }

  get externosUnicos() {
    const arr = this.proyectosUsuario?.participantesExternos ?? [];
    const mapa = new Map<string, any>();
    arr.forEach(p => mapa.set((p.documentoIdentidad || p.idUsuarioExterno || Math.random()).toString(), p));
    return Array.from(mapa.values());
  }

  get seguimientosLista() {
    return this.proyectosUsuario?.seguimientos ?? [];
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.rolesChart?.destroy();
    this.estudiantesChart?.destroy();
    this.areasStackedChart?.destroy();
    this.indicadoresPieChart?.destroy();

    if (this.schedulePie) clearTimeout(this.schedulePie);
  }

  private cargarIndicadoresBase() {
    const req = {
      areas: this.areaTrabajoService.obtenerAreasTrabajo(),
      ciclos: this.cicloVidaService.obtenerCicloVida(),
      pobCond: this.poblacionCondicionService.obtenerPoblacion(),
      pobGrupo: this.poblacionGrupoService.obtenerPoblacionGrupo()
    };

    forkJoin(req).subscribe({
      next: ({ areas, ciclos, pobCond, pobGrupo }) => {
        this.areasTrabajo = areas || [];
        this.ciclosVida = ciclos || [];
        this.poblacionCondicion = pobCond || [];
        this.gruposPoblacionales = (pobGrupo || [])
          .map((g: any) => ({
            idGrupoPoblacional:
              g.idGrupoPoblacional ??
              g.idPoblacionGrupo ??
              g.idGrupo ??
              g.id,
            nombre:
              g.nombre ??
              g.descripcion ??
              'Sin nombre',
            descripcion: g.descripcion
          }))
          .filter(x => x.idGrupoPoblacional != null);
        this.areasMap.clear();
        this.areasTrabajo.forEach((a: any) => {
          const id = a.idAreaTrabajo ?? a.id ?? a.areaTrabajoId;
          const nombre = a.nombre ?? a.nombreArea ?? a.descripcion ?? 'Sin nombre';
          if (id != null) this.areasMap.set(id, nombre);
        });
        this.ciclosMap.clear();
        this.ciclosVida.forEach((c: any) => {
          const id = c.idCicloVida ?? c.id;
          const nombre = c.nombre ?? c.descripcion ?? 'Sin nombre';
          if (id != null) this.ciclosMap.set(id, nombre);
        });
        this.pobCondMap.clear();
        this.poblacionCondicion.forEach((p: any) => {
          const id = p.idPoblacion ?? p.id;
          const nombre = p.nombre ?? p.descripcion ?? 'Sin nombre';
          if (id != null) this.pobCondMap.set(id, nombre);
        });
        this.pobGrupoMap.clear();
        this.gruposPoblacionales.forEach((g: any) => {
          const id = g.idGrupoPoblacional ?? g.idPoblacionGrupo ?? g.id;
          const nombre = g.nombre ?? g.descripcion ?? 'Sin nombre';
          if (id != null) this.pobGrupoMap.set(id, nombre);
        });
        this.updateIndicadoresPie();
        setTimeout(() => this.ensurePieChart(), 0);

      },
      error: (e) => console.error('[INDICADORES ERROR]', e)
    });
  }
  get listaActual(): any[] {
    const t = (this.busquedaTexto || '').trim().toLowerCase();

    const filtra = (arr: any[], nameKeys: string[]) => {
      let base = arr;

      if (this.selectedProjectIndicators) {
        switch (this.categoriaActiva) {
          case 'areas':
            base = base.filter(x => this.selectedProjectIndicators!.areas.has(Number(this.idAreaDe(x)))); break;
          case 'ciclos':
            base = base.filter(x => this.selectedProjectIndicators!.ciclos.has(Number(this.idCicloDe(x)))); break;
          case 'pobCond':
            base = base.filter(x => this.selectedProjectIndicators!.pobCond.has(Number(this.idPobCDe(x)))); break;
          case 'pobGrupo':
            base = base.filter(x => this.selectedProjectIndicators!.pobGrupo.has(Number(this.idPobGDe(x)))); break;
        }
      }

      return base.filter(x => {
        const name = nameKeys.map(k => (x?.[k] ?? '')).join(' ').toLowerCase();
        return !t || name.includes(t);
      })
        .sort((a, b) => {
          const A = Number(this.idDe(a)) || -Infinity;
          const B = Number(this.idDe(b)) || -Infinity;
          return this.ordenIdAsc ? (A - B) : (B - A);
        });
    };

    switch (this.categoriaActiva) {
      case 'areas': return filtra(this.areasTrabajo, ['nombre', 'nombreArea', 'descripcion']);
      case 'ciclos': return filtra(this.ciclosVida, ['nombre', 'descripcion']);
      case 'pobCond': return filtra(this.poblacionCondicion, ['nombre', 'descripcion']);
      case 'pobGrupo': return filtra(this.gruposPoblacionales, ['nombre', 'descripcion']);
      default: return [];
    }
  }

  idDe(item: any): number | string {
    switch (this.categoriaActiva) {
      case 'areas': return item.idAreaTrabajo ?? item.id ?? item.areaTrabajoId ?? '';
      case 'ciclos': return item.idCicloVida ?? item.id ?? '';
      case 'pobCond': return item.idPoblacion ?? item.id ?? '';
      case 'pobGrupo': return item.idGrupoPoblacional ?? item.idPoblacionGrupo ?? item.id ?? '';
      default: return '';
    }
  }
  nombreDe(item: any): string {
    return item.nombre ?? item.nombreArea ?? item.descripcion ?? '—';
  }

  private updateIndicadoresPie() {
    if (!this.indicadoresPieChart) return;
    if (this.categoriaActiva !== 'todos') return;

    const data = [
      this.areasTrabajo.length,
      this.ciclosVida.length,
      this.poblacionCondicion.length,
      this.gruposPoblacionales.length
    ];
    this.indicadoresPieChart.data.datasets[0].data = data;
    this.indicadoresPieChart.update();
  }
private cargarReportesDesdeServicios() {
  this.inscripcionGrupoService.obtenerGruposInscritos()
    .pipe(
      tap((grupos) => {
        console.log('[SERVICIO] obtenerGruposInscritos → RAW:', grupos);
        console.log('[SERVICIO] total grupos:', Array.isArray(grupos) ? grupos.length : 'no-array');
      }),
      takeUntil(this.destroy$)
    )
    .subscribe({
      next: (grupos) => {
        this.grupoMap.clear();
        (grupos || []).forEach(g => {
          const id = Number(g?.idGrupo);
          if (Number.isFinite(id)) this.grupoMap.set(id, g);
        });
        console.log('[MAP] grupoMap.size:', this.grupoMap.size);
      },
      error: (e) => console.error('[SERVICIO] Error obtenerGruposInscritos:', e)
    });
}


  private calcularDocentes(grupos: any[]) {
    const set = new Set<string>();
    grupos?.forEach(g => g?.integrantes?.forEach((i: any) => {
      const rol = (i?.rol || '').toLowerCase();
      if (rol === 'docente' && i?.documento) set.add(i.documento);
    }));
  }
  private grupoDe(idGrupo?: number | null) {
    const id = Number(idGrupo);
    return Number.isFinite(id) ? (this.grupoMap.get(id) ?? null) : null;
  }

  private calcularEstudiantesPorPrograma(grupos: any[]) {
    const map = new Map<string, number>();
    grupos?.forEach(g => g?.integrantes?.forEach((i: any) => {
      const rol = (i?.rol || '').toLowerCase();
      if (rol === 'estudiante') {
        const programa = (i?.programa || 'Sin programa').trim();
        map.set(programa, (map.get(programa) || 0) + 1);
      }
    }));
    this.estudiantesPorPrograma = Array.from(map.entries())
      .map(([programa, cantidad]) => ({ programa, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad);
    this.updateEstudiantesChart();
  }

  private extraerProyectosDesdeGrupos(grupos: any[]): Array<{ idProyecto?: number; estado?: string; idAreaTrabajo?: number; idGrupo?: number }> {
    const lista: Array<{ idProyecto?: number; estado?: string; idAreaTrabajo?: number; idGrupo?: number }> = [];
    grupos?.forEach(g => g?.proyectos?.forEach((p: any) => {
      lista.push({
        idProyecto: p?.idProyecto,
        estado: (p?.estado || '').trim(),
        idAreaTrabajo: p?.idAreaTrabajo,
        idGrupo: g?.idGrupo
      });
    }));
    return lista;
  }

  private calcularProyectosPorArea() {
    const byArea = new Map<number, { ejecutados: number; enProceso: number; total: number; grupos: Set<number> }>();

    this.todosProyectos.forEach(p => {
      const idArea = p?.idAreaTrabajo ?? -1;
      const reg = byArea.get(idArea) || { ejecutados: 0, enProceso: 0, total: 0, grupos: new Set<number>() };
      reg.total += 1;

      const estado = (p?.estado || '').toLowerCase();
      if (estado === 'ejecutado' || estado === 'finalizado') reg.ejecutados += 1;
      if (estado === 'en proceso' || estado === 'en_proceso' || estado === 'proceso') reg.enProceso += 1;

      if (p?.idGrupo != null) reg.grupos.add(p.idGrupo);
      byArea.set(idArea, reg);
    });

    this.proyectosPorArea = Array.from(byArea.entries()).map(([idArea, v]) => ({
      area: this.areasMap.get(idArea) || 'Sin área',
      ejecutados: v.ejecutados,
      enProceso: v.enProceso,
      totalProyectos: v.total,
      grupos: v.grupos.size
    })).sort((a, b) => b.totalProyectos - a.totalProyectos);

    this.updateAreasStackedChart();
  }

  private initEstudiantesChart() {
    const ctx = (document.getElementById('estudiantesChart') as HTMLCanvasElement)?.getContext('2d');
    if (!ctx) return;
    this.estudiantesChart = new Chart(ctx, {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Estudiantes por programa', data: [] }] },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true } }
      }
    });
  }

  private updateEstudiantesChart() {
    if (!this.estudiantesChart) return;
    this.estudiantesChart.data.labels = this.estudiantesPorPrograma.map(x => x.programa);
    this.estudiantesChart.data.datasets[0].data = this.estudiantesPorPrograma.map(x => x.cantidad);
    this.estudiantesChart.update();
  }

  private initAreasStackedChart() {
    const ctx = (document.getElementById('areasChart') as HTMLCanvasElement)?.getContext('2d');
    if (!ctx) return;
    this.areasStackedChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          { label: 'Ejecutados', data: [] },
          { label: 'En proceso', data: [] }
        ]
      },
      options: {
        responsive: true,
        plugins: { tooltip: { mode: 'index', intersect: false } },
        scales: {
          x: { stacked: true },
          y: { stacked: true, beginAtZero: true }
        }
      }
    });
  }

  private updateAreasStackedChart() {
    if (!this.areasStackedChart) return;
    const labels = this.proyectosPorArea.map(a => a.area);
    const ejecutados = this.proyectosPorArea.map(a => a.ejecutados);
    const enProceso = this.proyectosPorArea.map(a => a.enProceso);

    this.areasStackedChart.data.labels = labels;
    this.areasStackedChart.data.datasets[0].data = ejecutados;
    this.areasStackedChart.data.datasets[1].data = enProceso;
    this.areasStackedChart.update();
  }

  obtenerConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe(
      (data: ConvocatoriaCompleta[]) => {
        const hoy = new Date();
        this.convocatorias = data.map(conv => {
          const inicio = conv.fechaInicio ? new Date(conv.fechaInicio) : null;
          const fin = conv.fechaFin ? new Date(conv.fechaFin) : null;
          const estado = (inicio && fin && hoy >= inicio && hoy <= fin) ? 'Activa' : 'Inactiva';
          return { ...conv, estado };
        });

        this.cantidadActivas = this.convocatorias.filter(c => c.estado === 'Activa').length;
        this.cantidadInactivas = this.convocatorias.filter(c => c.estado === 'Inactiva').length;

        this.convocatoriasMostradas = [...this.convocatorias]
          .sort((a, b) => new Date(b.fechaInicio!).getTime() - new Date(a.fechaInicio!).getTime())
          .slice(0, 3);
      },
      error => console.error('Error cargando convocatorias:', error)
    );
  }
  obtenerResumenRoles() {
    if (!this.roles || this.roles.length === 0) return;
    const ordenados = [...this.roles].sort((a, b) => b.cantidad - a.cantidad);
    this.rolMasUtilizado = ordenados[0]?.nombre || 'N/D';
    this.rolMenosUtilizado = ordenados[ordenados.length - 1]?.nombre || 'N/D';
  }

  formatearFecha(fecha: any): string {
    const date = new Date(fecha);
    return !isNaN(date.getTime()) ? date.toLocaleDateString('es-CO') : 'Sin fecha';
  }

  calcularEstado(conv: ConvocatoriaCompleta): string {
    const hoy = new Date();
    const inicio = new Date(conv.fechaInicio!);
    const fin = new Date(conv.fechaFin!);
    return hoy >= inicio && hoy <= fin ? 'Activa' : 'Inactiva';
  }

  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
  private ensurePieChart() {
    if (this.categoriaActiva !== 'todos') return;

    const el = this.indicadoresPieCanvas?.nativeElement;
    if (!el) return;

    const ctx = el.getContext('2d');
    if (!ctx) return;

    if (!this.indicadoresPieChart) {
      this.indicadoresPieChart = new Chart(ctx, {
        type: 'pie',
        data: {
          labels: ['Áreas', 'Ciclos', 'Población (cond.)', 'Grupos poblacionales'],
          datasets: [{
            label: 'Cantidad',
            data: [0, 0, 0, 0],
            backgroundColor: ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2']
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }
    this.updatePieData();
  }
  exportarIndicadoresExcel() {
    const wb = XLSX.utils.book_new();
    const rows: any[] = [];

    const addBloque = (
      titulo: string,
      lista: any[],
      getId: (x: any) => any,
      getNombre: (x: any) => string
    ) => {
      rows.push({ Sección: titulo, ID: 'ID', Nombre: 'Nombre' });
      lista.forEach(item => {
        rows.push({
          Sección: '',
          ID: getId(item),
          Nombre: getNombre(item)
        });
      });
      rows.push({ Sección: '', ID: '', Nombre: '' });
    };

    let nombreArchivo = '';

    if (this.categoriaActiva === 'todos') {
      addBloque(
        'Áreas de cobertura',
        this.areasTrabajo,
        a => a.idAreaTrabajo ?? a.id ?? a.areaTrabajoId ?? '',
        a => a.nombre ?? a.nombreArea ?? a.descripcion ?? '—'
      );

      addBloque(
        'Ciclo de vida',
        this.ciclosVida,
        c => c.idCicloVida ?? c.id ?? '',
        c => c.nombre ?? c.descripcion ?? '—'
      );

      addBloque(
        'Población (condición)',
        this.poblacionCondicion,
        p => p.idPoblacion ?? p.id ?? '',
        p => p.nombre ?? p.descripcion ?? '—'
      );

      addBloque(
        'Grupos poblacionales',
        this.gruposPoblacionales,
        g => g.idGrupoPoblacional ?? g.idPoblacionGrupo ?? g.id ?? '',
        g => g.nombre ?? g.descripcion ?? '—'
      );

      nombreArchivo = 'indicadores_detalle.xlsx';
    } else {
      const solo = this.listaActual.map(item => ({
        ID: this.idDe(item),
        Nombre: this.nombreDe(item)
      }));
      rows.push(...solo);
      nombreArchivo = `indicadores_${this.categoriaActiva}.xlsx`;
    }
    const ws = XLSX.utils.json_to_sheet(rows);
    (ws as any)['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 50 }];

    XLSX.utils.book_append_sheet(wb, ws, 'Datos');
    XLSX.writeFile(wb, nombreArchivo);
  }

  private updatePieData() {
    if (!this.indicadoresPieChart) return;
    this.indicadoresPieChart.data.datasets[0].data = [
      this.areasTrabajo.length,
      this.ciclosVida.length,
      this.poblacionCondicion.length,
      this.gruposPoblacionales.length
    ];
    this.indicadoresPieChart.update();
  }

  setCategoria(cat: CategoriaIndicador) {
    this.categoriaActiva = cat;
    this.busquedaTexto = '';
    this.ordenIdAsc = (cat !== 'todos');

    if (this.categoriaActiva !== 'todos') {
      if (this.indicadoresPieChart) {
        this.indicadoresPieChart.destroy();
        this.indicadoresPieChart = undefined;
      }
      return;
    }
    setTimeout(() => this.ensurePieChart(), 0);
  }

  private toDateOnly(input: any): Date | null {
    if (!input) return null;
    if (typeof input === 'string') {
      const m = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
        return new Date(y, mo, d);
      }
      const d2 = new Date(input);
      if (isNaN(d2.getTime())) return null;
      return new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
    }
    if (input instanceof Date) {
      if (isNaN(input.getTime())) return null;
      return new Date(input.getFullYear(), input.getMonth(), input.getDate());
    }

    return null;
  }

  setPreset(days: number) {
    const today = new Date();
    const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const from = new Date(to);
    from.setDate(to.getDate() - (days - 1));
    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    this.fechaDesde = fmt(from);
    this.fechaHasta = fmt(to);
  }

  limpiarFechas() {
    this.fechaDesde = null;
    this.fechaHasta = null;
  }
  get convocatoriasFiltradas() {
    const dFrom = this.toDateOnly(this.fechaDesde);
    const dTo = this.toDateOnly(this.fechaHasta);
    if (!dFrom && !dTo) return this.convocatorias;

    const LEFT = dFrom ?? new Date(-8640000000000000);
    const RIGHT = dTo ?? new Date(8640000000000000);

    if (this.filtroFechaPor === 'presentacion') {
      const idsPorProyecto = new Set<number>();
      this.proyectosAll.forEach((p: any) => {
        const fPres = this.toDateOnly(p?.fechaPresentacion);
        if (fPres && fPres >= LEFT && fPres <= RIGHT) {
          const id = this.toNumOrNull(p?.fK_IdConvocatoria ?? p?.fk_IdConvocatoria);
          if (id) idsPorProyecto.add(id);
        }
      });

      const idsPorRangoConv = new Set<number>();
      this.convocatorias.forEach(c => {
        const ini = this.toDateOnly(c.fechaInicio);
        const fin = this.toDateOnly(c.fechaFin) ?? ini;
        if (this.rangesOverlap(ini, fin, LEFT, RIGHT)) {
          const id = this.toNumOrNull(c.idConvocatoria);
          if (id) idsPorRangoConv.add(id);
        }
      });

      const idsUnion = new Set<number>([...idsPorProyecto, ...idsPorRangoConv]);
      return this.convocatorias.filter(c => idsUnion.has(this.toNumOrNull(c.idConvocatoria)!));
    }

    if (this.filtroFechaPor === 'conv_inicio') {
      return this.convocatorias.filter(c =>
        this.isWithin(this.toDateOnly(c.fechaInicio), dFrom, dTo)
      );
    }
    return this.convocatorias.filter(c => {
      const ini = this.toDateOnly(c.fechaInicio);
      const fin = this.toDateOnly(c.fechaFin) ?? ini;
      return this.rangesOverlap(ini, fin, LEFT, RIGHT);
    });
  }
  exportarReporteGeneral(): void {
    const proyectosBase: any[] = this.proyectosAll;
    if (!proyectosBase?.length) return;

    const pad = (n: number) => String(n).padStart(2, '0');
    const fmt = (d: any) => {
      if (!d) return '';
      const x = new Date(d);
      if (isNaN(x.getTime())) return '';
      return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    };
    const safeNum = (v: any) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const convById = (id: number | null) =>
      id == null ? null : (this.convocatorias || []).find(c => safeNum(c.idConvocatoria) === id) || null;

    const getName = (o: any) =>
      (o?.nombre ?? o?.nombreArea ?? o?.descripcion ?? '').toString();

    const joinNames = (arr: any[]) =>
      (Array.isArray(arr) ? arr : [])
        .map(getName)
        .filter(Boolean)
        .join(', ');

    const peticiones = proyectosBase.map(p =>
      this.proyectoService.obtenerIndicadoresProyecto(p.idProyecto).pipe(
        map(ind => ({
          idProyecto: p.idProyecto,
          ind: {
            areas: ind?.areasTrabajo ?? [],
            ciclos: ind?.ciclosVida ?? [],
            pobCond: ind?.poblacionesCondicion ?? [],
            pobGrupo: ind?.gruposProyecto ?? []
          }
        }))
      )
    );

    forkJoin(peticiones)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (resp) => {
          const indMap = new Map<number, {
            areas: any[], ciclos: any[], pobCond: any[], pobGrupo: any[]
          }>();
          resp.forEach(r => indMap.set(r.idProyecto, r.ind));

          const rows: any[] = [];

          proyectosBase.forEach((p: any) => {
            const idProyecto = p?.idProyecto ?? '';
            const nombreProyecto = p?.nombreProyecto ?? '';
            const fechaPres = fmt(p?.fechaPresentacion);
            const fechaIni = fmt(p?.fechaInicio);
            const fechaFin = fmt(p?.fechaFin);
            const estadoProyecto = p?.estado ?? '';

            const fkConv = safeNum(p?.fK_IdConvocatoria ?? p?.fk_IdConvocatoria ?? p?.idConvocatoria);
            const conv = convById(fkConv);
            const convTitulo = conv?.titulo ?? p?.tituloConvocatoria ?? '';
            const convId = fkConv ?? '';

            const idGrupo = this.toNumOrNull(p?.idGrupo) ?? null;
            const g = this.grupoDe(idGrupo);

            const grupoTitulo = g?.titulo ?? '';
            const grupoArea = g?.areaTrabajo ?? '';
            const grupoEstado = g?.estadoActual ?? '';
            const grupoLider = g?.liderNombreCompleto ?? '';
            const grupoLiderDoc = g?.liderDocumento ?? '';

            const internos = (this.internosUnicos || []).filter((i: any) => idGrupo != null ? i?.idGrupo === idGrupo : true);
            const externos = (this.externosUnicos || []).filter((e: any) => idGrupo != null ? e?.idGrupo === idGrupo : true);

            const ind = indMap.get(Number(idProyecto)) || { areas: [], ciclos: [], pobCond: [], pobGrupo: [] };
            const areasStr = joinNames(ind.areas);
            const ciclosStr = joinNames(ind.ciclos);
            const pobCStr = joinNames(ind.pobCond);
            const pobGStr = joinNames(ind.pobGrupo);

            const baseCols = {
              ProyectoID: idProyecto,
              Proyecto: nombreProyecto,
              Presentación: fechaPres,
              Inicio: fechaIni,
              Fin: fechaFin,

              ConvocatoriaID: convId,
              Convocatoria: convTitulo,

              GrupoID: idGrupo ?? '',
              Grupo: grupoTitulo,
              AreaTrabajoGrupo: grupoArea,
              EstadoGrupo: grupoEstado,
              LiderGrupo: grupoLider,
              LiderDocumento: grupoLiderDoc,

              AreasCobertura: areasStr,
              CiclosVida: ciclosStr,
              PoblacionCondicion: pobCStr,
              GruposPoblacionales: pobGStr
            };

            if (!internos.length && !externos.length) {
              rows.push({
                ...baseCols,
                TipoParticipante: '—',
                Documento: '',
                Nombre: '',
                Vinculacion: '',
                Programa: '',
                Facultad: ''
              });
              return;
            }

            internos.forEach((i: any) => {
              rows.push({
                ...baseCols,
                TipoParticipante: 'Interno',
                Documento: i?.documentoIdentidad ?? '',
                Nombre: i?.nombreCompleto ?? '',
                Vinculacion: i?.tipoVinculacion ?? i?.rol ?? '',
                Programa: i?.programa ?? '',
                Facultad: i?.facultad ?? i?.dependencia ?? ''
              });
            });

            externos.forEach((e: any) => {
              const nombreExt = `${e?.nombres ?? ''} ${e?.apellidos ?? ''}`.trim();
              rows.push({
                ...baseCols,
                TipoParticipante: 'Externo',
                Documento: e?.documentoIdentidad ?? '',
                Nombre: nombreExt,
                Vinculacion: 'Externo',
                Programa: '',
                Facultad: ''
              });
            });
          });

          const wb = XLSX.utils.book_new();
          const ws = XLSX.utils.json_to_sheet(rows);

          (ws as any)['!cols'] = [
            { wch: 10 },
            { wch: 40 },
            { wch: 12 },
            { wch: 12 },
            { wch: 12 },
            { wch: 18 },
            { wch: 12 },
            { wch: 45 },

            { wch: 10 },
            { wch: 35 },
            { wch: 25 },
            { wch: 25 },

            { wch: 40 },
            { wch: 40 },
            { wch: 40 },
            { wch: 40 },

            { wch: 14 },
            { wch: 16 },
            { wch: 40 },
            { wch: 16 },
            { wch: 30 },
            { wch: 30 }
          ];

          XLSX.utils.book_append_sheet(wb, ws, 'Proyectos');
          XLSX.writeFile(wb, 'reporte_proyectos.xlsx');
        },
        error: (e) => console.error('[Reporte] Error generando:', e)
      });
  }

}
