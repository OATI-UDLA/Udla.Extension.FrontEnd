import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { ProyectoCompleto } from 'src/app/model/ProyectoCompleto.model';
import { DetalleProyectosUsuario, ParticipanteExterno, ParticipanteInterno, ProyectoUsuario } from 'src/app/model/ProyectoUsuario.model';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { MenuService } from 'src/app/service/menu.service';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { Router } from '@angular/router';
import { IndicadoresProyecto } from 'src/app/model/IndicadoresProyecto.model';
import { CronogramaDTo, CronogramaPresupuestoDTo } from 'src/app/model/Cronograma.model';
import { AnexoProyectoService } from 'src/app/service/anexo-proyecto.service';
import { AnexoArchivo, ObtenerAnexoProyecto } from 'src/app/model/AnexoProyecto.model';
import { PdfExtensionService } from 'src/app/service/pdf-extension.service';
import { InforCoordinador } from 'src/app/model/InforCoordinador.model';
import { AreaTrabajo } from 'src/app/model/AreaTrabajo.model';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';
import { ProductoService } from 'src/app/service/Producto.service';
import { UnidadMedidaService } from 'src/app/service/UnidadMedida.service';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';

@Component({
  selector: 'app-detalle-proyecto',
  templateUrl: './detalle-proyecto.component.html',
  styleUrls: ['./detalle-proyecto.component.css']
})
export class DetalleProyectoComponent implements OnInit {
  conceptoValido: boolean = false;

  proyecto?: ProyectoUsuario;
  detalle!: DetalleProyectosUsuario;
  tabActivo: string = 'general';
  integrantes: (ParticipanteInterno | ParticipanteExterno)[] = [];
  dependencias: InformacionUsuario[] = [];
  semestres: { [documento: string]: number } = {};
  isSidebarReduced: boolean = false;
  isCollapsed: boolean = true;
  proyectoIndicadores!: IndicadoresProyecto;
  cronogramaDto!: CronogramaPresupuestoDTo;
  cronograma: any = {
    objetivoGeneral: '',
    objetivosEspecificos: []
  };
  semanasOcupadas: Set<number> = new Set();
  totalPresupuesto: number = 0;
  areasTrabajo: any[] = [];
  ciclosVida: any[] = [];
  productos: any[] = [];

  poblacionCondicion: any[] = [];
  gruposPoblacionales: any[] = [];
  areasSeleccionadas: number[] = [];
  ciclosVidaSeleccionado: number[] = [];
  gruposPoblacionalesSeleccionado: number[] = [];
  poblacionCondicionSeleccionado: number[] = [];

  referencias: string[] = [];
  archivos: AnexoArchivo[] = [];
  tieneEvaluadores: boolean = false;
  @Output() conceptoFinalChange = new EventEmitter<string>();
  private vinculacionPorDoc = new Map<string, string>();

