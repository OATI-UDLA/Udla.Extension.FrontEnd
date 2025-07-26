import { Component, OnInit } from '@angular/core';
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

@Component({
  selector: 'app-detalle-proyecto',
  templateUrl: './detalle-proyecto.component.html',
  styleUrls: ['./detalle-proyecto.component.css']
})
export class DetalleProyectoComponent implements OnInit {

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

  referencias: string[] = [];
  archivos: AnexoArchivo[] = [];
  anexosTexto: string = '';

  constructor(
    private menuService: MenuService,
    private proyectoService: ProyectoService,
    private route: ActivatedRoute,
    private router: Router,
    private usuarioService: UsuarioService,
    private infoService: InfoCoordinadorService,
    private ObtenerAnexoProyectoService: AnexoProyectoService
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
          },
          error: (err) => {
            console.error('❌ Error al obtener indicadores:', err);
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
          this.usuarioService.InformacionUsuario(i.documentoIdentidad).subscribe({
            next: (info) => {
              if (info && info.length > 0) {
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
            next: (semestres) => {
              if (semestres.length > 0) {
                this.semestres[i.documentoIdentidad] = semestres[0].estp_semestreactual;
              }
            },
            error: (err) => {
              console.error(`Error obteniendo semestre para ${i.documentoIdentidad}`, err);
            }
          });
        });

      },
      error: (err) => {
        console.error('❌ Error al obtener proyecto:', err);
      }
    });
  }
  volverLista(): void {
    this.router.navigate(['/gestionar-proyecto'], {
      queryParams: { tab: 'proyectos' }
    });
  }

  descargarPDF() {
  }
  obtenerNombre(i: ParticipanteInterno | ParticipanteExterno): string {
    if ('nombreCompleto' in i) {
      return i.nombreCompleto;
    }
    return `${i.nombres} ${i.apellidos}`;
  }

  obtenerVinculacion(i: ParticipanteInterno | ParticipanteExterno): string {
    return 'tipoVinculacion' in i ? i.tipoVinculacion : 'Externo';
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

}
