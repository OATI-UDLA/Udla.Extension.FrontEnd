import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { DetalleProyectosUsuario, ProyectoUsuario, ParticipanteInterno, SeguimientoProyecto, ParticipanteExterno } from 'src/app/model/ProyectoUsuario.model';
import { Router } from '@angular/router';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { ConsultarDocente } from 'src/app/model/ConsultarDocente.model';
import { PdfExtensionService } from 'src/app/service/pdf-extension.service';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { InforCoordinador } from 'src/app/model/InforCoordinador.model';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { IndicadoresProyecto } from 'src/app/model/IndicadoresProyecto.model';
import { CronogramaPresupuestoDTo } from 'src/app/model/Cronograma.model';
import { AnexoArchivo } from 'src/app/model/AnexoProyecto.model';
import { PermisosService } from 'src/app/service/Permisos.service';
import { Permisos } from 'src/app/model/Permisos.model';

@Component({
  selector: 'app-proyectos',
  templateUrl: './proyectos.component.html',
  styleUrls: ['./proyectos.component.css']
})
export class ProyectosComponent implements OnInit {
  @Input() modoExtra = false;
  @Output() juradoExtraAsignado = new EventEmitter<void>();
  mostrarModalJuradoExtra = false;

  mostrarSelectorEdicion = false;
  proyectoSeleccionPermiso: any | null = null;
  alertaMensaje: string | null = null;
  mostrarAlerta = false;
  juradosProyecto: [] = [];
  juradoSeleccionadoDoc = '';
  hastaEdicion = '';
  cargandoPermiso = false;
  cargandoRevocar = false;
  modoEdicionActual = false;
  proyectosOriginal: {
    idProyecto: number;
    titulo: string;
    grupo: string;
    lider: string;
    fecha: string;
    fechaInicio: string | Date;
    fechaFin: string | Date;
    descripcion: string;
    estado: string;
    evaluadores: string[];
  }[] = [];
  proyectos: typeof this.proyectosOriginal = [];
  participantesInternos: ParticipanteInterno[] = [];
  proyectoSeleccionado: any;
  proyecto?: ProyectoUsuario;
  mostrarModal = false;
  seguimientos: SeguimientoProyecto[] = [];
  estadosDisponibles: string[] = [];
  busqueda: string = '';
  evaluadoresAsignados: ConsultarDocente[] = [];
  areasTrabajo: any[] = [];
  ciclosVida: any[] = [];
  productos: any[] = [];
  integrantes: (ParticipanteInterno | ParticipanteExterno)[] = [];
  dependencias: InformacionUsuario[] = [];
  semestres: { [documento: string]: number } = {};
  detalle!: DetalleProyectosUsuario;
  permisosCargados = false;

  juradosSeleccionables: {
    idJurado: number;
    idEvaluacion: number;
    nombre: string;
  }[] = [];
  juradoSeleccionado: number | null = null;
  proyectoParaEdicion: any | null = null;
  poblacionCondicion: any[] = [];
  gruposPoblacionales: any[] = [];
  areasSeleccionadas: number[] = [];
  ciclosVidaSeleccionado: number[] = [];
  gruposPoblacionalesSeleccionado: number[] = [];
  poblacionCondicionSeleccionado: number[] = [];
  cronograma: any = {
    objetivoGeneral: '',
    objetivosEspecificos: []
  };

  permisosUsuario: Permisos[] = [];

  cronogramaDto!: CronogramaPresupuestoDTo;
  referencias: string[] = [];
  archivos: AnexoArchivo[] = [];
  anexosTexto: string = '';
  proyectoIndicadores!: IndicadoresProyecto;

  constructor(private proyectoService: ProyectoService,
    private router: Router,
    private evaluadoresService: EvaluadoresService,
    private pdfService: PdfExtensionService,
    private infoService: InfoCoordinadorService,
    private permisosService: PermisosService

  ) { }

  ngOnInit(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible. El usuario no ha iniciado sesión correctamente.');
      return;
    }
    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: (respuesta: DetalleProyectosUsuario) => {
        this.participantesInternos = respuesta.participantesInternos;
        this.proyectos = respuesta.proyectos.map((p: ProyectoUsuario) => {
          console.log(this.proyecto)
          const grupo = this.participantesInternos.find(i => i.idProyecto === p.idProyecto)?.tituloGrupo ?? '';
          const lider = this.participantesInternos.find(i => i.idProyecto === p.idProyecto && i.esLider);
          const nombreLider = lider?.nombreCompleto ?? 'Sin líder asignado';
          const seguimiento = respuesta.seguimientos
            ?.filter(s => +s.fK_IdProyecto === +p.idProyecto)
            .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];
          return {
            idProyecto: p.idProyecto,
            titulo: p.nombreProyecto,
            grupo: grupo,
            lider: nombreLider,
            fecha: new Date(p.fechaInicio).toLocaleDateString(),
            fechaInicio: p.fechaInicio,
            fechaFin: p.fechaFin,
            descripcion: p.justificacion,
            estado: seguimiento?.estado ?? 'Sin Estado',
            evaluadores: []
          };
        });
        this.proyectosOriginal = [...this.proyectos];