  anexosTexto: string = '';
  constructor(
    private menuService: MenuService,
    private proyectoService: ProyectoService,
    private route: ActivatedRoute,
    private router: Router,
    private usuarioService: UsuarioService,
    private infoService: InfoCoordinadorService,
    private ObtenerAnexoProyectoService: AnexoProyectoService,
    private pdfService: PdfExtensionService,
    private areaTrabajoService: AreaTrabajoService,
    private cicloVidaService: CicloVidaService,
    private poblacionCondicionService: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
    private productoService: ProductoService,
    private Evaluadores: EvaluadoresService,
    private cdr: ChangeDetectorRef

  ) { }
  ngOnInit(): void {
    this.menuService.isSidebarReduced$.subscribe(isReduced => {
      this.isSidebarReduced = isReduced;
    });
    const idProyectoDesdeRuta = +this.route.snapshot.paramMap.get('id')!;
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible.');
      return;
    }
    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: (data) => {
        this.detalle = data;
        const proyectoEncontrado = data.proyectos.find(p => p.idProyecto === idProyectoDesdeRuta);
        if (!proyectoEncontrado) {
          console.error('❌ Proyecto no encontrado con ID:', idProyectoDesdeRuta);
          return;
        }
        this.proyecto = proyectoEncontrado;
        this.proyectoService.obtenerIndicadoresProyecto(this.proyecto.idProyecto).subscribe({
          next: (indicadores) => {
            this.proyectoIndicadores = indicadores;
            this.areasSeleccionadas = indicadores.areasTrabajo.map((a: any) => a.idAreaTrabajo);
            this.ciclosVidaSeleccionado = indicadores.ciclosVida.map((c: any) => c.idCicloVital);
            this.gruposPoblacionalesSeleccionado = indicadores.gruposProyecto.map((g: any) => g.idGrupo);
            this.poblacionCondicionSeleccionado = indicadores.poblacionesCondicion.map((p: any) => p.idPoblacion);

          },
          error: (err) => {
            console.error('❌ Error al obtener indicadores:', err);
          }
        });
        this.Evaluadores.obtenerCalificacionProyecto(this.proyecto?.idProyecto ?? 0).subscribe({
          next: (evaluaciones) => {
            const resumen = Array.isArray(evaluaciones.resumenPorJurado)
              ? evaluaciones.resumenPorJurado
              : Object.values(evaluaciones.resumenPorJurado || {});

            const algunaAprobada = resumen.some((e: any) =>
              (e.conceptoFinal ?? '').toUpperCase() === 'APROBADO'
            );
            this.conceptoValido = algunaAprobada;

            if (algunaAprobada) {
              setTimeout(() => {
                this.tabActivo = 'general';
                this.cdr.detectChanges();
              });
            }
          },
          error: (err) => {
            console.error('Error al obtener calificaciones del proyecto:', err);
          }
        });


        this.proyectoService.obtenerCronogramaProyecto(this.proyecto.idProyecto).subscribe({
          next: (data) => {
            this.cronogramaDto = data;
            this.cronograma = this.transformarCronograma(data.cronograma);
            this.totalPresupuesto = this.cronogramaDto.presupuestoProductos
              .reduce((acc, p) => acc + (p.cantidad * p.valorUnitario), 0);
          },
          error: (err) => {
            console.error('❌ Error al obtener cronograma:', err);
          }
        });
        this.Evaluadores.obtenerEvaluadoresPorProyecto(this.proyecto.idProyecto).subscribe({
          next: (evaluadores) => {
            this.tieneEvaluadores = evaluadores && evaluadores.length > 0;
          },
          error: (err) => {
            console.warn('⚠️ No se pudo verificar evaluadores:', err);
            this.tieneEvaluadores = false;
          }
        });

        this.ObtenerAnexoProyectoService.obtenerAnexos(this.proyecto.idProyecto.toString()).subscribe({
          next: (anexos: ObtenerAnexoProyecto) => {
            this.referencias = anexos.referencias;
            this.archivos = anexos.archivos;
          },
          error: (err) => {
            console.warn('⚠️ No se encontraron anexos para este proyecto:', err);
          }
        });
        if (this.proyecto) {
          const seguimiento = data.seguimientos
            ?.filter(s => +s.fK_IdProyecto === +this.proyecto!.idProyecto)
            .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];

          this.proyecto.estado = seguimiento?.estado ?? 'Sin Estado';
        }
        const todos = [...data.participantesInternos, ...data.participantesExternos];
        const vistos = new Set<string>();
        this.integrantes = todos.filter(i => {
          if (vistos.has(i.documentoIdentidad)) return false;
          vistos.add(i.documentoIdentidad);
          return true;
        });

