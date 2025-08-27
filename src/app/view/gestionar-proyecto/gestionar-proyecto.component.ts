// @ts-ignore
import * as pdfMake from 'pdfmake/build/pdfmake';
// @ts-ignore
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

(pdfMake as any).vfs = (pdfFonts as any).vfs;
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AnexoProyecto } from 'src/app/model/AnexoProyecto.model';
import { GrupoInscrito } from 'src/app/model/InscripcionGrupo.model';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { Permisos } from 'src/app/model/Permisos.model';
import { ObjetivoEspecifico, ProyectoCompleto } from 'src/app/model/ProyectoCompleto.model';
import { AnexoProyectoService } from 'src/app/service/anexo-proyecto.service';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { PermisosService } from 'src/app/service/Permisos.service';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';
import { ProductoService } from 'src/app/service/Producto.service';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { UnidadMedidaService } from 'src/app/service/UnidadMedida.service';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActualizarProyectoCompleto, FuenteFinanciacionUpdate } from 'src/app/model/ActualizarProyecto.model';

type PestanaKey = 'infoGeneral' | 'descripcion' | 'cronograma' | 'presupuesto';


@Component({
  selector: 'app-gestionar-proyecto',
  templateUrl: './gestionar-proyecto.component.html',
  styleUrls: ['./gestionar-proyecto.component.css']
})
export class GestionarProyectoComponent implements OnInit {
  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  contadorObjetivos = 1;
  nuevoObjetivo = '';
  listaObjetivos: { id: number; texto: string }[] = [];
  isCollapsed: boolean[] = [false, false, false, false];

  convocatorias: ConvocatoriaCompleta[] = [];
  gruposFiltrados: GrupoInscrito[] = [];
  grupoSeleccionado: number | null = null;
  convocatoriaSeleccionada: number | null = null;
  grupoActual: GrupoInscrito | null = null;
  semestresPorDocumento: { [documento: string]: number } = {};
  productosFiltradoss: any[] = [];
  subPestanaActiva: string = 'infoGeneral';

  integrantesGrupo: {
    documento: string;
    nombreCompleto: string;
    vinculacion: string;
  }[] = [];

  combinacionesUnicas: {
    dependencia: string;
    facultad: string;
    programa: string;
  }[] = [];

  actividades = [
    {
      nombre: 'Actividad 1',
      semanas: new Array(16).fill(false)
    }
  ];

  areasTrabajo: any[] = [];
  ciclosVida: any[] = [];
  poblacionCondicion: any[] = [];
  gruposPoblacionales: any[] = [];

  areasSeleccionadas: number[] = [];
  ciclosSeleccionados: number[] = [];
  condicionesSeleccionadas: number[] = [];
  gruposSeleccionados: number[] = [];
  productos: any[] = [];
  busquedaProducto: string = '';
  productosSeleccionados: any[] = [];
  unidadesMedida: { id: number; nombre: string; descripcion: string; display: string }[] = [];
  mostrarBoton: boolean = false;
  fuentes: { entidad: string; valor: number | null }[] = [
    { entidad: '', valor: null }
  ];
  cronograma: {
    objetivoGeneral: string;
    objetivosEspecificos: {
      descripcion: string;
      metas: {
        descripcion: string;
        actividades: {
          descripcion: string;
          semanas: boolean[];
        }[];
      }[];
    }[];
  } = {
      objetivoGeneral: '',
      objetivosEspecificos: []
    };

  objetivoEspecificoTexto = '';
  fechaInicio!: string;
  fechaFin!: string;
  duracion!: number;
  nombreProyecto!: string;
  objetivoGeneral!: string;
  planteamientoProblema!: string;
  metodologia!: string;
  justificacion!: string;
  componenteInnovador!: string;
  poblacionDirigida!: string;
  resultadoAcciones!: string;
  contadorCaracteres: { [clave: string]: number } = {
    planteamientoProblema: 0,
    justificacion: 0,
    metodologia: 0,
    componenteInnovador: 0,
    resultadoAcciones: 0
  };
  semanasOcupadas: Set<number> = new Set();

  alerta = {
    visible: false,
    mensaje: '',
    tipo: 'info'
  };

  permisosUsuario: Permisos[] = [];
  primeraPestanaActiva: string = 'content1';;
  permisosCargados = false;

  pestanasHabilitadas: Record<PestanaKey, boolean> = {
    infoGeneral: true,
    descripcion: false,
    cronograma: false,
    presupuesto: false
  };
  private fuenteIds: number[] = [0];

  pestanas: PestanaKey[] = ['infoGeneral', 'descripcion', 'cronograma', 'presupuesto'];
  mostrarPrevisualizacion: boolean = false;
  datosPrevisualizados: any = null;
  coordinadorActual: {
    nombreCompleto: string;
    documento: string;
  } | null = null;
  idPresupuesto: number | null = null;

  dependencias: InformacionUsuario[] = [];
  liderCargado = false;

  correoCoordinador: string = '';
  telefonoCoordinador: string = '';
  fechaMinima: string = '';
  pdfSrc: SafeResourceUrl | null = null;
  objetivosEspecificos: string[] = [];
  esLider: boolean = false;
  tabEstablecidoManualmente: boolean = false;
  modoAplazado = false;
  idProyectoEdicion?: number;
  private _mapObjetivoDesc = new Map<number, string>();

  modoEdicion = false;
  cargandoProyecto = false;
  nombreGrupo: string = '';

  constructor(private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService,
    private grupoService: InscripcionGrupoService,
    private infoCoordinadorService: InfoCoordinadorService,
    private cdr: ChangeDetectorRef,
    private areaTrabajoService: AreaTrabajoService,
    private cicloVidaService: CicloVidaService,
    private poblacionCondicionService: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
    private productoService: ProductoService,
    private UnidadMedidaService: UnidadMedidaService,
    private proyectoService: ProyectoService,
    private permisosService: PermisosService,
    private anexoProyectoService: AnexoProyectoService,
    private router: Router,
    private route: ActivatedRoute,
    private usuarioService: UsuarioService,
    private sanitizer: DomSanitizer

  ) { }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const tab = params['tab'];