        this.estadosDisponibles = [
          ...new Set(
            (respuesta.seguimientos as SeguimientoProyecto[]).map(s => s.estado.trim())
          )
        ];
      },
      error: (err) => {
        console.error('Error al obtener los proyectos:', err);
      }
    });
    this.refrescarProyectos();
    if (this.proyectoSeleccionado?.idProyecto) {
      this.cargarEvaluadoresAsignados(this.proyectoSeleccionado.idProyecto);
    }
    this.permisosService.permisos$.subscribe((permisos) => {
      this.permisosUsuario = permisos;
      this.permisosCargados = true;
    });
  }
  abrirModalJuradoExtra(proyecto: any) {
    this.proyectoSeleccionado = proyecto;
    this.mostrarModalJuradoExtra = true;
  }

  cerrarModalJuradoExtra() {
    this.mostrarModalJuradoExtra = false;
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
  estaFueraDeVentana(p: any): boolean {
    const fin = this.dateOnly(p?.fechaFin);
    if (!fin) return false;
    return this.today > fin;
  }

  onJuradoExtraAsignado() {
    this.refrescarProyectos();
    this.cerrarModalJuradoExtra();
  }
  abrirSelectorEdicion(proyecto: any) {
    this.proyectoParaEdicion = proyecto;
    const idProyecto = proyecto.idProyecto;

    Promise.all([
      this.evaluadoresService.obtenerEvaluadoresPorProyecto(idProyecto).toPromise(),
      this.evaluadoresService.obtenerCalificacionProyecto(idProyecto).toPromise()
    ])
      .then(([evaluadores, calificaciones]) => {
        const resumen = calificaciones.resumenPorJurado ?? [];

        this.juradosSeleccionables = resumen
          .map((cal: any, index: number) => {
            const jurado = evaluadores?.find(
              (ev: any) => ev.documento === cal.documentoIdentidad
            );

            return {
              idJurado: Number(jurado?.idJurado),
              idEvaluacion: Number(cal.idEvaluacion),
              nombre: jurado?.nombreCompleto ?? `Jurado ${index + 1}`,
              puedeEditar: !!cal.puedeEditar
            };
          })
          .filter((j: any) => j.idJurado && j.idEvaluacion && !j.puedeEditar);
        this.juradoSeleccionado = null;
        this.mostrarSelectorEdicion = true;
      })
      .catch((error) => {
        console.error('❌ Error al cargar jurados para edición:', error);
      });
  }

  cerrarSelectorEdicion() {
    this.mostrarSelectorEdicion = false;
    this.proyectoParaEdicion = null;
    this.juradosSeleccionables = [];
    this.juradoSeleccionado = null;
  }
  confirmarSeleccionJurado() {
    if (!this.juradoSeleccionado || !this.proyectoParaEdicion) return;

    const idSel = Number(this.juradoSeleccionado);
    const jurado = this.juradosSeleccionables.find(j => j.idJurado === idSel);
    if (!jurado) {
      console.warn("⚠️ No se encontró el jurado seleccionado.");
      return;
    }
    const payload = {
      idEvaluacion: jurado.idEvaluacion,
      idJurado: jurado.idJurado

    };
    this.cargandoPermiso = true;
    this.evaluadoresService.habilitarEdicionCalificacion(payload as any).subscribe({
      next: (res) => {
        this.alertaMensaje = `✅ Habilitación de edición exitosa para ${jurado.nombre}`;
        this.mostrarAlerta = true;
        setTimeout(() => {
          this.mostrarSelectorEdicion = false;
        }, 3000);
      },
      error: (err) => {
        console.error('❌ Error al habilitar edición:', err);
        this.alertaMensaje = '❌ Error al habilitar edición';
        this.mostrarAlerta = true;
      },
      complete: () => {
        this.cargandoPermiso = false;
      }
    });
  }
  filtrarProyectos(): void {
    const texto = this.busqueda.trim().toLowerCase();

    if (!texto) {
      this.proyectos = [...this.proyectosOriginal];
      return;
    }
    this.proyectos = this.proyectosOriginal.filter(p =>
      p.titulo.toLowerCase().includes(texto) ||
      p.grupo.toLowerCase().includes(texto)
    );
  }

  abrirModal(proyecto: any, modoEdicion: boolean = false): void {
    this.proyectoSeleccionado = proyecto;
    this.modoEdicionActual = modoEdicion;
    this.mostrarModal = true;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.proyectoSeleccionado = null;
    this.modoEdicionActual = false;
  }
  refrescarProyectos() {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible.');
      return;
    }

    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: async (respuesta: DetalleProyectosUsuario) => {
        this.detalle = respuesta;
        this.participantesInternos = respuesta.participantesInternos;

        const proyectosMapeados = await Promise.all(
          respuesta.proyectos.map(async (p: ProyectoUsuario) => {
            const grupo = this.participantesInternos.find(i => i.idProyecto === p.idProyecto)?.tituloGrupo ?? '';
            const lider = this.participantesInternos.find(i => i.idProyecto === p.idProyecto && i.esLider);
            const nombreLider = lider?.nombreCompleto ?? 'Sin líder asignado';
            const seguimiento = respuesta.seguimientos
              ?.filter(s => +s.fK_IdProyecto === +p.idProyecto)
              .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];

            const evaluadores = await this.evaluadoresService
              .obtenerEvaluadoresPorProyecto(p.idProyecto)
              .toPromise()
              .then(e => (e ?? []).map(ev => ev.nombreCompleto))
              .catch(() => []);

            return {
              idProyecto: p.idProyecto,
              titulo: p.nombreProyecto,
              grupo: grupo,
              lider: nombreLider,
              fecha: new Date(p.fechaInicio).toLocaleDateString(),
              fechaInicio: p.fechaInicio,
              fechaFin: p.fechaFin,
              descripcion: p.justificacion,
              estado: seguimiento?.estado ?? 'Sin Estado',
              evaluadores: evaluadores
            };
          })
        );

        this.proyectos = proyectosMapeados;
        this.proyectosOriginal = [...proyectosMapeados];

        this.estadosDisponibles = [
          ...new Set(
            (respuesta.seguimientos as SeguimientoProyecto[]).map(s => s.estado.trim())
          )
        ];
      },
      error: (err) => {
        if (err.status === 404) {
          console.warn('⚠️ No se encontraron proyectos para el usuario.');
          this.proyectos = [];
          this.proyectosOriginal = [];
          this.estadosDisponibles = [];
        } else {
          console.error('❌ Error inesperado al obtener los proyectos:', err);
        }
      }

    });
  }
  cargarEvaluadoresAsignados(idProyecto: number): void {
    this.evaluadoresService.obtenerEvaluadoresPorProyecto(idProyecto).subscribe({
      next: (evaluadores) => {
        this.evaluadoresAsignados = evaluadores;
      },
      error: (err) => {
        console.error('Error al cargar evaluadores asignados:', err);
      }
    });
  }
  descargarPDF() {
    const lider = this.detalle.participantesInternos.find(p => p.esLider);
    if (!lider) {
      console.error("❌ No se encontró líder en el proyecto.");
      return;
    }
    this.infoService.obtenerInfoCoordinador(lider.documentoIdentidad).subscribe({
      next: (coordinadorInfo: InforCoordinador[]) => {
        const info = coordinadorInfo[0];
        const datos = {
          proyecto: this.proyecto,
          integrantes: this.integrantes,
          semestres: this.semestres,
          dependencias: this.dependencias,
          proyectoIndicadores: this.proyectoIndicadores,
          cronograma: this.cronograma,
          cronogramaDto: this.cronogramaDto,
          referencias: this.referencias,
          anexosTexto: this.anexosTexto,
          archivos: this.archivos,

          grupoActual: { titulo: lider.tituloGrupo ?? 'N/D' },
          coordinadorActual: {
            nombreCompleto: lider.nombreCompleto,
            documento: lider.documentoIdentidad
          },
          correoCoordinador: info?.peng_emailinstitucional ?? 'N/D',
          telefonoCoordinador: info?.pege_Telefono ?? 'N/D',

          areasTrabajo: this.areasTrabajo,
          areasSeleccionadas: this.areasSeleccionadas,
          ciclosVida: this.ciclosVida,
          ciclosVidaSeleccionado: this.ciclosVidaSeleccionado,
          gruposPoblacionales: this.gruposPoblacionales,
          gruposPoblacionalesSeleccionado: this.gruposPoblacionalesSeleccionado,
          poblacionCondicion: this.poblacionCondicion,
          poblacionCondicionSeleccionado: this.poblacionCondicionSeleccionado
        };

        this.pdfService.generarPDFDesdeDatos(datos);
      },
      error: (err) => {
        console.error('Error al obtener info del coordinador:', err);
      }
    });
  }
  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }
}