        const internos = data.participantesInternos;
        internos.forEach((i) => {
          const doc = i.documentoIdentidad;
          this.usuarioService.InformacionUsuario(i.documentoIdentidad).subscribe({
            next: (info) => {
              if (info && info.length > 0) {
                const u = info[0];
                if (!u) return;
                if (u.tipoVinculacion) {
                  this.vinculacionPorDoc.set(doc, u.tipoVinculacion);
                  this.cdr.detectChanges();
                } else if (u.estatus) {
                  this.vinculacionPorDoc.set(doc, u.estatus);
                  this.cdr.detectChanges();
                }

                const yaExiste = this.dependencias.some(d =>
                  d.dependencia === info[0].dependencia &&
                  d.programa === info[0].programa
                );
                if (!yaExiste) {
                  this.dependencias.push(info[0]);
                }
              }
            },
            error: (err) => {
              console.error('Error consultando información de', i.documentoIdentidad, err);
            }
          });
          this.infoService.obtenerSemestre(i.documentoIdentidad).subscribe({
            next: (semestres: any[]) => {
              if (semestres && semestres.length > 0) {
                this.semestres[i.documentoIdentidad] = semestres[0].estp_semestreactual;
              }
            },
            error: (err) => {
              if (err.status !== 404) {
              }
            }
          });

        });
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

      },
      error: (err) => {
        console.error('❌ Error al obtener proyecto:', err);
      }
    });
  }
  guardarConcepto(concepto: string) {
    this.conceptoValido = (concepto === 'APROBADO');
    this.conceptoFinalChange.emit(concepto);
  }
  volverLista(): void {
    this.router.navigate(['/gestionar-proyecto'], {
      queryParams: { tab: 'content2' }
    });
  }
  obtenerNombre(i: ParticipanteInterno | ParticipanteExterno): string {
    if ('nombreCompleto' in i) {
      return i.nombreCompleto;
    }
    return `${i.nombres} ${i.apellidos}`;
  }
  obtenerVinculacion(i: ParticipanteInterno | ParticipanteExterno): string {
    const doc = i.documentoIdentidad;
    return this.vinculacionPorDoc.get(doc)
      || (('tipoVinculacion' in i && (i as any).tipoVinculacion) ? (i as any).tipoVinculacion : '')
      || 'Externo';
  }

  transformarCronograma(cronogramaPlano: CronogramaDTo[]) {
    const estructura: any = {
      objetivoGeneral: '',
      objetivosEspecificos: []
    };
    const objetivosMap = new Map<number, any>();
    for (const row of cronogramaPlano) {
      if (!objetivosMap.has(row.fK_IdObjetivo)) {
        const objetivoReal = this.proyectoIndicadores?.objetivosEspecificos
          ?.find(o => o.idObjetivoEspecifico === row.fK_IdObjetivo);

        objetivosMap.set(row.fK_IdObjetivo, {
          idObjetivo: row.fK_IdObjetivo,
          descripcion: objetivoReal?.descripcion || `Objetivo ${row.fK_IdObjetivo}`,
          metas: []
        });
      }
      const objetivo = objetivosMap.get(row.fK_IdObjetivo);

      let meta = objetivo.metas.find((m: any) => m.idMeta === row.idMeta);
      if (!meta) {
        meta = {
          idMeta: row.idMeta,
          descripcion: row.metaDescripcion,
          actividades: []
        };
        objetivo.metas.push(meta);
      }

      let actividad = meta.actividades.find((a: any) => a.idActividad === row.idActividad);
      if (!actividad) {
        actividad = {
          idActividad: row.idActividad,
          descripcion: row.actividadDescripcion,
          semanas: new Array(16).fill(false)
        };
        meta.actividades.push(actividad);
      }

      if (row.idPeriodo >= 1 && row.idPeriodo <= 16) {
        actividad.semanas[row.idPeriodo - 1] = true;
      }
    }
    this.semanasOcupadas = new Set<number>();

    for (const objetivo of this.cronograma.objetivosEspecificos) {
      for (const meta of objetivo.metas) {
        for (const actividad of meta.actividades) {
          actividad.semanas.forEach((activa: boolean, index: number) => {
            if (activa) {
              this.semanasOcupadas.add(index);
            }
          });
        }
      }
    }

    estructura.objetivosEspecificos = Array.from(objetivosMap.values());
    return estructura;
  }
  public construirUrlArchivo(ruta: string): string {
    return this.ObtenerAnexoProyectoService.getUrlArchivo(ruta);
  }
  descargarPDF() {
    const lider = this.detalle.participantesInternos.find(p => p.esLider);

    if (!lider) {
      console.error("No se encontró líder en el proyecto.");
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

}
