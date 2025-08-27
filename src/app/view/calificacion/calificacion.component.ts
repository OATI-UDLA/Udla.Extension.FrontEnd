import { Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { ProyectoJuradoCompleto } from 'src/app/model/ProyectoJurado.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { MenuService } from 'src/app/service/menu.service';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { forkJoin, Subscription } from 'rxjs';
import { EstadoEvaluacion, ProgresoEvaluacionService } from 'src/app/service/progreso-evaluacion.service';
import { Router } from '@angular/router';
import { FormularioEvaluacionComponent } from '../formulario-evaluacion/formulario-evaluacion.component';
import { IndicadoresProyecto } from 'src/app/model/IndicadoresProyecto.model';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { CronogramaDTo, CronogramaPresupuestoDTo } from 'src/app/model/Cronograma.model';
import { EvaluacionSesionService } from 'src/app/service/EstadoSesionEvaluacion.service';
import { ResultadoProyectoService } from 'src/app/service/resultado-proyecto.service';
import { ResultadoProyecto } from 'src/app/model/ResultadoProyecto.model';
import { PdfExtensionService } from 'src/app/service/pdf-extension.service';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';

@Component({
  selector: 'app-calificacion',
  templateUrl: './calificacion.component.html',
  styleUrls: ['./calificacion.component.css']
})
export class CalificacionComponent implements OnInit, OnDestroy {
  @ViewChild(FormularioEvaluacionComponent)
  formularioEvaluacionComponent!: FormularioEvaluacionComponent;
  trackIndex(index: number, _item: any) { return index; }
  conceptoActual?: string;
  @Input() formBloqueado: boolean = false;
  public puedeEditar: boolean = false;
  public primeraVez: boolean = false;
  miResumen?: any;
  isSidebarReduced: boolean = false;
  tabSeleccionado: string = 'info';
  proyecto!: ProyectoJuradoCompleto;
  itemsEvaluados: number = 0;
  totalItems: number = 5;
  informacionParticipantes: InformacionUsuario[] = [];
  estado!: EstadoEvaluacion;
  semestres: { [documento: string]: number } = {};

  proyectoIndicadores!: IndicadoresProyecto;
  cargandoIndicadores = false;
  errorIndicadores = '';
  totalPresupuesto: number = 0;
  generandoPdf = false;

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
  idJurado: number = 0;
  sesionEvaluacionTemporal: {
    puntajes: number[],
    observaciones: string[],
    observacionGeneral: string
  } | null = null;

  Math = Math;
  semanasOcupadas: Set<number> = new Set();
  cronograma: any = { objetivoGeneral: '', objetivosEspecificos: [] };
  progresoSub!: Subscription;


  resultadoProyecto: ResultadoProyecto | null = null;
  rutasResultado: string[] = [];
  cargandoResultado = false;
  errorResultado = '';

  areasTrabajo: any[] = [];
  ciclosVida: any[] = [];
  poblacionCondicion: any[] = [];
  gruposPoblacionales: any[] = [];

  areasSeleccionadas: number[] = [];
  ciclosVidaSeleccionado: number[] = [];
  poblacionCondicionSeleccionado: number[] = [];
  gruposPoblacionalesSeleccionado: number[] = [];
  mostrarModalDescarga = false;

  constructor(
    private menuService: MenuService,
    private router: Router,
    private EvaluadoresService: EvaluadoresService,
    private usuarioService: UsuarioService,
    private progresoService: ProgresoEvaluacionService,
    private proyectoService: ProyectoService,
    public sesionEval: EvaluacionSesionService,
    private route: ActivatedRoute,
    private resultadoSrv: ResultadoProyectoService,
    private pdfSvc: PdfExtensionService,
    private infoService: InfoCoordinadorService,
    private areaTrabajoService: AreaTrabajoService,
    private cicloVidaService: CicloVidaService,
    private poblacionCondicionService: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
  ) { }
  ngOnInit() {
    this.progresoSub = this.progresoService.estado$.subscribe(e => {
      this.estado = e;
    });

    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.progresoService.estado$.subscribe(data => {
      this.estado = data;
    });
    const pj = this.EvaluadoresService.getProyecto();
    this.proyecto = pj;
    const id = this.proyecto?.proyecto?.idProyecto;
    if (id) {
      this.cargarResultado(id);
    }
    this.progresoService.reset();

    this.cargarCronograma(id);
    this.cargarProgresoDesdeBackend();
    const documentosInternos = this.proyecto.participantesInternos?.map(p => p.documentoIdentidad) || [];
    const solicitudesInternos = documentosInternos.map(doc =>
      this.usuarioService.InformacionUsuario(doc)
    );
    this.areaTrabajoService.obtenerAreasTrabajo()
      .subscribe(data => this.areasTrabajo = data || []);

    this.cicloVidaService.obtenerCicloVida()
      .subscribe(data => {
        this.ciclosVida = (data || []).map((c: any) => ({
          ...c,
          idCicloVida: c.idCicloVida ?? c.idCicloVital
        }));
      });

    this.poblacionCondicionService.obtenerPoblacion()
      .subscribe(data => this.poblacionCondicion = data || []);

    this.poblacionGrupoService.obtenerPoblacionGrupo()
      .subscribe(data => this.gruposPoblacionales = data || []);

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
        this.proyecto.participantesInternos.forEach((i) => {
          this.infoService.obtenerSemestre(i.documentoIdentidad).subscribe({
            next: (semestres) => {
              if (semestres.length > 0) {
                const valor = Number(semestres[0].estp_semestreactual);
                this.semestres[i.documentoIdentidad] = !valor ? 0 : valor;
              } else {
                this.semestres[i.documentoIdentidad] = 0;
              }
            },
            error: () => {
              this.semestres[i.documentoIdentidad] = 0;
            }
          });

        });

      },
      (error) => {
        console.error('Error al cargar información de participantes', error);
      }

    );

    this.cargarIndicadores();
    this.route.queryParams.subscribe(params => {
      this.tabSeleccionado = params['tab'] || 'info';
    });
    this.recalcularPuedeEditar();
  }
  ngOnDestroy(): void {
    this.progresoService.actualizarEstado({
      puntajeTotal: 0,
      puntajeMaximo: 0,
      porcentaje: 0,
      completados: 0,
      totalItems: 0
    });
    this.progresoSub.unsubscribe();

  }
  abrirModalDescarga() { this.mostrarModalDescarga = true; }
  cerrarModal() { this.mostrarModalDescarga = false; }

  elegirModoDescarga(incluirResultados: boolean) {
    this.mostrarModalDescarga = false;
    this.descargarPDF(incluirResultados);
  }
  guardarSesionTemporal(datos: any) {
    this.sesionEvaluacionTemporal = {
      puntajes: datos.puntajes,
      observaciones: datos.observaciones,
      observacionGeneral: datos.observacionGeneral
    };
  }
  async descargarPDF(incluirResultados: boolean = false): Promise<void> {
    if (!this.proyecto?.proyecto) {
      alert('No hay proyecto cargado.');
      return;
    }

    this.generandoPdf = true;

    try {
      const lider = (this.proyecto?.participantesInternos || []).find(p => p.esLider);

      const buildDatos = (correo = 'N/D', telefono = 'N/D') => {
        const proyectoBase: any = this.proyecto.proyecto || {};

        const integrantes = (this.informacionParticipantes || []).map(p => ({
          documentoIdentidad: p.documento,
          nombreCompleto: `${p.nombres ?? ''} ${p.apellidos ?? ''}`.trim(),
          tipoVinculacion: p.tipoVinculacion || 'N/A'
        }));

        const depProgSet = new Map<string, { dependencia: string; programa: string }>();
        for (const p of (this.informacionParticipantes || [])) {
          const dep = p.dependencia ?? 'N/D';
          const prog = p.programa ?? 'N/D';
          const key = `${dep}|${prog}`;
          if (!depProgSet.has(key)) depProgSet.set(key, { dependencia: dep, programa: prog });
        }
        const dependencias = Array.from(depProgSet.values());

        const ind: any = this.proyectoIndicadores || {};

        const areasTrabajo = this.areasTrabajo || [];
        const ciclosVida = this.ciclosVida || [];
        const poblacionCondicion = this.poblacionCondicion || [];
        const gruposPoblacionales = this.gruposPoblacionales || [];

        const areasSeleccionadas = (this.areasSeleccionadas || []).map(n => Number(n));
        const ciclosVidaSeleccionado = (this.ciclosVidaSeleccionado || []).map(n => Number(n));
        const poblacionCondicionSeleccionado = (this.poblacionCondicionSeleccionado || []).map(n => Number(n));
        const gruposPoblacionalesSeleccionado = (this.gruposPoblacionalesSeleccionado || []).map(n => Number(n));


        const cronograma = this.cronograma || { objetivoGeneral: '', objetivosEspecificos: [] };

        const cronogramaDto = this.cronogramaDto || {
          presupuestoProductos: [],
          fuentesFinanciacion: []
        };

        const referencias: string[] = [];
        const anexosTexto = '';
        const archivos = (this.rutasResultado || []).map(n => ({ nombre: n }));

        const lider = this.proyecto?.participantesInternos?.find((p: any) => p.esLider);

        const grupoActual = {
          titulo: (
            lider?.tituloGrupo ??
            'N/D'
          )
        };
        const coordinadorActual = {
          nombreCompleto: lider?.nombreCompleto ?? 'N/D',
          documento: lider?.documentoIdentidad ?? 'N/D'
        };
        const meses = this.mesesEntre(proyectoBase?.fechaInicio, proyectoBase?.fechaFin);

        return {
          grupoActual,
          coordinadorActual,
          correoCoordinador: correo,
          telefonoCoordinador: telefono,

          proyecto: {
            ...proyectoBase,
            fechaPresentacion: proyectoBase?.fechaPresentacion ?? proyectoBase?.fechaCreacion ?? null,
            nombreProyecto: proyectoBase?.nombreProyecto ?? proyectoBase?.titulo ?? 'Proyecto sin título',
            objetivoGeneral: proyectoBase?.objetivoGeneral ?? '',
            duracionMeses: meses
          },

          integrantes,
          semestres: this.semestres,
          dependencias,

          areasTrabajo,
          areasSeleccionadas,
          ciclosVida,
          ciclosVidaSeleccionado,
          poblacionCondicion,
          poblacionCondicionSeleccionado,
          gruposPoblacionales,
          gruposPoblacionalesSeleccionado,

          cronograma,
          cronogramaDto,
          resultadoProyecto: incluirResultados ? this.resultadoProyecto : null,

          referencias,
          anexosTexto,
          archivos
        };
      };
      if (lider?.documentoIdentidad) {
        this.usuarioService.InformacionUsuario(lider.documentoIdentidad).subscribe({
          next: (info) => {
            const i = Array.isArray(info) && info.length ? info[0] : null;
            const correo = (i as any)?.correo ?? (i as any)?.peng_emailinstitucional ?? 'N/D';
            const telefono = (i as any)?.telefono ?? (i as any)?.pege_Telefono ?? 'N/D';
            const datos = buildDatos(correo, telefono);
            this.pdfSvc.generarPDFDesdeDatos(datos, true, { incluirResultados });

            this.generandoPdf = false;
          },
          error: () => {
            const datos = buildDatos();
            this.pdfSvc.generarPDFDesdeDatos(datos, true, { incluirResultados }); 
            this.generandoPdf = false;
          }
        });
      } else {
        const datos = buildDatos();
        this.pdfSvc.generarPDFDesdeDatos(datos, true, { incluirResultados });
        this.generandoPdf = false;
      }
    } catch (e) {
      console.error('Error generando PDF:', e);
      alert('Ocurrió un error al generar el PDF.');
      this.generandoPdf = false;
    }
  }

  private mesesEntre(fi: string | Date | null | undefined, ff: string | Date | null | undefined): number | null {
    if (!fi || !ff) return null;
    const a = new Date(fi);
    const b = new Date(ff);
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;

    let meses = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
    if (b.getDate() < a.getDate()) meses -= 1;
    if (meses < 0) meses = 0;
    return meses;
  }

  private cargarResultado(idProyecto: number): void {
    this.cargandoResultado = true;
    this.errorResultado = '';

    this.resultadoSrv.obtenerResultado(idProyecto).subscribe({
      next: (res) => {
        console.log(res)
        this.resultadoProyecto = this.tieneContenidoResultado(res) ? res : null;
        this.cargandoResultado = false;

        if (this.resultadoProyecto) {
          this.resultadoSrv.obtenerRutasArchivos(idProyecto).subscribe({
            next: rutas => this.rutasResultado = rutas || [],
            error: () => this.rutasResultado = []
          });
        } else {
          this.rutasResultado = [];
        }
      },
      error: (err) => {
        if (err?.status === 404) {
          this.resultadoProyecto = null;
          this.rutasResultado = [];
        } else {
          this.errorResultado = 'No fue posible cargar los resultados.';
        }
        this.cargandoResultado = false;
      }
    });
  }
  private tieneContenidoResultado(r: ResultadoProyecto | null | undefined): boolean {
    if (!r) return false;
    const hasText = (s: any) => typeof s === 'string' && s.trim().length > 0;

    return (
      hasText(r.descripcionAcciones) ||
      hasText(r.enumeracionResultados) ||
      hasText(r.gradoImpacto) ||
      hasText(r.aportePerspectiva) ||
      hasText(r.actoresRelevantes) ||
      hasText(r.conclusiones)
    );
  }
  get hayResultado(): boolean {
    return this.tieneContenidoResultado(this.resultadoProyecto);
  }

  getUrlDescarga(nombreArchivo: string): string {
    return this.resultadoSrv.obtenerUrlDescarga(nombreArchivo);
  }
  private cargarProgresoDesdeBackend(): void {
    const idProyecto = this.proyecto?.proyecto?.idProyecto;
    const documento = localStorage.getItem('documento');
    if (!idProyecto || !documento) return;

    this.EvaluadoresService.obtenerCalificacionProyecto(idProyecto).subscribe({
      next: (data) => {
        const jurados: any[] = Array.isArray(data?.resumenPorJurado) ? data.resumenPorJurado : [];
        const detalle: any[] = Array.isArray(data?.detalleItems) ? data.detalleItems : [];

        const miResumen = jurados.find(j => (j.documentoIdentidad ?? j.documento) === documento);
        this.miResumen = miResumen;
        const idJurado = miResumen?.idJurado ?? null;
        this.idJurado = idJurado;

        const detalleMio = idJurado != null
          ? detalle.filter(d => Number(d.idJurado ?? d.fk_IdJurado) === Number(idJurado))
          : [];
        const esPrimeraVez = (
          miResumen?.puedeEditar === false &&
          (miResumen?.ponderado == null || miResumen?.ponderado === 0)
        );
        const estadoUI = this.proyecto?.proyecto?.estadoProyecto ?? '';
        const esModificado = this.norm(estadoUI) === 'PROYECTO MODIFICADO';
        const conceptoTxt = this.norm(miResumen?.conceptoFinal ?? '');
        const autoPorModificado = esModificado
          && conceptoTxt.includes('APLAZ')
          && !conceptoTxt.includes('APROB');
        const puedeEditarFinal = esPrimeraVez || !!miResumen?.puedeEditar || autoPorModificado;
        this.sesionEval.set({
          idProyecto,
          idJurado,
          primeraVez: esPrimeraVez,
          puedeEditar: puedeEditarFinal

        });
        this.puedeEditar = puedeEditarFinal;
        this.formBloqueado = !puedeEditarFinal;

        this.recalcularPuedeEditar();
        this.EvaluadoresService.ObtenerItemsEvaluacion(idProyecto).subscribe({
          next: (items) => {
            const totalItems = (items || []).length;
            const norm = (s: string) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
            const idxPorTitulo = new Map<string, number>();
            (items || []).forEach((it: any, i: number) => idxPorTitulo.set(norm(it.titulo), i));

            let completados = 0;
            let puntajeTotal = 0;
            const puntajeMaximo = (items || []).reduce((acc: number, it: any) => acc + (it.puntajeMax || 0), 0);

            for (const d of detalleMio) {
              const idx = idxPorTitulo.get(norm(d.titulo));
              if (idx !== undefined) {
                const it = items[idx];
                const min = it.puntajeMin ?? 0;
                const max = it.puntajeMax ?? 10;
                const val = Number(d.valorItem ?? 0);
                const obs = (d.observacion ?? '').toString().trim();

                if (val >= min && val <= max && obs.length > 0) completados++;
                puntajeTotal += val;
              }
            }
            const todos = totalItems > 0 && completados === totalItems;

            this.progresoService.actualizarEstado({
              puntajeTotal,
              puntajeMaximo,
              porcentaje: todos ? 100 : (puntajeMaximo ? Math.round((puntajeTotal / puntajeMaximo) * 100) : 0),
              completados,
              totalItems
            });

            console.debug('[Progreso] totalItems=', totalItems, 'completados=', completados, 'todos=', todos);
          },
          error: (e) => console.error('Error items progreso:', e)
        });
      },
      error: (e) => console.error('Error calificación progreso:', e)
    });
  }

  onConceptoRecibido(concepto: string) {
    this.conceptoActual = concepto;
  }
  private norm(s: any): string {
    return (s ?? '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .trim();
  }
  get estadoProyectoEsModificado(): boolean {
    const estado = this.proyecto?.proyecto?.estadoProyecto;
    return this.norm(estado) === 'PROYECTO MODIFICADO';
  }
  private get conceptoJuradoActual(): string {
    return this.norm(this.miResumen?.conceptoFinal ?? '');
  }
  private recalcularPuedeEditar(): void {
    const esModificado = this.estadoProyectoEsModificado;
    const esAplazado = this.conceptoJuradoActual.includes('APLAZ');
    const esAprobado = this.conceptoJuradoActual.includes('APROB');

    const puedeEditarBackend = !!this.miResumen?.puedeEditar;

    this.puedeEditar = (esModificado && esAplazado && !esAprobado) || puedeEditarBackend;
    this.formBloqueado = !this.puedeEditar;
  }
  private cargarCronograma(idProyecto: number): void {
    this.proyectoService.obtenerCronogramaProyecto(idProyecto).subscribe({
      next: (dto: CronogramaPresupuestoDTo) => {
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
  actualizarProgreso(data: { completados: number, total: number, puntajeTotal: number }) {
    const puntajeMaximo = this.estado?.puntajeMaximo || 100;

    this.progresoService.actualizarEstado({
      completados: data.completados,
      totalItems: data.total,
      puntajeTotal: data.puntajeTotal,
      puntajeMaximo,
      porcentaje: Math.round((data.puntajeTotal / puntajeMaximo) * 100)
    });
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

        this.areasSeleccionadas = (ind.areasTrabajo || [])
          .map((a: any) => Number(a.idAreaTrabajo))
          .filter((n: number) => !Number.isNaN(n));

        this.ciclosVidaSeleccionado = (ind.ciclosVida || ind.ciclosVital || [])
          .map((c: any) => Number(c.idCicloVida ?? c.idCicloVital))
          .filter((n: number) => !Number.isNaN(n));

        this.gruposPoblacionalesSeleccionado = (ind.gruposProyecto || ind.gruposPoblacionales || [])
          .map((g: any) => Number(g.idGrupo))
          .filter((n: number) => !Number.isNaN(n));

        this.poblacionCondicionSeleccionado = (ind.poblacionesCondicion || ind.poblacionCondicion || [])
          .map((p: any) => Number(p.idPoblacion))
          .filter((n: number) => !Number.isNaN(n));
        this.cargandoIndicadores = false;
      },
      error: (e) => {
        console.error('Error indicadores =>', e);
        this.errorIndicadores = 'No fue posible cargar los indicadores.';
        this.cargandoIndicadores = false;
      }
    });
  }


  seleccionarTab(tab: string) {
    if (tab === 'resumen') {
      if (!this.estado || this.estado.completados < this.estado.totalItems) {
        alert('❌ Debes completar el formulario: asignar todos los puntajes y observaciones.');
        return;
      }
    }
    this.tabSeleccionado = tab;

    if (tab === 'info' && this.proyecto?.proyecto?.idProyecto) {
      this.cargarResultado(this.proyecto.proyecto.idProyecto);
    }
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
