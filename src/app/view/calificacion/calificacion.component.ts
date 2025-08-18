import { Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { ProyectoJuradoCompleto } from 'src/app/model/ProyectoJurado.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { MenuService } from 'src/app/service/menu.service';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { forkJoin } from 'rxjs';
import { EstadoEvaluacion, ProgresoEvaluacionService } from 'src/app/service/progreso-evaluacion.service';
import { EvaluacionCacheService } from 'src/app/service/EvaluacionCache.service';
import { Router } from '@angular/router';
import { FormularioEvaluacionComponent } from '../formulario-evaluacion/formulario-evaluacion.component';
import { IndicadoresProyecto } from 'src/app/model/IndicadoresProyecto.model';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { CronogramaDTo, CronogramaPresupuestoDTo } from 'src/app/model/Cronograma.model';

@Component({
  selector: 'app-calificacion',
  templateUrl: './calificacion.component.html',
  styleUrls: ['./calificacion.component.css']
})
export class CalificacionComponent implements OnInit, OnDestroy {
  @ViewChild(FormularioEvaluacionComponent)
  formularioEvaluacionComponent!: FormularioEvaluacionComponent;
  trackIndex(index: number, _item: any) { return index; }
  puedeEditar: boolean = false;

  isSidebarReduced: boolean = false;
  tabSeleccionado: string = 'info';
  proyecto!: ProyectoJuradoCompleto;
  itemsEvaluados: number = 0;
  totalItems: number = 5;
  informacionParticipantes: InformacionUsuario[] = [];
  estado!: EstadoEvaluacion;
  proyectoIndicadores!: IndicadoresProyecto;
  cargandoIndicadores = false;
  errorIndicadores = '';
  totalPresupuesto: number = 0;

  cronogramaDto?: CronogramaPresupuestoDTo;
  cronogramaEstructurado?: {
    objetivosEspecificos: Array<{
      idObjetivo: number;
      descripcion: string;
      metas: Array<{
        idMeta: number;
        descripcion: string;
        actividades: Array<{
          idActividad: number;
          descripcion: string;
          semanas: boolean[];
        }>;
      }>;
    }>;
  };
  semanasOcupadas: Set<number> = new Set();
  cronograma: any = { objetivoGeneral: '', objetivosEspecificos: [] };

  constructor(
    private menuService: MenuService,
    private router: Router,
    private EvaluadoresService: EvaluadoresService,
    private usuarioService: UsuarioService,
    private progresoService: ProgresoEvaluacionService,
    private evaluacionCache: EvaluacionCacheService,
    private proyectoService: ProyectoService,
    private route: ActivatedRoute
  ) { }
  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;

    });
    this.progresoService.estado$.subscribe(data => {
      this.estado = data;
    });
    const proyectoObtenido = this.EvaluadoresService.getProyecto();
    this.proyecto = proyectoObtenido;
    const id = this.proyecto?.proyecto?.idProyecto;
    if (id) {
      this.cargarCronograma(id);
      this.cargarProgresoDesdeBackend();
    }
    const documentosInternos = this.proyecto.participantesInternos?.map(p => p.documentoIdentidad) || [];
    const solicitudesInternos = documentosInternos.map(doc =>
      this.usuarioService.InformacionUsuario(doc)
    );

    forkJoin(solicitudesInternos).subscribe(
      (respuestas) => {
        const internos: InformacionUsuario[] = respuestas
          .filter(resp => resp.length > 0)
          .map(resp => {
            const info = resp[0];
            return {
              documento: info.documento,
              nombres: info.nombres,
              apellidos: info.apellidos,
              tipoVinculacion: info.tipoVinculacion || 'Estudiante',
              dependencia: info.dependencia || 'N/A',
              programa: info.programa || 'N/A',
              esLider: info.esLider || false,
              pege_id: info.pege_id || 0,
              eps: info.eps || 'No registra',
              estatus: info.estatus || 'Activo'
            };
          });

        const externos: InformacionUsuario[] = this.proyecto.participantesExternos?.map(externo => ({
          documento: externo.documentoIdentidad,
          nombres: externo.nombres,
          apellidos: externo.apellidos,
          tipoVinculacion: 'Externo',
          dependencia: 'N/A',
          programa: 'N/A',
          esLider: false,
          pege_id: 0,
          eps: externo.eps || 'No registra',
          estatus: 'Externo'
        })) || [];
        this.informacionParticipantes = [...internos, ...externos];
      },
      (error) => {
        console.error('Error al cargar información de participantes', error);
      }
    );
    this.cargarIndicadores();
    this.route.queryParams.subscribe(params => {
      this.tabSeleccionado = params['tab'] || 'info';
    });
  }
  private normalizar(s: string): string {
    return (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  private cargarProgresoDesdeBackend(): void {
    const idProyecto = this.proyecto?.proyecto?.idProyecto;
    const documento = localStorage.getItem('documento');
    if (!idProyecto || !documento) return;

    this.EvaluadoresService.obtenerCalificacionProyecto(idProyecto).subscribe({
      next: (data) => {
        const toArray = (x: any) => Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []);

        const jurados = toArray(data?.resumenPorJurado);
        const detalleAll = toArray(data?.detalleItems);
        const miResumen = jurados.find((j: any) =>
          (j.documentoIdentidad ?? j.documento) === documento
        );
        this.EvaluadoresService.ObtenerItemsEvaluacion(idProyecto).subscribe({
          next: (items) => {
            const totalItems = (items || []).length;
            const idxPorTitulo = new Map<string, number>();
            (items || []).forEach((it: any, i: number) =>
              idxPorTitulo.set(this.normalizar(it.titulo), i)
            );

            const misDetalles = detalleAll.filter((d: any) =>
              (d.documentoIdentidad ?? d.documento) === documento
            );
            let completados = 0;
            let puntajeTotal = 0;
            let puntajeMaximo = (items || []).reduce((acc: number, it: any) => acc + (it.puntajeMax || 0), 0);
            const obsPorIdx: string[] = new Array(totalItems).fill('');
            const ptsPorIdx: number[] = new Array(totalItems).fill(0);
            for (const d of misDetalles) {
              const idx = idxPorTitulo.get(this.normalizar(d.titulo));
              if (idx !== undefined) {
                const valor = Number(d.valorItem ?? 0);
                const obs = (d.observacion ?? '').toString().trim();
                const it = items[idx];
                const min = it.puntajeMin ?? 0;
                const max = it.puntajeMax ?? 10;

                ptsPorIdx[idx] = valor;
                obsPorIdx[idx] = obs;

                if (valor >= min && valor <= max && obs.length > 0) {
                  completados++;
                }
                puntajeTotal += valor;
              }
            }
            this.progresoService.actualizarEstado({
              puntajeTotal,
              puntajeMaximo,
              porcentaje: puntajeMaximo ? Math.round((puntajeTotal / puntajeMaximo) * 100) : 0,
              completados,
              totalItems
            });
          },
          error: (e) => console.error('Error obteniendo items para calcular progreso:', e)
        });
      },
      error: (e) => console.error('Error obteniendo calificación para progreso:', e)
    });
  }
  private cargarCronograma(idProyecto: number): void {
    this.proyectoService.obtenerCronogramaProyecto(idProyecto).subscribe({
      next: (dto: CronogramaPresupuestoDTo) => {
        console.log(dto);
        this.cronogramaDto = dto;
        const filas: CronogramaDTo[] = (dto as any)?.cronograma || (dto as any)?.detalle || [];
        const objetivos = (dto as any)?.objetivosEspecificos || (dto as any)?.objetivos || [];

        this.cronogramaEstructurado = this.estructurarCronograma(filas, objetivos);
        this.totalPresupuesto = (dto.presupuestoProductos || [])
          .reduce((acc, prod) => acc + (Number(prod.cantidad) * Number(prod.valorUnitario)), 0);
        this.cronograma = {
          objetivoGeneral: (dto as any)?.objetivoGeneral ??
            this.proyecto?.proyecto?.objetivoGeneral ?? '',
          objetivosEspecificos: this.cronogramaEstructurado?.objetivosEspecificos || []
        };

        this.semanasOcupadas = this.calcularSemanasOcupadas(this.cronograma.objetivosEspecificos);
      },
      error: (e) => {
        console.error('Error al cargar cronograma:', e);
        this.cronograma = { objetivoGeneral: '', objetivosEspecificos: [] };
        this.semanasOcupadas.clear();
      }
    });
  }
  onConceptoRecibido(concepto: string) {
    this.puedeEditar = (concepto === 'APLAZADO');
  }

  private calcularSemanasOcupadas(
    objetivos: Array<{ metas: Array<{ actividades: Array<{ semanas: boolean[] }> }> }>
  ): Set<number> {
    const conteo = new Map<number, number>();
    for (const obj of objetivos || []) {
      for (const meta of obj.metas || []) {
        for (const act of meta.actividades || []) {
          (act.semanas || []).forEach((on, idx) => {
            if (on) conteo.set(idx, (conteo.get(idx) || 0) + 1);
          });
        }
      }
    }
    const ocupadas = new Set<number>();
    conteo.forEach((n, idx) => { if (n > 1) ocupadas.add(idx); });
    return ocupadas;
  }

  private cargarIndicadores(): void {
    const id = this.proyecto?.proyecto?.idProyecto;
    if (!id) { console.warn('Sin idProyecto'); return; }

    this.cargandoIndicadores = true;
    this.proyectoService.obtenerIndicadoresProyecto(id).subscribe({
      next: (ind) => {
        this.proyectoIndicadores = ind;
        this.cargandoIndicadores = false;
      },
      error: (e) => {
        console.error('Error indicadores =>', e);
        this.errorIndicadores = 'No fue posible cargar los indicadores.';
        this.cargandoIndicadores = false;
      }
    });
  }
  ngOnDestroy(): void {
    this.progresoService.actualizarEstado({
      puntajeTotal: 0,
      puntajeMaximo: 0,
      porcentaje: 0,
      completados: 0,
      totalItems: 0
    });
    this.evaluacionCache.resetTotal();
  }
  seleccionarTab(tab: string) {
    if (tab === 'resumen') {
      if (!this.estado || this.estado.completados < this.estado.totalItems) {
        alert('❌ Debes completar el formulario: asignar todos los puntajes y observaciones.');
        return;
      }
    }
    this.tabSeleccionado = tab;
  }
  validarFormularioEvaluacion(): boolean {
    if (!this.formularioEvaluacionComponent) return false;
    const formulario = this.formularioEvaluacionComponent;
    if (!formulario.puntajes || !formulario.observaciones) return false;
    const todosPuntajesValidos = formulario.puntajes.every((p, i) => {
      const item = formulario.items[i];
      return p >= (item.puntajeMin || 0) && p <= (item.puntajeMax || 10);
    });
    const todasObservacionesLlenas = formulario.observaciones.every(obs => obs.trim().length > 0);
    return todosPuntajesValidos && todasObservacionesLlenas;
  }

  calcularDuracion(fechaInicio: string | Date, fechaFin: string | Date): string {
    const fi = new Date(fechaInicio);
    const ff = new Date(fechaFin);
    const diffEnMs = ff.getTime() - fi.getTime();
    const diffEnDias = Math.ceil(diffEnMs / (1000 * 60 * 60 * 24));
    const diffEnMeses = (ff.getFullYear() - fi.getFullYear()) * 12 + (ff.getMonth() - fi.getMonth());
    return `${diffEnDias} días (${diffEnMeses} meses aprox.)`;
  }
  volver(): void {
    this.router.navigate(['/gestionar-proyecto'], {
      queryParams: { tab: 'content3' }
    });
  }
  verificarYSeleccionarResumen() {
    if (!this.estado || this.estado.completados < this.estado.totalItems) {
      alert('❌ Debes completar todos los ítems del formulario antes de continuar al resumen.');
      return;
    }
    this.tabSeleccionado = 'resumen';
  }
  get puedeIrAlResumen(): boolean {
    return !!this.estado
      && this.estado.totalItems > 0
      && this.estado.completados >= this.estado.totalItems;
  }

  private estructurarCronograma(
    cronogramaPlano: CronogramaDTo[],
    objetivos?: { idObjetivoEspecifico: number; descripcion: string }[]
  ) {
    const objetivosMap = new Map<number, any>();

    for (const row of cronogramaPlano || []) {
      const idObj = Number((row as any).fK_IdObjetivo);
      const idMeta = Number((row as any).idMeta);
      const idAct = Number((row as any).idActividad);
      const per = Number((row as any).idPeriodo); // 👈 fuerza número

      if (!objetivosMap.has(idObj)) {
        const objetivoReal = objetivos?.find(o => Number(o.idObjetivoEspecifico) === idObj);
        objetivosMap.set(idObj, {
          idObjetivo: idObj,
          descripcion: objetivoReal?.descripcion || `Objetivo ${idObj}`,
          metas: []
        });
      }
      const objetivo = objetivosMap.get(idObj);

      let meta = objetivo.metas.find((m: any) => Number(m.idMeta) === idMeta);
      if (!meta) {
        meta = { idMeta, descripcion: (row as any).metaDescripcion ?? '', actividades: [] };
        objetivo.metas.push(meta);
      }

      let act = meta.actividades.find((a: any) => Number(a.idActividad) === idAct);
      if (!act) {
        act = { idActividad: idAct, descripcion: (row as any).actividadDescripcion ?? '', semanas: Array(16).fill(false) };
        meta.actividades.push(act);
      }

      if (per >= 1 && per <= 16) {
        act.semanas[per - 1] = true;
      }
    }

    return { objetivosEspecificos: Array.from(objetivosMap.values()) };
  }

}
