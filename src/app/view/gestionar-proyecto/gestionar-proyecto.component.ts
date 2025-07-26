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
  pestanas: PestanaKey[] = ['infoGeneral', 'descripcion', 'cronograma', 'presupuesto'];
  mostrarPrevisualizacion: boolean = false;
  datosPrevisualizados: any = null;
  coordinadorActual: {
    nombreCompleto: string;
    documento: string;
  } | null = null;
  dependencias: InformacionUsuario[] = [];

  correoCoordinador: string = '';
  telefonoCoordinador: string = '';
  fechaMinima: string = '';
  pdfSrc: SafeResourceUrl | null = null;
  objetivosEspecificos: string[] = [];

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

    this.permisosService.permisos$.subscribe((permisos) => {
      this.permisosUsuario = permisos;
      if (this.tienePermiso(18)) {
        this.primeraPestanaActiva = 'content1';
      } else if (this.tienePermiso(27)) {
        this.primeraPestanaActiva = 'content2';
      } else if (this.tienePermiso(29)) {
        this.primeraPestanaActiva = 'content3';
      }
      this.permisosCargados = true;
    });
    this.route.queryParams.subscribe(params => {
      const tabParam = params['tab'];
      if (tabParam === 'proyectos') {
        this.primeraPestanaActiva = 'content2';
      }
    });
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = ('0' + (hoy.getMonth() + 1)).slice(-2);
    const dia = ('0' + hoy.getDate()).slice(-2);
    this.fechaMinima = `${anio}-${mes}-${dia}`;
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
      { nombre: 'grupo', valor: this.grupoSeleccionado }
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
    if (this.fechaInicio && this.duracion) {
      const inicio = new Date(this.fechaInicio);
      const fin = new Date(inicio);
      fin.setMonth(fin.getMonth() + this.duracion);
      this.fechaFin = fin.toISOString().split('T')[0];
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
    const consultas = internos.map(i =>
      this.usuarioService.InformacionUsuario(i.documento).toPromise()
    );

    const resultados = await Promise.allSettled(consultas);

    resultados.forEach(res => {
      if (res.status === 'fulfilled' && Array.isArray(res.value) && res.value.length > 0) {
        const info = res.value[0];
        const yaExiste = this.dependencias.some(d =>
          d.dependencia === info.dependencia &&
          d.programa === info.programa
        );
        if (!yaExiste) {
          this.dependencias.push(info);
        }
      }
    });
  }

  async generarPrevisualizacionPDF() {
    const logoAmazonia = await this.convertImageToBase64();
    await this.cargarDependencias();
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
        ['Nombre', 'Cantidad', 'Unidad', 'Valor Unitario', 'Total']
      ];
      this.productosSeleccionados.forEach(p => {
        const unidad = this.unidadesMedida.find(u => u.id === p.idUnidadMedida)?.display || '';
        body.push([
          p.nombre,
          p.cantidad,
          unidad,
          `$${p.valorUnitario}`,
          `$${p.cantidad * p.valorUnitario}`
        ]);
      });
      return body;
    };
    function construirChecklist(lista: any[], seleccionados: number[]): string {
      return lista
        .map(item => `${seleccionados.includes(item.id) ? '✓' : '☐'} ${item.nombre}`)
        .join('\n');
    }
    const buildFuentesTable = () => {
      const body = [['Entidad o Dependencia', 'Valor']];
      this.fuentes.forEach(f => {
        body.push([f.entidad, `$${f.valor}`]);
      });
      return body;
    };
    const buildCronogramaTable = () => {
      const body = [['Objetivo', 'Meta', 'Actividad', ...Array.from({ length: 16 }, (_, i) => `S${i + 1}`)]];
      this.cronograma.objetivosEspecificos.forEach((obj, i) => {
        obj.metas.forEach((meta, j) => {
          meta.actividades.forEach((act, k) => {
            const fila = [
              i === 0 && j === 0 && k === 0 ? obj.descripcion : '',
              j === 0 && k === 0 ? meta.descripcion : '',
              act.descripcion,
              ...act.semanas.map((s, i) => s ? '✔️' : '')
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
                      ? this.cronograma.objetivosEspecificos
                        .map((o, i) => `      ${i + 1}. ${o.descripcion}`)
                        .join('\n')
                      : '      No definidos'
                    }`,
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                }
              ],
              [
                {
                  text: `2.5 Población Dirigida:\n${this.poblacionDirigida ?? 'N/D'}`,
                  border: [true, true, true, true],
                  margin: [5, 5, 5, 5]
                }
              ]
            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        '\n',
        {
          table: {
            widths: ['50%', '50%'],
            body: [
              [
                { text: '2.5 Indicadores de cobertura:', colSpan: 2, bold: true, fillColor: '#e6e6e6', margin: [5, 3, 0, 3] }, {}
              ],
              [
                { text: 'Áreas de trabajo', colSpan: 2, bold: true, fillColor: '#f2f2f2', margin: [5, 3, 0, 3] }, {}
              ],
              ...this.chunkArray(this.areasTrabajo, 2).map(par => {
                if (par.length === 1) par.push({ nombre: '', id: -1 });
                return par.map(area => ({
                  text: area.nombre,
                  margin: [5, 3, 5, 3],
                  fillColor: this.areasSeleccionadas.includes(area.id) ? '#cce5ff' : null,
                  border: [true, true, true, true]
                }));
              })

            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        {
          table: {
            widths: ['50%', '50%'],
            body: [
              [
                { text: 'Población por ciclo vital (Seleccione con una X)', colSpan: 2, bold: true, fillColor: '#f2f2f2', margin: [5, 3, 0, 3] }, {}
              ],
              ...this.chunkArray(this.ciclosVida, 2).map(par => [
                ...par.map(ciclo => ({
                  text: ciclo.nombre,
                  margin: [5, 3, 5, 3],
                  fillColor: this.ciclosSeleccionados.includes(ciclo.id) ? '#cce5ff' : null,
                  border: [true, true, true, true]
                }))
              ])
            ]
          },
          layout: 'lightHorizontalLines'
        },
        {
          table: {
            widths: ['*', '*'],
            body: [
              [
                {
                  text: '3.3 Condiciones Poblacionales:',
                  colSpan: 2,
                  bold: true,
                  fillColor: '#e6e6e6',
                  margin: [5, 5, 5, 5]
                }, {}
              ],
              ...this.chunkArray(this.poblacionCondicion, 2).map(par => [
                ...par.map(cond => ({
                  text: (this.condicionesSeleccionadas.includes(cond.id) ? '☑ ' : '☐ ') + cond.nombre,
                  border: [true, true, true, true],
                  margin: [5, 4, 5, 4]
                }))
              ])
            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        {
          table: {
            widths: ['*', '*'],
            body: [
              [
                {
                  text: '3.4 Grupos Poblacionales:',
                  colSpan: 2,
                  bold: true,
                  fillColor: '#e6e6e6',
                  margin: [5, 5, 5, 5]
                }, {}
              ],
              ...this.chunkArray(this.gruposPoblacionales, 2).map(par => [
                ...par.map(grupo => ({
                  text: (this.gruposSeleccionados.includes(grupo.id) ? '☑ ' : '☐ ') + grupo.nombre,
                  border: [true, true, true, true],
                  margin: [5, 4, 5, 4]
                }))
              ])
            ]
          },
          layout: {
            hLineWidth: () => 0.8,
            vLineWidth: () => 0.8
          }
        },
        { text: '3. CRONOGRAMA', style: 'section' },
        {
          table: {
            headerRows: 1,
            widths: ['*', '*', '*', ...Array(16).fill('auto')],
            body: buildCronogramaTable()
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
        { text: `Metodología:\n${this.metodologia}` },
        { text: `Componente Innovador:\n${this.componenteInnovador}` },
        { text: `Resultados Esperados:\n${this.resultadoAcciones}` },
        { text: '4. PRESUPUESTO', style: 'section' },
        {
          table: {
            widths: ['*', 'auto', '*', '*', '*'],
            body: buildProductosTable()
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

        { text: '5. FUENTES DE FINANCIAMIENTO', style: 'section' },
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
    const pdfDocGenerator = pdfMake.createPdf(docDefinition);

    pdfDocGenerator.getBlob((blob: Blob) => {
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