      this.permisosService.permisos$.subscribe((permisos) => {
        this.permisosUsuario = permisos;
        if (tab && this.tienePermisoSegunTab(tab)) {
          this.primeraPestanaActiva = tab;
          this.permisosCargados = true;
          this.tabEstablecidoManualmente = true;
        } else {
          this.establecerPestanaInicial();
        }
      });
      this.verificarSiEsLider();

    });

    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    this.cargarConvocatorias();
    this.cargarGruposAceptados();

    this.areaTrabajoService.obtenerAreasTrabajo().subscribe(data => this.areasTrabajo = data);
    this.cicloVidaService.obtenerCicloVida().subscribe(data => this.ciclosVida = data);
    this.poblacionCondicionService.obtenerPoblacion().subscribe(data => this.poblacionCondicion = data);
    this.poblacionGrupoService.obtenerPoblacionGrupo().subscribe(data => this.gruposPoblacionales = data);

    this.productoService.obtenerProducto().subscribe({
      next: (data) => {
        this.productos = data;
      },
      error: (err) => {
        console.error('❌ Error al cargar productos', err);
      }
    });
    this.UnidadMedidaService.obtenerUnidadMedida().subscribe({
      next: (unidades) => {
        this.unidadesMedida = unidades.map(u => ({
          id: u.idUnidadMedida,
          nombre: u.nombre,
          descripcion: u.descripcion,
          display: `${u.nombre} - ${u.descripcion}`
        }));
      },
      error: (error) => {
        console.error('❌ Error al cargar unidades de medida', error);
      }
    });
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = ('0' + (hoy.getMonth() + 1)).slice(-2);
    const dia = ('0' + hoy.getDate()).slice(-2);
    this.fechaMinima = `${anio}-${mes}-${dia}`;
    this.route.queryParams.subscribe(params => {
      const tab = params['tab'];
      const esAplazado = params['aplazado'] === '1';
      const idProyectoQP = Number(params['idProyecto'] || 0);

      if (tab && this.tienePermisoSegunTab(tab)) {
        this.primeraPestanaActiva = tab;
        this.permisosCargados = true;
        this.tabEstablecidoManualmente = true;
      } else {
        this.establecerPestanaInicial();
      }
      this.route.queryParams.subscribe(() => {
        const idQP = Number(this.route.snapshot.queryParamMap.get('idProyecto') || 0);
        const idParam = Number(this.route.snapshot.paramMap.get('id') || 0);
        const idDestino = idQP || idParam || 0;

        if (idDestino > 0) {
          this.modoEdicion = true;
          this.idProyectoEdicion = idDestino;
          this.cargarProyectoPorDocumentoYId(idDestino);
        }
      });
      if (esAplazado) {
        this.idProyectoEdicion = idProyectoQP || this.idProyectoEdicion;
        this.modoAplazado = true;

        this.pestanasHabilitadas.infoGeneral = true;
        this.pestanasHabilitadas.descripcion = true;
        this.pestanasHabilitadas.cronograma = true;
        this.pestanasHabilitadas.presupuesto = true;

        this.subPestanaActiva = 'infoGeneral';

        this.primeraPestanaActiva = 'content1';
      }
    });
  }
  private cargarProyectoPorDocumentoYId(idProyecto: number) {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible.');
      return;
    }

    this.cargandoProyecto = true;

    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: (data: any) => {
        const proyecto = (data?.proyectos || []).find((p: any) => Number(p.idProyecto) === Number(idProyecto));
        console.log(proyecto.idProyecto)

        if (!proyecto) {
          this.cargandoProyecto = false;
          this.mostrarAlerta('❌ Proyecto no encontrado para el usuario.', 'danger');
          return;
        }
        const internos = (data.participantesInternos || []);
        this.nombreGrupo = internos.find((i: { tituloGrupo: any; }) => !!i.tituloGrupo)?.tituloGrupo || 'Sin título';

        const tituloGrupo = internos.find((i: { tituloGrupo: any; }) => !!i.tituloGrupo)?.tituloGrupo || 'Grupo sin título';
        this.nombreGrupo = tituloGrupo;

        this.grupoActual = {
          titulo: tituloGrupo,
          idGrupo: internos.find((i: any) => !!i.idGrupo)?.idGrupo || 0,
          objetivos: [],
          areaTrabajo: '',
          fechaCreacion: '',
          internos: [],
          externos: [],
          estadoActual: '',
          observacion: ''
        };

        this.nombreProyecto = proyecto.nombreProyecto || '';
        this.fechaInicio = this.toYMD(proyecto.fechaInicio);
        this.fechaFin = this.toYMD(proyecto.fechaFin);

        this.duracion = Number(proyecto.duracion || 0);
        this.cronograma.objetivoGeneral = proyecto.objetivoGeneral || '';
        this.planteamientoProblema = proyecto.planteamientoProblema || '';
        this.justificacion = proyecto.justificacion || '';
        this.metodologia = proyecto.metodologia || '';
        this.componenteInnovador = proyecto.componenteInnovador || '';
        this.poblacionDirigida = proyecto.poblacionDirigida || '';
        this.resultadoAcciones = proyecto.resultadoAcciones ?? proyecto.resultadoAcciones3_1 ?? '';

        this.convocatoriaSeleccionada = proyecto.fk_IdConvocatoria ?? proyecto.idConvocatoria ?? null;
        this.grupoSeleccionado = proyecto.idGrupo ?? null;

        this.proyectoService.obtenerIndicadoresProyecto(idProyecto).subscribe({
          next: (indicadores: any) => {
            console.log(indicadores)
            this.areasSeleccionadas = (indicadores?.areasTrabajo || []).map((a: any) => a.idAreaTrabajo);
            this.ciclosSeleccionados = (indicadores?.ciclosVida || []).map((c: any) => c.idCicloVital);
            this.gruposSeleccionados = (indicadores?.gruposProyecto || []).map((g: any) => g.idGrupo);
            this.condicionesSeleccionadas = (indicadores?.poblacionesCondicion || []).map((p: any) => p.idPoblacion);

            const objs = (indicadores?.objetivosEspecificos || []);
            this._mapObjetivoDesc = new Map<number, string>(
              objs.map((o: any) => [Number(o.idObjetivoEspecifico), o.descripcion])
            );

            this.cronograma.objetivosEspecificos = objs.map((o: any) => ({
              idObjetivo: Number(o.idObjetivoEspecifico),
              descripcion: o.descripcion || '',
              metas: [] as any[]
            }));
          },
          error: (err) => console.error('❌ Error indicadores:', err)
        });

        this.proyectoService.obtenerCronogramaProyecto(idProyecto).subscribe({
          next: (dto: any) => {
            const prods = dto?.presupuestoProductos ?? [];

            const ids: number[] = Array.from(
              new Set<number>(
                prods
                  .map((p: any): number => Number(p.idPresupuesto))
                  .filter((x: number) => Number.isFinite(x) && x > 0)
              )
            );

            this.idPresupuesto = ids.length ? Math.max(...ids) : null;
            if (ids.length === 0) {
              this.idPresupuesto = null;
              console.warn('No llegó idPresupuesto en presupuestoProductos');
            } else if (ids.length === 1) {
              this.idPresupuesto = ids[0];
            } else {
              console.warn('⚠️ Múltiples idPresupuesto en la respuesta:', ids);
              this.idPresupuesto = Math.max(...ids);
            }

            this.fuentes = (dto?.fuentesFinanciacion ?? []).map((f: any) => ({
              idFuenteFinanciacion: f.idFuenteFinanciacion,
              entidad: f.entidad,
              valor: Number(f.valor ?? 0),
            }));
            const arr = dto?.fuentesFinanciacion ?? [];
            this.fuenteIds = arr.map((f: any) => Number(f.idFuenteFinanciacion) || 0);
            this.fuentes = arr.map((f: any) => ({
              entidad: f.entidad ?? '',
              valor: Number(f.valor ?? 0)
            }));

            if (this.fuentes.length === 0) {
              this.fuentes = [{ entidad: '', valor: null }];
              this.fuenteIds = [0];
            }
            const cron = dto?.cronograma;

            const objetivosMap = new Map<number, any>();
            (this.cronograma.objetivosEspecificos || []).forEach((o: any) => {
              objetivosMap.set(Number(o.idObjetivo), { ...o, metas: [] });
            });

            if (cron && Array.isArray(cron.objetivosEspecificos)) {
              cron.objetivosEspecificos.forEach((oc: any) => {
                const idObj = Number(oc.idObjetivoEspecifico ?? oc.id);
                if (!objetivosMap.has(idObj)) {
                  objetivosMap.set(idObj, {
                    idObjetivo: idObj,
                    descripcion: this._mapObjetivoDesc.get(idObj) || oc.descripcion || `Objetivo ${idObj}`,
                    metas: []
                  });
                }
                const objetivo = objetivosMap.get(idObj);

                (oc.metas || []).forEach((m: any) => {
                  const meta = {
                    idMeta: Number(m.idMeta ?? 0),
                    descripcion: m.descripcion || '',
                    actividades: (m.actividades || []).map((a: any) => ({
                      descripcion: a.descripcion || '',
                      semanas: this.periodosAsemanas((a.periodos || []).map((p: any) => p.idPeriodo))
                    }))
                  };
                  objetivo.metas.push(meta);
                });
              });

            } else if (Array.isArray(cron)) {
              const metasIndex = new Map<string, any>();
              const actsIndex = new Map<string, any>();

              cron.forEach((row: any) => {
                const idObj = Number(row.fK_IdObjetivo);
                const idMeta = Number(row.fK_IdMeta);
                const idAct = row.fK_IdActividad != null
                  ? Number(row.fK_IdActividad)
                  : this.hashActividad(row.actividadDescripcion);

                if (!objetivosMap.has(idObj)) {
                  objetivosMap.set(idObj, {
                    idObjetivo: idObj,
                    descripcion: this._mapObjetivoDesc.get(idObj) || `Objetivo ${idObj}`,
                    metas: []
                  });
                }
                const objetivo = objetivosMap.get(idObj);
                const metaKey = `${idObj}|${idMeta}`;
                if (!metasIndex.has(metaKey)) {
                  const meta = {
                    idMeta,
                    descripcion: row.metaDescripcion || `Meta ${idMeta}`,
                    actividades: [] as any[]
                  };
                  metasIndex.set(metaKey, meta);
                  objetivo.metas.push(meta);
                }
                const meta = metasIndex.get(metaKey);

                const actKey = `${idObj}|${idMeta}|${idAct}`;
                if (!actsIndex.has(actKey)) {
                  const actividad = {
                    idActividad: idAct,
                    descripcion: row.actividadDescripcion || '',
                    semanas: this.periodosAsemanas([row.idPeriodo])
                  };
                  actsIndex.set(actKey, actividad);
                  meta.actividades.push(actividad);
                } else {
                  const actividad = actsIndex.get(actKey);
                  const idxSemana = Number(row.idPeriodo) - 1;
                  if (idxSemana >= 0 && idxSemana < 16) {
                    actividad.semanas[idxSemana] = true;
                  }
                }
              });
            }

            this.cronograma.objetivosEspecificos = Array.from(objetivosMap.values());
            this.cronograma.objetivoGeneral = (dto?.cronograma?.objetivoGeneral ?? this.cronograma.objetivoGeneral) || '';

            this.productosSeleccionados = (dto?.presupuestoProductos || []).map((p: any) => ({
              idProducto: p.idProducto,
              nombre: p.nombre,
              idUnidadMedida: p.idUnidadMedida,
              cantidad: Number(p.cantidad || 0),
              valorUnitario: Number(p.valorUnitario || 0)
            }));
            this.fuentes = dto?.fuentesFinanciacion || [];

            this.recalcularSemanasOcupadas();
            this.mostrarObjetivosEnLista();

          },
          error: (err) => console.error('❌ Error cronograma:', err)
        });

        this.anexoProyectoService.obtenerAnexos(String(idProyecto)).subscribe({
          next: (anexos: any) => {
            const refs = anexos?.referencias ?? '';
            const txt = anexos?.anexosTexto ?? '';
            const refTA = document.getElementById('bibliografia') as HTMLTextAreaElement | null;
            const anexTA = document.getElementById('textoanexo') as HTMLTextAreaElement | null;
            if (refTA) refTA.value = refs;
            if (anexTA) anexTA.value = txt;
          },
          error: (err) => console.warn('⚠️ Sin anexos:', err)
        });

        const todos = [...(data.participantesInternos || []), ...(data.participantesExternos || [])];
        const vistos = new Set<string>();
        this.integrantesGrupo = todos
          .filter((i: any) => {
            const doc = String(i.documentoIdentidad);
            if (vistos.has(doc)) return false;
            vistos.add(doc);
            return true;
          })
          .map((i: any) => {
            const nombre = (i.nombreCompleto && i.nombreCompleto.trim().length > 0)
              ? i.nombreCompleto
              : `${i.nombres ?? ''} ${i.apellidos ?? ''}`.trim();

            return {
              documento: String(i.documentoIdentidad),
              nombreCompleto: nombre,
              vinculacion: i.tipoVinculacion || (i.esExterno ? 'Externo' : 'Interno')
            };
          });
        this.cargarDependencias();
        this.cargarSemestres();

        this.modoEdicion = true;
        this.pestanasHabilitadas = { infoGeneral: true, descripcion: true, cronograma: true, presupuesto: true };
        this.subPestanaActiva = 'infoGeneral';
        this.primeraPestanaActiva = 'content1';

        ['planteamientoProblema', 'justificacion', 'metodologia', 'componenteInnovador', 'resultadoAcciones']
          .forEach(c => this.contarCaracteres(c));


        this.cargandoProyecto = false;
        this.mostrarAlerta('Proyecto cargado para edición.', 'success');
      },
      error: (err) => {
        console.error('❌ Error al obtener proyectos del usuario:', err);
        this.cargandoProyecto = false;
        this.mostrarAlerta('No fue posible cargar los proyectos del usuario.', 'danger');
      }
    });

  }
  mostrarObjetivosEnLista(): void {
    const lista = document.getElementById("listaObjetivos");
    if (!lista) return;

    lista.innerHTML = '';

    this.cronograma.objetivosEspecificos.forEach((obj, index) => {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex align-items-center";
      li.innerHTML = `
      <div class="objetivo-item d-flex justify-content-between align-items-start w-100">
        <div class="flex-grow-1">
          <div class="fw-bold text-primary">Objetivo específico ${index + 1}</div>
          <div class="text-secondary small mt-1">${obj.descripcion}</div>
        </div>
        <button class="btn btn-link text-danger eliminar-btn p-0 ms-3" title="Eliminar">
          <i class="fas fa-trash-alt fa-lg"></i>
        </button>
      </div>
    `;
      const botonEliminar = li.querySelector(".eliminar-btn") as HTMLButtonElement;
      botonEliminar.addEventListener("click", () => {
        this.cronograma.objetivosEspecificos.splice(index, 1);
        lista.removeChild(li);
        this.reenumerarObjetivos();
      });
      lista.appendChild(li);
    });
  }

  private toYMD(v: string | null | undefined): string {
    if (!v) return '';
    const s = String(v);
    const t = s.indexOf('T');
    return t > 0 ? s.slice(0, t) : s;
  }

  private hashActividad(texto: string = ''): number {
    let h = 0;
    for (let i = 0; i < texto.length; i++) {
      h = ((h << 5) - h) + texto.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  private periodosAsemanas(periodos?: number[]): boolean[] {
    const semanas = new Array(16).fill(false);
    if (Array.isArray(periodos)) {
      periodos.forEach(n => {
        const idx = Number(n) - 1;
        if (idx >= 0 && idx < 16) semanas[idx] = true;
      });
    }
    return semanas;
  }

  onDecisionEdicion(e: { concepto: string; idProyecto: number }) {
    const concepto = (e.concepto || '').toUpperCase();
    this.idProyectoEdicion = e.idProyecto;

    if (concepto.includes('APLAZ')) {
      this.modoAplazado = true;
      this.pestanasHabilitadas.infoGeneral = true;
      this.pestanasHabilitadas.descripcion = true;
      this.pestanasHabilitadas.cronograma = true;
      this.pestanasHabilitadas.presupuesto = true;
      this.subPestanaActiva = 'infoGeneral';


    } else {
      this.modoAplazado = false;
      this.pestanasHabilitadas.infoGeneral = true;
      this.pestanasHabilitadas.descripcion = false;
      this.pestanasHabilitadas.cronograma = false;
      this.pestanasHabilitadas.presupuesto = false;
      this.subPestanaActiva = 'infoGeneral';
    }
  }
  get inputsDeshabilitados(): boolean {
    return !(this.modoEdicion || this.modoAplazado);
  }

  establecerPestanaInicial() {
    if (this.tabEstablecidoManualmente) {
      return;
    }

    if (this.esLider || this.tienePermiso(18)) {
      this.primeraPestanaActiva = 'content1';
    } else if (this.tienePermiso(27)) {
      this.primeraPestanaActiva = 'content2';
    } else if (this.tienePermiso(29)) {
      this.primeraPestanaActiva = 'content3';
    }
  }
  async cargarSemestres() {
    const internos = this.integrantesGrupo.filter(i => i.vinculacion !== 'Externo');
    const consultas = internos.map(i =>
      this.infoCoordinadorService.obtenerSemestre(i.documento).toPromise()
    );

    const resultados = await Promise.allSettled(consultas);

    internos.forEach((interno, index) => {
      const documento = interno.documento;
      const resultado = resultados[index];
      if (
        resultado.status === 'fulfilled' &&
        Array.isArray(resultado.value) &&
        resultado.value.length > 0
      ) {
        this.semestresPorDocumento[documento] = resultado.value[0].estp_semestreactual;
      }
    });
  }

  tienePermisoSegunTab(tab: string): boolean {
    switch (tab) {
      case 'content1': return this.tienePermiso(18) || this.esLider;
      case 'content2': return this.tienePermiso(27);
      case 'content3': return this.tienePermiso(29);
      default: return false;
    }
  }
  verificarSiEsLider(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) return;

    this.grupoService.obtenerHistorialGrupo(documento).subscribe({
      next: (grupos) => {
        const esLiderEnAlgunGrupo = grupos.some((grupo: any) =>
          grupo.internos?.some((i: any) => i.documento === documento && i.esLider)
        );

        this.esLider = esLiderEnAlgunGrupo;
      },
      error: (err) => {
        console.error('❌ Error al verificar si es líder:', err);
      }
    });
  }

  obtenerPermisosDesdeLogin(): Permisos[] {
    return JSON.parse(localStorage.getItem('permisos') || '[]');
  }

  dividirEnPares(lista: any[]): any[][] {
    const pares = [];
    for (let i = 0; i < lista.length; i += 2) {
      pares.push([lista[i], lista[i + 1]]);
    }
    return pares;
  }
  traducirPestana(p: PestanaKey): string {
    return {
      infoGeneral: 'Información General',
      descripcion: 'Descripción',
      cronograma: 'Cronograma',
      presupuesto: 'Presupuesto'
    }[p];
  }
  agregarObjetivo(): void {
    const input = document.getElementById("objetivoEspecifico") as HTMLInputElement;
    const lista = document.getElementById("listaObjetivos");

    if (input && lista && input.value.trim() !== "") {
      const textoObjetivo = input.value.trim();
      this.cronograma.objetivosEspecificos.push({
        descripcion: textoObjetivo,
        metas: []
      });
      const li = document.createElement("li");
      li.className = "list-group-item d-flex align-items-center";
      li.innerHTML = `
      <div class="objetivo-item d-flex justify-content-between align-items-start w-100">
        <div class="flex-grow-1">
          <div class="fw-bold text-primary">Objetivo específico ${this.contadorObjetivos}</div>
          <div class="text-secondary small mt-1">${textoObjetivo}</div>
        </div>
        <button class="btn btn-link text-danger eliminar-btn p-0 ms-3" title="Eliminar">
          <i class="fas fa-trash-alt fa-lg"></i>
        </button>
      </div>
    `;
      const botonEliminar = li.querySelector(".eliminar-btn") as HTMLButtonElement;
      botonEliminar.addEventListener("click", () => {
        this.cronograma.objetivosEspecificos =
          this.cronograma.objetivosEspecificos.filter(o => o.descripcion !== textoObjetivo);
        lista.removeChild(li);
        this.reenumerarObjetivos();
      });

      lista.appendChild(li);
      this.reenumerarObjetivos();
      input.value = "";
    }

  }
  reenumerarObjetivos(): void {
    const lista = document.getElementById("listaObjetivos");
    if (!lista) return;

    const items = Array.from(lista.children) as HTMLElement[];
    this.contadorObjetivos = 1;

    for (const li of items) {
      const numeroSpan = li.querySelector(".fw-bold.text-primary");
      if (numeroSpan) {
        numeroSpan.textContent = `Objetivo específico ${this.contadorObjetivos}`;
        this.contadorObjetivos++;
      }
    }
  }
  toggleAccordion(index: number): void {
    this.isCollapsed[index] = !this.isCollapsed[index];
  }

  cargarConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe({
      next: (data) => {
        const hoy = new Date();

        this.convocatorias = data.filter(c => {
          const inicio = new Date(c.fechaInicio);
          const cierre = new Date(c.fechaFin);
          return hoy >= inicio && hoy <= cierre;
        });
      },
      error: (error) => {
        console.error('Error al obtener convocatorias', error);
      }
    });
  }
  cargarGruposAceptados(): void {
    const documento = localStorage.getItem('documento');

    if (!documento) {
      console.error('❌ No se encontró el documento del usuario');
      return;
    }

    this.grupoService.obtenerHistorialGrupo(documento).subscribe({
      next: (grupos) => {
        const gruposPorId = new Map<number, GrupoInscrito[]>();

        grupos.forEach(grupo => {
          if (!gruposPorId.has(grupo.idGrupo)) {
            gruposPorId.set(grupo.idGrupo, []);
          }
          gruposPorId.get(grupo.idGrupo)!.push(grupo);
        });

        const gruposLiderYAceptado: GrupoInscrito[] = [];

        gruposPorId.forEach((historialGrupo, idGrupo) => {
          const grupoMasReciente = historialGrupo.reduce((a, b) =>
            new Date(a.fechaCreacion) > new Date(b.fechaCreacion) ? a : b
          );

          const lider = grupoMasReciente.internos.find(i => i.esLider);
          const esLider = lider?.documento === documento;
          const estado = grupoMasReciente.estadoActual?.toLowerCase() === 'aceptado';

          if (esLider && estado) {
            gruposLiderYAceptado.push(grupoMasReciente);
          }
        });

        this.gruposFiltrados = gruposLiderYAceptado;
      },
      error: (error) => {
        console.error('❌ Error al obtener historial de grupos', error);
      }
    });
  }
  onGrupoSeleccionado(): void {

    if (!this.grupoSeleccionado) {
      console.warn('⚠️ Debes seleccionar un grupo.');
      this.grupoActual = null;
      this.integrantesGrupo = [];
      return;
    }

    const grupo = this.gruposFiltrados.find(g => g.idGrupo === this.grupoSeleccionado);
    if (!grupo) {
      this.grupoActual = null;
      this.integrantesGrupo = [];
      return;
    }

    this.grupoActual = grupo;
    const lider = grupo.internos.find(i => i.esLider);
    if (lider) {
      this.coordinadorActual = {
        nombreCompleto: `${lider.nombres} ${lider.apellidos}`,
        documento: lider.documento
      };

      this.infoCoordinadorService.obtenerInfoCoordinador(lider.documento).subscribe({
        next: (datos) => {
          if (datos.length > 0) {
            this.correoCoordinador = datos[0].peng_emailinstitucional || 'No disponible';
            this.telefonoCoordinador = datos[0].pege_Telefono || 'No disponible';
          } else {
            this.correoCoordinador = 'No disponible';
            this.telefonoCoordinador = 'No disponible';
          }
        },
        error: () => {
          this.correoCoordinador = 'Error';
          this.telefonoCoordinador = 'Error';
        }
      });
    } else {
      this.coordinadorActual = null;
      this.correoCoordinador = 'No disponible';
      this.telefonoCoordinador = 'No disponible';
    }
    this.integrantesGrupo = [
      ...grupo.internos.map(i => ({
        documento: String(i.documento),
        nombreCompleto: `${i.nombres} ${i.apellidos}`,
        vinculacion: i.tipoVinculacion || 'Interno'
      })),
      ...(grupo.externos?.map(e => ({
        documento: String(e.documentoIdentidad),
        nombreCompleto: `${e.nombres} ${e.apellidos}`,
        vinculacion: 'Externo'
      })) ?? [])
    ];
    const estudiantes = this.integrantesGrupo.filter(i => i.vinculacion != 'Externo');
    estudiantes.forEach(estudiante => {
      this.infoCoordinadorService.obtenerSemestre(estudiante.documento).subscribe({
        next: (semestres) => {
          const semestre = semestres[0];
          if (semestre && semestre.documento) {
            this.semestresPorDocumento[String(semestre.documento)] = semestre.estp_semestreactual;
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          console.warn(`❌ No se encontró semestre para ${estudiante.documento}`, err);
        }
      });
    });
    this.combinacionesUnicas = [];
    const combinacionesSet = new Set<string>();

    grupo.internos.forEach(integrante => {
      const dependencia = 'N/D';
      const facultad = integrante.dependencia ?? 'N/D';
      const programa = integrante.programa ?? 'N/D';

      const clave = `${dependencia}|${facultad}|${programa}`;
      if (!combinacionesSet.has(clave)) {
        combinacionesSet.add(clave);
        this.combinacionesUnicas.push({ dependencia, facultad, programa });
      }
    });
  }
  obtenerSemestre(documento: string): number | string {
    return this.semestresPorDocumento[documento] ?? 'N/A';
  }

  Salir() {
    this.router.navigate(['/principal']);
  }
  toggleSeleccion(id: number, lista: number[]): void {
    const index = lista.indexOf(id);
    if (index >= 0) {
      lista.splice(index, 1);
    } else {
      lista.push(id);
    }
  }
  get productosFiltrados(): any[] {
    if (!this.busquedaProducto) return this.productos;
    return this.productos.filter(p =>
      p.nombre?.toLowerCase().includes(this.busquedaProducto.toLowerCase())
    );
  }
  filtrarProductos() {
    const query = this.busquedaProducto.toLowerCase();
    this.productosFiltradoss = this.productos.filter(p =>
      p.nombre.toLowerCase().includes(query)
    );
  }

  agregarProductoSeleccionado(producto: any) {
    this.productosSeleccionados.push({
      ...producto,
      cantidad: null,
      unidad: null,
      valorUnitario: null
    });
    this.busquedaProducto = '';
    this.productosFiltradoss = [];
  }
  get valorTotalProductos(): number {
    return this.productosSeleccionados.reduce((total, p) => {
      const cantidad = Number(p.cantidad) || 0;
      const valorUnitario = Number(p.valorUnitario) || 0;
      return total + cantidad * valorUnitario;
    }, 0);
  }

  eliminarProducto(index: number) {
    this.productosSeleccionados.splice(index, 1);
  }
  agregarFuente() {
    this.fuentes.push({ entidad: '', valor: null });
  }
  eliminarFuente(index: number) {
    if (this.fuentes.length > 1) {
      this.fuentes.splice(index, 1);
    }
  }
  calcularTotalFuentes(): number {
    return this.fuentes.reduce((total, f) => total + (f.valor || 0), 0);
  }
  agregarObjetivoEspecifico() {
    this.cronograma.objetivosEspecificos.push({
      descripcion: '',
      metas: [
        {
          descripcion: '',
          actividades: [
            {
              descripcion: '',
              semanas: new Array(16).fill(false)
            }
          ]
        }
      ]
    });
  }
  eliminarObjetivo(index: number) {
    this.cronograma.objetivosEspecificos.splice(index, 1);
  }
  agregarMeta(objetivo: any) {
    objetivo.metas.push({
      descripcion: '',
      actividades: [
        {
          descripcion: '',
          semanas: new Array(16).fill(false)
        }
      ]
    });
  }
  agregarActividad(meta: any) {
    meta.actividades.push({
      descripcion: '',
      semanas: new Array(16).fill(false)
    });
  }
  toggleSemanasHasta(actividad: any, index: number) {
    const yaActiva = actividad.semanas[index];
    for (let i = 0; i < actividad.semanas.length; i++) {
      if (yaActiva) {
        if (i >= index && actividad.semanas[i]) {
          actividad.semanas[i] = false;
        }
      } else {
        if (i <= index) {
          if (!this.semanasOcupadas.has(i)) {
            actividad.semanas[i] = true;
          }
        }
      }
    }
    this.recalcularSemanasOcupadas();
  }
  recalcularSemanasOcupadas() {
    const nuevasOcupadas = new Set<number>();
    for (const objetivo of this.cronograma.objetivosEspecificos) {
      for (const meta of objetivo.metas) {
        for (const actividad of meta.actividades) {
          actividad.semanas.forEach((seleccionada: boolean, index: number) => {
            if (seleccionada) {
              nuevasOcupadas.add(index);
            }
          });
        }
      }
    }
    this.semanasOcupadas = nuevasOcupadas;
  }
  guardarCronograma() {
    console.log(this.cronograma);
  }
  guardarProyecto() {
    if (this.modoEdicion) {
      this.actualizarProyecto();
      return;
    }

    const referencias = (document.getElementById('bibliografia') as HTMLTextAreaElement).value;
    const anexosTexto = (document.getElementById('textoanexo') as HTMLTextAreaElement).value;
    const inputArchivos = document.getElementById('archivoAnexos') as HTMLInputElement;
    const archivos = inputArchivos?.files ? Array.from(inputArchivos.files) : [];

    if (!this.validarCamposObligatorios()) {
      return;
    }
    if (!this.grupoActual || !this.grupoActual.titulo) {
      this.mostrarAlerta("⚠️ No se puede enviar el proyecto sin un grupo válido.");
      return;
    }
    if (!referencias.trim() && !anexosTexto.trim() && archivos.length === 0) {
      this.mostrarAlerta('❌ Debes completar los anexos antes de guardar el proyecto.', 'warning');
      return;
    }
    const documentosInternos = this.grupoActual?.internos?.map(i => String(i.documento)) ?? [];
    const documentosExternos = this.grupoActual?.externos?.map(e => String(e.documentoIdentidad)) ?? [];

    const proyecto: ProyectoCompleto = {
      nombreProyecto: this.nombreProyecto,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      duracion: this.duracion,
      objetivoGeneral: this.cronograma.objetivoGeneral,
      planteamientoProblema: this.planteamientoProblema,
      metodologia: this.metodologia,
      justificacion: this.justificacion,
      componenteInnovador: this.componenteInnovador,
      poblacionDirigida: this.poblacionDirigida,
      resultadoAcciones: this.resultadoAcciones,
      idConvocatoria: this.convocatoriaSeleccionada,
      idGrupo: this.grupoSeleccionado,
      areasTrabajo: this.areasSeleccionadas,
      ciclosVida: this.ciclosSeleccionados,
      condicionesPoblacion: this.condicionesSeleccionadas,
      gruposPoblacionales: this.gruposSeleccionados,
      objetivosEspecificos: this.mapearObjetivos(),
      productos: this.productosSeleccionados,
      fuentes: this.fuentes.map(f => ({
        entidad: f.entidad,
        valor: f.valor ?? 0
      })),
      documentosInternos: documentosInternos,
      documentosExternos: documentosExternos,
      nombreGrupo: this.grupoActual?.titulo
    };

    this.proyectoService.crearProyecto(proyecto).subscribe({
      next: (respuesta) => {
        this.mostrarAlerta(`✅ ${respuesta.mensaje}`, 'success');
        const idProyecto = respuesta.idProyecto;
        const referencias = (document.getElementById('bibliografia') as HTMLTextAreaElement).value;
        const anexosTexto = (document.getElementById('textoanexo') as HTMLTextAreaElement).value;
        const inputArchivos = document.getElementById('archivoAnexos') as HTMLInputElement;
        const archivos = inputArchivos?.files ? Array.from(inputArchivos.files) : [];

        const formData = new FormData();
        formData.append('IdProyecto', idProyecto.toString());
        formData.append('Referencias', referencias);
        formData.append('AnexosTexto', anexosTexto);

        archivos.forEach((archivo) => {
          formData.append('Archivos', archivo);
        });

        this.anexoProyectoService.guardarAnexos(formData).subscribe({
          next: (respuesta) => {
            this.mostrarAlerta(`✅ Proyecto y anexos guardados correctamente.`, 'success');
            this.resetearFormulario();
            this.actualizarVista();
          },
          error: (error) => {
            console.error("❌ Error al guardar anexos:", error);
            this.mostrarAlerta('⚠️ El proyecto fue creado, pero los anexos no se pudieron guardar', 'warning');
            this.resetearFormulario();
            this.actualizarVista();
          }
        });

      },
      error: (error) => {
        console.error("❌ Error al crear proyecto:", error);

        if (error.status === 400 && error.error?.errors) {
          for (let campo in error.error.errors) {
            this.mostrarAlerta('⚠️ Error de validación: revisa los campos obligatorios', 'warning');
          }
          this.mostrarAlerta('❌ Error inesperado al crear el proyecto', 'danger');
        }
      }
    });
  }
  actualizarProyecto() {
    const referencias = (document.getElementById('bibliografia') as HTMLTextAreaElement).value;
    const anexosTexto = (document.getElementById('textoanexo') as HTMLTextAreaElement).value;
    const inputArchivos = document.getElementById('archivoAnexos') as HTMLInputElement;
    const archivos = inputArchivos?.files ? Array.from(inputArchivos.files) : [];

    if (!this.validarCamposObligatorios()) return;

    const proyecto: ActualizarProyectoCompleto = {
      idProyecto: this.idProyectoEdicion!,
      nombreProyecto: this.nombreProyecto,
      fechaInicio: this.fechaInicio,
      fechaFin: this.fechaFin,
      duracion: this.duracion,
      objetivoGeneral: this.cronograma.objetivoGeneral,
      planteamientoProblema: this.planteamientoProblema,
      metodologia: this.metodologia,
      justificacion: this.justificacion,
      componenteInnovador: this.componenteInnovador,
      poblacionDirigida: this.poblacionDirigida,
      resultadoAcciones: this.resultadoAcciones,
      idConvocatoria: this.convocatoriaSeleccionada,
      idGrupo: this.grupoSeleccionado,
      idPresupuesto: this.idPresupuesto!,
      areasTrabajo: this.areasSeleccionadas,
      ciclosVida: this.ciclosSeleccionados,
      condicionesPoblacion: this.condicionesSeleccionadas,
      gruposPoblacionales: this.gruposSeleccionados,
      objetivosEspecificos: this.mapearObjetivos(),
      productos: this.productosSeleccionados,
      fuentes: this.fuentes.map((f, i) => ({
        idFuenteFinanciacion: this.fuenteIds[i] ?? 0,
        entidad: f.entidad?.trim() ?? '',
        valor: Number(f.valor ?? 0)
      }))
    };
    console.log(proyecto)
    this.proyectoService.actualizarProyecto(proyecto).subscribe({
      next: () => {
        const formData = new FormData();
        formData.append('IdProyecto', this.idProyectoEdicion!.toString());
        formData.append('Referencias', referencias);
        formData.append('AnexosTexto', anexosTexto);
        archivos.forEach((archivo) => formData.append('Archivos', archivo));

        this.anexoProyectoService.guardarAnexos(formData).subscribe({
          next: () => {
            this.mostrarAlerta(`✅ Proyecto actualizado correctamente`, 'success');
            setTimeout(() => {
              this.cerrarAlerta();
            }, 4000);
            this.resetearFormulario();
            this.actualizarVista();
          },
          error: () => {
            this.mostrarAlerta('⚠️ Proyecto actualizado, pero error al guardar anexos', 'warning');
            this.resetearFormulario();
            this.actualizarVista();
          }
        });
      },
      error: (err: any) => {
        console.error("❌ Error al actualizar proyecto:", err);
        console.log('Detalles de validación:', err?.error?.errors);

        this.mostrarAlerta('❌ No se pudo actualizar el proyecto', 'danger');
      }
    });
  }

  actualizarVista() {

    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/gestionar-proyecto']);
    });
  }

  resetearFormulario(): void {
    this.nombreProyecto = '';
    this.fechaInicio = '';
    this.fechaFin = '';
    this.duracion = 0;
    this.objetivoGeneral = '';
    this.planteamientoProblema = '';
    this.metodologia = '';
    this.justificacion = '';
    this.componenteInnovador = '';
    this.poblacionDirigida = '';
    this.resultadoAcciones = '';
    this.convocatoriaSeleccionada = null;
    this.grupoSeleccionado = null;
    this.grupoActual = null;
    this.areasSeleccionadas = [];
    this.ciclosSeleccionados = [];
    this.condicionesSeleccionadas = [];
    this.gruposSeleccionados = [];
    this.productosSeleccionados = [];
    this.fuentes = [{ entidad: '', valor: null }];
    this.semanasOcupadas = new Set();
    this.cronograma = {
      objetivoGeneral: '',
      objetivosEspecificos: []
    };
    this.contadorCaracteres = {
      planteamientoProblema: 0,
      justificacion: 0,
      metodologia: 0,
      componenteInnovador: 0,
      resultadoAcciones: 0
    };
    this.isCollapsed = [false, false, false, false];
  }
  validarCamposObligatorios(): boolean {
    const camposObligatorios = [
      { nombre: 'nombre del proyecto', valor: this.nombreProyecto },
      { nombre: 'duración', valor: this.duracion },
      { nombre: 'fecha de inicio', valor: this.fechaInicio },
      { nombre: 'fecha de finalización', valor: this.fechaFin },
      { nombre: 'planteamiento del problema', valor: this.planteamientoProblema },
      { nombre: 'justificación', valor: this.justificacion },
      { nombre: 'objetivo general', valor: this.cronograma.objetivoGeneral },
      { nombre: 'población dirigida', valor: this.poblacionDirigida },
      { nombre: 'metodología', valor: this.metodologia },
      { nombre: 'componente innovador', valor: this.componenteInnovador },
      { nombre: 'resultados esperados', valor: this.resultadoAcciones },
      ...(this.modoEdicion ? [] : [{ nombre: 'grupo', valor: this.grupoSeleccionado }])
    ];

    for (const campo of camposObligatorios) {
      if (!campo.valor || (typeof campo.valor === 'string' && campo.valor.trim() === '')) {
        this.mostrarAlerta(`⚠️ El campo "${campo.nombre}" es obligatorio.`);
        return false;
      }
    }
    for (const [i, f] of this.fuentes.entries()) {
      if (!f.entidad || f.valor === null || f.valor <= 0) {
        this.mostrarAlerta(`⚠️ La fuente de financiación ${i + 1} debe tener entidad y valor válido.`);
        return false;
      }
    }
    for (const [i, obj] of this.cronograma.objetivosEspecificos.entries()) {
      if (obj.metas.length === 0) {
        this.mostrarAlerta(`⚠️ El objetivo específico ${i + 1} debe tener al menos una meta.`);
        return false;
      }

      for (const [j, meta] of obj.metas.entries()) {
        if (meta.actividades.length === 0) {
          this.mostrarAlerta(`⚠️ La meta ${j + 1} del objetivo específico ${i + 1} debe tener al menos una actividad.`);
          return false;
        }

        for (const [k, act] of meta.actividades.entries()) {
          const tieneSemana = act.semanas.some(sem => sem);
          if (!tieneSemana) {
            this.mostrarAlerta(`⚠️ La actividad ${k + 1} de la meta ${j + 1} del objetivo específico ${i + 1} debe tener al menos una semana seleccionada.`);
            return false;
          }
        }
      }
    }
    if (this.areasSeleccionadas.length === 0) {
      this.mostrarAlerta("⚠️ Debes seleccionar al menos un área de trabajo.");
      return false;
    }
    if (this.ciclosSeleccionados.length === 0) {
      this.mostrarAlerta("⚠️ Debes seleccionar al menos un ciclo de vida.");
      return false;
    }
    if (this.condicionesSeleccionadas.length === 0) {
      this.mostrarAlerta("⚠️ Debes seleccionar al menos una condición poblacional.");
      return false;
    }
    if (this.gruposSeleccionados.length === 0) {
      this.mostrarAlerta("⚠️ Debes seleccionar al menos un grupo poblacional.");
      return false;
    }
    if (this.productosSeleccionados.length === 0) {
      this.mostrarAlerta("⚠️ Debes agregar al menos un producto al presupuesto.");
      return false;
    }

    for (const [i, p] of this.productosSeleccionados.entries()) {
      if (!p.cantidad || !p.valorUnitario || !p.idUnidadMedida) {
        this.mostrarAlerta(`⚠️ El producto ${i + 1} debe tener cantidad, unidad de medida y valor unitario.`);
        return false;
      }
    }
    return true;
  }

  private mapearObjetivos(): ObjetivoEspecifico[] {
    const resultado = this.cronograma.objetivosEspecificos.map(obj => ({
      descripcion: obj.descripcion,
      metas: obj.metas.map(meta => ({
        descripcion: meta.descripcion,
        actividades: meta.actividades.map(act => ({
          descripcion: act.descripcion,
          periodos: act.semanas
            .map((valor, index) => valor ? index + 1 : null)
            .filter(x => x !== null) as number[]
        }))
      }))
    }));
    return resultado;
  }

  contarCaracteres(campo: string): void {
    this.contadorCaracteres[campo] = (this as any)[campo]?.length || 0;
  }
  calcularFechaFin(): void {
    if (this.cargandoProyecto) return;
    if (this.fechaInicio && this.duracion) {
      const inicio = new Date(this.fechaInicio);
      const fin = new Date(inicio);
      fin.setMonth(fin.getMonth() + this.duracion);
      this.fechaFin = this.toYMD(fin.toISOString());
    }
  }

  mostrarAlerta(mensaje: string, tipo: 'success' | 'danger' | 'warning' | 'info' = 'info') {
    this.alerta.mensaje = mensaje;
    this.alerta.tipo = tipo;
    this.alerta.visible = true;

    setTimeout(() => {
      this.cerrarAlerta();
    }, 4000);
  }

  cerrarAlerta() {
    this.alerta.visible = false;
  }
  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }
  validarInfoGeneral() {
    if (!this.nombreProyecto || !this.duracion || !this.fechaInicio || !this.fechaFin || this.integrantesGrupo.length === 0) {
      this.mostrarAlerta("Complete todos los campos obligatorios de Información General");
      return;
    }
    this.pestanasHabilitadas.descripcion = true;
    this.subPestanaActiva = 'descripcion';
  }
  validarDescripcion() {
    if (
      !this.planteamientoProblema?.trim() ||
      !this.justificacion?.trim() ||
      !this.cronograma?.objetivoGeneral?.trim() ||
      !this.poblacionDirigida?.trim() ||
      !this.metodologia?.trim() ||
      !this.componenteInnovador?.trim() ||
      !this.resultadoAcciones?.trim()
    ) {
      this.mostrarAlerta("⚠️ Complete todos los campos de la Descripción.");
      return;
    }


    if (this.areasSeleccionadas.length === 0 || this.ciclosSeleccionados.length === 0 ||
      this.condicionesSeleccionadas.length === 0 || this.gruposSeleccionados.length === 0) {
      this.mostrarAlerta("⚠️ Seleccione al menos un valor en cada categoría de población/cobertura.");
      return;
    }

    if (this.cronograma.objetivosEspecificos.length === 0) {
      this.mostrarAlerta("⚠️ Agregue al menos un objetivo específico.");
      return;
    }

    this.pestanasHabilitadas.cronograma = true;
    this.subPestanaActiva = 'cronograma';
  }

  validarCronograma() {
    for (const [i, obj] of this.cronograma.objetivosEspecificos.entries()) {
      if (obj.metas.length === 0) {
        this.mostrarAlerta(`⚠️ El objetivo específico ${i + 1} debe tener al menos una meta.`);
        return;
      }

      for (const [j, meta] of obj.metas.entries()) {
        if (meta.actividades.length === 0) {
          this.mostrarAlerta(`⚠️ La meta ${j + 1} del objetivo ${i + 1} debe tener al menos una actividad.`);
          return;
        }

        for (const [k, act] of meta.actividades.entries()) {
          if (!act.descripcion.trim()) {
            this.mostrarAlerta(`⚠️ La actividad ${k + 1} de la meta ${j + 1} no tiene descripción.`);
            return;
          }

          const tieneSemana = act.semanas.some(sem => sem);
          if (!tieneSemana) {
            this.mostrarAlerta(`⚠️ La actividad ${k + 1} de la meta ${j + 1} no tiene semanas seleccionadas.`);
            return;
          }
        }
      }
    }

    this.pestanasHabilitadas.presupuesto = true;
    this.subPestanaActiva = 'presupuesto';
  }

  chunkArray(array: any[], size: number): any[][] {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
      const chunk = array.slice(i, i + size);
      while (chunk.length < size) {
        chunk.push({ nombre: '', id: -1 });
      }
      result.push(chunk);
    }
    return result;
  }

  async cargarDependencias() {
    const internos = this.integrantesGrupo.filter(i => i.vinculacion !== 'Externo');

    let respuestasRecibidas = 0;
    const total = internos.length;

    this.dependencias = [];
    this.combinacionesUnicas = [];

    internos.forEach(i => {
      this.usuarioService.InformacionUsuario(i.documento).subscribe({
        next: (info) => {
          respuestasRecibidas++;

          if (info && info.length > 0) {
            const yaExiste = this.dependencias.some(d =>
              d.dependencia === info[0].dependencia &&
              d.programa === info[0].programa
            );

            if (!yaExiste) {
              this.dependencias.push(info[0]);
            }
          }

          if (respuestasRecibidas === total) {
            const unicas: {
              dependencia: string;
              facultad: string;
              programa: string;
            }[] = [];

            this.dependencias.forEach(dep => {
              const yaExiste = unicas.some(u =>
                u.dependencia === dep.dependencia &&
                u.programa === dep.programa
              );

              if (!yaExiste) {
                const tienePrograma = dep.programa && dep.programa.trim().length > 0;

                unicas.push({
                  dependencia: tienePrograma ? '' : dep.dependencia,
                  facultad: tienePrograma ? dep.dependencia : '',
                  programa: tienePrograma ? dep.programa : ''
                });
              }
            });

            this.combinacionesUnicas = unicas;
          }
        },
        error: (err) => {
          respuestasRecibidas++;
          console.error('Error consultando información de', i.documento, err);

          if (respuestasRecibidas === total) {
            const unicas: {
              dependencia: string;
              facultad: string;
              programa: string;
            }[] = [];

            this.dependencias.forEach(dep => {
              const yaExiste = unicas.some(u =>
                u.dependencia === dep.dependencia &&
                u.programa === dep.programa
              );

              if (!yaExiste) {
                const tienePrograma = dep.programa && dep.programa.trim().length > 0;

                unicas.push({
                  dependencia: tienePrograma ? '' : dep.dependencia,
                  facultad: tienePrograma ? dep.dependencia : '',
                  programa: tienePrograma ? dep.programa : ''
                });
              }
            });

            this.combinacionesUnicas = unicas;
          }
        }
      });
    });
  }
  async generarPrevisualizacionPDF() {
    const logoAmazonia = await this.convertImageToBase64();
    await this.cargarDependencias();
    const areasTrabajoPDF = this.areasTrabajo.map(a => ({ ...a, id: a.idAreaTrabajo }));
    const ciclosVidaPDF = this.ciclosVida.map(c => ({ ...c, id: c.idCicloVida }));
    const condicionesPDF = this.poblacionCondicion.map(p => ({ ...p, id: p.idPoblacion }));
    const gruposPDF = this.gruposPoblacionales.map(g => ({ ...g, id: g.idGrupo }));

    const buildIntegrantesTable = () => {
      const body = [
        ['Nombre Completo', 'Cédula', 'Vinculación', 'Semestre']
      ];
      this.integrantesGrupo.forEach(int => {
        const doc = String(int.documento);
        const semestre = this.semestresPorDocumento[doc] ?? 'N/A';
        body.push([
          int.nombreCompleto ?? 'N/D',
          int.documento ?? 'N/D',
          int.vinculacion ?? 'N/D',
          semestre?.toString() ?? 'N/D'
        ]);
      });
      return body;
    };

    const buildProductosTable = () => {
      const body = [
        [
          { text: 'Detalle', bold: true },
          { text: 'Cantidad', bold: true },
          { text: 'Unidad', bold: true },
          { text: 'Valor Unitario', bold: true },
          { text: 'Valor Total', bold: true }
        ]
      ];

      let totalGeneral = 0;

      this.productosSeleccionados.forEach(p => {
        const unidad = this.unidadesMedida.find(u => u.id === p.idUnidadMedida)?.display || '';
        const total = p.cantidad * p.valorUnitario;
        totalGeneral += total;

        body.push([
          p.nombre,
          p.cantidad,
          unidad,
          `$${p.valorUnitario.toLocaleString()}`,
          `$${total.toLocaleString()}`
        ]);
      });

      body.push([
        { text: 'TOTAL', bold: true, alignment: 'right', colSpan: 4 } as any, '', '', '',
        { text: `$${totalGeneral.toLocaleString()}`, bold: true }
      ]);
      return body;
    };
    const buildFuentesTable = () => {
      const body = [
        [
          { text: 'Entidad o Dependencia', bold: true },
          { text: 'Valor', bold: true, alignment: 'right' }
        ]
      ];

      this.fuentes.forEach(f => {
        body.push([
          { text: f.entidad, bold: false },
          { text: `$${Number(f.valor).toLocaleString()}`, alignment: 'right', bold: false }
        ]);
      });

      const total = this.fuentes.reduce((sum, f) => sum + Number(f.valor), 0);

      body.push([
        { text: 'TOTAL', bold: true },
        { text: `$${total.toLocaleString()}`, bold: true, alignment: 'right' }
      ]);

      return body;
    };
    function limpiarCeldasVacias(doc: any): any {
      const limpiar = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(limpiar);
        } else if (typeof obj === 'object' && obj !== null) {
          if (Object.keys(obj).length === 0) {
            return { text: '' };
          }
          const nuevo: any = {};
          for (const key in obj) {
            nuevo[key] = limpiar(obj[key]);
          }
          return nuevo;
        } else {
          return obj;
        }
      };

      return limpiar(doc);
    }

    const buildCronogramaTable = () => {
      const header1 = [
        { text: 'CONCEPTO', colSpan: 3, alignment: 'center', bold: true, fillColor: '#f2f2f2', border: [true, true, true, true] }, {}, {},
        { text: 'PERIODO 1', colSpan: 4, alignment: 'center', bold: true, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
        { text: 'PERIODO 2', colSpan: 4, alignment: 'center', bold: true, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
        { text: 'PERIODO 3', colSpan: 4, alignment: 'center', bold: true, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {},
        { text: 'PERIODO 4', colSpan: 4, alignment: 'center', bold: true, fillColor: '#d9d9d9', border: [true, true, true, true] }, {}, {}, {}
      ];

      const header2 = [
        {}, {}, {},
        ...Array(16).fill({ text: '', border: [true, true, true, true] })
      ];

      const body: any[] = [
        [
          {
            text: '3. CRONOGRAMA DE ACTIVIDADES',
            colSpan: 19,
            alignment: 'center',
            bold: true,
            fontSize: 9,
            margin: [0, 4, 0, 2],
            border: [true, true, true, true],
            fillColor: '#ffffff'
          },
          ...Array(18).fill({})
        ],
        header1
      ];
      body.push([
        { text: `Objetivo general: ${this.cronograma.objetivoGeneral || ''}`, fontSize: 7, colSpan: 3, bold: true, margin: [2, 2, 0, 2], border: [true, true, true, true] }, {}, {},
        ...Array(16).fill({ text: '', border: [true, true, true, true] })
      ]);

      this.cronograma.objetivosEspecificos.forEach((obj, i) => {
        body.push([
          { text: `Objetivo específico ${i + 1}: ${obj.descripcion || ''}`, colSpan: 3, fontSize: 7, margin: [3, 2, 0, 2], border: [true, true, true, true] }, {}, {},
          ...Array(16).fill({ text: '', border: [true, true, true, true] })
        ]);

        obj.metas.forEach((meta, j) => {
          body.push([
            { text: `Meta ${j + 1}: ${meta.descripcion || ''}`, colSpan: 3, margin: [6, 2, 0, 2], fontSize: 7, border: [true, true, true, true] }, {}, {},
            ...Array(16).fill({ text: '', border: [true, true, true, true] })
          ]);

          meta.actividades.forEach((act, k) => {
            const fila = [
              { text: '', border: [true, true, false, true] },
              { text: '', border: [false, true, false, true] },
              { text: `Actividad ${k + 1}: ${act.descripcion || ''}`, fontSize: 7, margin: [8, 2, 0, 2], border: [false, true, true, true] },
              ...act.semanas.map((s: boolean) => ({
                text: s ? 'X' : '',
                alignment: 'center',
                border: [true, true, true, true]
              }))
            ];
            body.push(fila);
          });
        });
      });

      return body;
    };
    const fechaPresentacion = new Date().toLocaleDateString('es-CO');
    const docDefinition = {
      content: [
        {
          table: {
            widths: ['auto', '*', 'auto', 'auto'],
            body: [
              [
                {
                  image: logoAmazonia,
                  width: 70,
                  rowSpan: 2,
                  alignment: 'center',
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                },
                {
                  text: 'FORMATO PRESENTACIÓN DE PROYECTOS DE EXTENSIÓN Y/O PROYECCIÓN SOCIAL',
                  colSpan: 3,
                  alignment: 'center',
                  bold: true,
                  fontSize: 10,
                  border: [true, true, true, true]
                }, {}, {}
              ],
              [
                {
                  text: 'CÓDIGO:\nFO-M-EP-01-01',
                  alignment: 'center',
                  fontSize: 9,
                  border: [true, true, true, true]
                },
                {
                  text: 'VERSIÓN:\n2',
                  alignment: 'center',
                  fontSize: 9,
                  border: [true, true, true, true]
                },
                {
                  text: 'FECHA:\n2016-02-02',
                  alignment: 'center',
                  fontSize: 9,
                  border: [true, true, true, true]
                },
                {
                  text: 'PÁGINA:\n1 de 3',
                  alignment: 'center',
                  fontSize: 9,
                  border: [true, true, true, true]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          }
        },
        {
          table: {
            widths: ['50%', '50%'],
            body: [
              [
                { text: '1. INFORMACIÓN GENERAL', bold: true, alignment: 'center', colSpan: 2, border: [true, true, true, true], margin: [0, 5, 0, 5] },
                {}
              ],
              [
                { text: `1.1 Fecha de presentación: ${fechaPresentacion ?? 'N/D'}`, colSpan: 2, bold: true, border: [true, true, true, true] },
                {}
              ],
              [
                { text: `1.2 Nombre del proyecto: ${this.nombreProyecto ?? 'N/D'}`, colSpan: 2, bold: true, border: [true, true, true, true] },
                {}
              ],
              [
                { text: `1.3 Nombre del Grupo de Extensión: ${this.grupoActual?.titulo ?? 'N/D'}`, colSpan: 2, bold: true, border: [true, true, true, true] },
                {}
              ],
              [
                {
                  text:
                    '1.4 Coordinador (s):\n' +
                    `1.4.1 Nombres y apellidos: ${this.coordinadorActual?.nombreCompleto ?? 'N/D'}\n` +
                    `1.4.2 Núm. de Cédula: ${this.coordinadorActual?.documento ?? 'N/D'}\n` +
                    `1.4.3 Teléfono de contacto: ${this.telefonoCoordinador ?? 'N/D'}\n` +
                    `1.4.4 Correo Electrónico: ${this.correoCoordinador ?? 'N/D'}`,
                  colSpan: 2,
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                },
                {}
              ]
            ]
          },
          margin: [0, 10, 0, 0],
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          }
        },

        {
          table: {
            widths: ['100%'],
            body: [
              [
                {
                  text: '1.5 Integrantes',
                  bold: true,
                  border: [true, true, true, true],
                  margin: [5, 5, 0, 5]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          }
        },
        {
          table: {
            widths: ['*', '*', '*', '*'],
            body: buildIntegrantesTable()
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1
          },
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['*', '*', '*'],
            body: [
              [
                {
                  text: '1.6 Facultad, Programa, departamento o unidad de apoyo responsable:',
                  bold: true,
                  colSpan: 3,
                  border: [true, true, true, true]
                },
                {}, {}
              ],
              [
                { text: 'Dependencia', bold: true, border: [true, true, true, true] },
                { text: 'Facultad', bold: true, border: [true, true, true, true] },
                { text: 'Programa Académico', bold: true, border: [true, true, true, true] }
              ],
              ...this.dependencias.map(dep => {
                const tienePrograma = !!dep.programa && dep.programa !== 'N/D';
                return [
                  { text: !tienePrograma ? (dep.dependencia ?? 'N/D') : 'N/D', border: [true, true, true, true] },
                  { text: tienePrograma ? (dep.dependencia ?? 'N/D') : 'N/D', border: [true, true, true, true] },
                  { text: tienePrograma ? (dep.programa ?? 'N/D') : 'N/D', border: [true, true, true, true] }
                ];
              })
            ]
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          },
          margin: [0, 0, 0, 10]
        },
        {
          table: {
            widths: ['50%', '50%'],
            body: [
              [
                {
                  text: '1.7 Duración:',
                  bold: true,
                  colSpan: 2,
                  border: [true, true, true, true]
                },
                {
                  text: '',
                  border: [true, true, true, true]
                }
              ],
              [
                {
                  text: '1.7.1 Fecha de inicio:',
                  bold: true,
                  border: [true, true, true, true]
                },
                {
                  text: this.fechaInicio ?? 'N/D',
                  border: [true, true, true, true]
                }
              ],
              [
                {
                  text: '1.7.2 Fecha de culminación:',
                  bold: true,
                  border: [true, true, true, true]
                },
                {
                  text: this.fechaFin ?? 'N/D',
                  border: [true, true, true, true]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          }
        },
        '\n',
        {
          table: {
            widths: ['100%'],
            body: [
              [
                {
                  text: '2.  DESCRIPCIÓN',
                  bold: true,
                  alignment: 'center',
                  border: [true, true, true, true],
                  margin: [0, 5, 0, 5]
                }
              ],
              [
                {
                  text: `2.1 Planteamiento del problema (Máximo una cuartilla):\n${this.planteamientoProblema ?? 'N/D'}`,
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                }
              ],
              [
                {
                  text: `2.2 Justificación (Máximo una cuartilla):\n${this.justificacion ?? 'N/D'}`,
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                }
              ],
              [
                {
                  text:
                    `2.3 Objetivos\n` +
                    `   2.3.1 general:\n      ${this.cronograma.objetivoGeneral ?? 'N/D'}\n\n` +
                    `   2.3.2 específicos:\n${this.cronograma.objetivosEspecificos?.length > 0
                      ? this.cronograma.objetivosEspecificos.map((o, i) => `      ${i + 1}. ${o.descripcion}`).join('\n')
                      : '      No definidos'
                    }`,
                  border: [true, true, true, true],
                  margin: [3, 3, 3, 3]
                }
              ],
              [
                {
                  text: `2.5 Población Dirigida:\n${this.poblacionDirigida ?? 'N/D'}`,
                  border: [true, true, true, true],
                  margin: [3, 3, 3, 3]
                }
              ],
              [
                {
                  text: '2.5 Indicadores de cobertura:',
                  bold: true,
                  border: [true, true, true, true],
                  margin: [3, 3, 3, 3]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        {
          table: {
            widths: ['*', 20, '*', 20],
            body: [
              [
                { text: 'Áreas de trabajo (Seleccione con una X)', colSpan: 4, bold: true, border: [true, true, true, true], margin: [5, 4, 0, 4] }, {}, {}, {}
              ],
              ...this.chunkArray(areasTrabajoPDF, 2).map(par => {
                if (par.length === 1) par.push({ nombre: '', id: -1 });
                return [
                  { text: par[0].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.areasSeleccionadas.includes(par[0].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  },
                  { text: par[1].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.areasSeleccionadas.includes(par[1].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  }
                ];
              })
            ]
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5
          }
        },
        {
          table: {
            widths: ['*', 20, '*', 20],
            body: [
              [
                { text: 'Población por ciclo vital (Seleccione con una X)', colSpan: 4, bold: true, border: [true, true, true, true], margin: [5, 4, 0, 4] }, {}, {}, {}
              ],
              ...this.chunkArray(ciclosVidaPDF, 2).map(par => {
                if (par.length === 1) par.push({ nombre: '', id: -1 });
                return [
                  { text: par[0].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.ciclosSeleccionados.includes(par[0].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  },
                  { text: par[1].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.ciclosSeleccionados.includes(par[1].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  }
                ];
              })
            ]
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5
          }
        },
        {
          table: {
            widths: ['*', 20, '*', 20],
            body: [
              [
                { text: 'Población por condición (Seleccione con una X)', colSpan: 4, bold: true, border: [true, true, true, true], margin: [5, 4, 0, 4] }, {}, {}, {}
              ],
              ...this.chunkArray(condicionesPDF, 2).map(par => {
                if (par.length === 1) par.push({ nombre: '', id: -1 });
                return [
                  { text: par[0].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.condicionesSeleccionadas.includes(par[0].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  },
                  { text: par[1].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.condicionesSeleccionadas.includes(par[1].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  }
                ];
              })
            ]
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5
          }
        },
        {
          table: {
            widths: ['*', 20, '*', 20],
            body: [
              [
                { text: 'Grupos poblacionales (Seleccione con una X)', colSpan: 4, bold: true, border: [true, true, true, true], margin: [5, 4, 0, 4] }, {}, {}, {}
              ],
              ...this.chunkArray(gruposPDF, 2).map(par => {
                if (par.length === 1) par.push({ nombre: '', id: -1 });
                return [
                  { text: par[0].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.gruposSeleccionados.includes(par[0].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  },
                  { text: par[1].nombre, border: [true, true, true, true], margin: [3, 2, 3, 2] },
                  {
                    text: this.gruposSeleccionados.includes(par[1].id) ? 'X' : '',
                    alignment: 'center',
                    border: [true, true, true, true],
                    margin: [0, 6, 0, 6]
                  }
                ];
              })
            ]
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5
          }
        },
        {
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: `2.6 Metodología:\n${this.metodologia || ''}`,
                  bold: false,
                  margin: [3, 6, 3, 2],
                  border: [true, true, true, true]
                }
              ],
              [
                {
                  text: `2.7 Componente Innovador:\n${this.componenteInnovador || ''}`,
                  bold: false,
                  margin: [3, 6, 3, 2],
                  border: [true, true, true, true]
                }
              ],
              [
                {
                  text: `2.8 Resultados esperados:\n${this.resultadoAcciones || ''}`,
                  bold: false,
                  margin: [3, 6, 3, 2],
                  border: [true, true, true, true]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        {
          text: ' ',
          margin: [0, 10]
        },
        {
          table: {
            headerRows: 2,
            widths: [15, 15, 100, ...Array(16).fill(13)],
            body: buildCronogramaTable()
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 4,
            paddingBottom: () => 4,
            paddingLeft: () => 4,
            paddingRight: () => 4
          }
        },
        {
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: '4. PRESUPUESTO',
                  bold: true,
                  alignment: 'center',
                  border: [true, true, true, true],
                  margin: [0, 4, 0, 4]
                }
              ]
            ]
          },
        },
        {
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: '4.1 Costo del programa, proyecto o actividad.',
                  bold: true,
                  border: [true, true, true, true],
                  margin: [3, 4, 0, 4]
                }
              ]
            ]
          },
        },
        {
          table: {
            widths: ['*', 50, '*', '*', '*'],
            body: buildProductosTable()
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 4,
            paddingBottom: () => 4,
            paddingLeft: () => 4,
            paddingRight: () => 4
          }
        },
        {
          table: {
            widths: ['*'],
            body: [
              [
                {
                  text: '5. FUENTES DE FINANCIAMIENTO',
                  bold: true,
                  alignment: 'center',
                  border: [true, true, true, true],
                  margin: [0, 4, 0, 4]
                }
              ]
            ]
          },
        },
        {
          table: {
            widths: ['*', '*'],
            body: buildFuentesTable()
          },
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 1,
            hLineColor: () => 'black',
            vLineColor: () => 'black',
            paddingTop: () => 5,
            paddingBottom: () => 5,
            paddingLeft: () => 5,
            paddingRight: () => 5
          }
        },
        '\n',

        { text: '6. ANEXOS', style: 'section' },
        { text: `Referencias: ${(document.getElementById('bibliografia') as HTMLTextAreaElement)?.value || ''}` },
        { text: `Texto Anexos: ${(document.getElementById('textoanexo') as HTMLTextAreaElement)?.value || ''}` },
        '\n'
      ],
      styles: {
        header: { fontSize: 16, bold: true, alignment: 'center', margin: [0, 0, 0, 15] },
        section: { fontSize: 13, bold: true, margin: [0, 10, 0, 5] },
        subsection: { fontSize: 12, bold: true, margin: [0, 8, 0, 4] }
      },
      defaultStyle: {
        fontSize: 10
      }
    };
    const docLimpio = limpiarCeldasVacias(docDefinition);

    (pdfMake as any).createPdf(docLimpio).getBlob((blob: Blob) => {
      const url = URL.createObjectURL(blob);
      this.pdfSrc = this.sanitizer.bypassSecurityTrustResourceUrl(url);
      this.mostrarPrevisualizacion = true;
    });

  }
  convertImageToBase64(): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.src = 'assets/Imagenes/Universidad-de-la-amazonia.png';

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);

        const dataURL = canvas.toDataURL('image/png');
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject(error);
      };
    });
  }
  cerrarModal() {
    this.mostrarPrevisualizacion = false;
    this.pdfSrc = null;
  }

}
