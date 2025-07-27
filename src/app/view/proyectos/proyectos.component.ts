import { Component, OnInit } from '@angular/core';
import { ProyectoService } from 'src/app/service/Proyecto.service';
import { DetalleProyectosUsuario, ProyectoUsuario, ParticipanteInterno, SeguimientoProyecto } from 'src/app/model/ProyectoUsuario.model';
import { Router } from '@angular/router';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { ConsultarDocente } from 'src/app/model/ConsultarDocente.model';

@Component({
  selector: 'app-proyectos',
  templateUrl: './proyectos.component.html',
  styleUrls: ['./proyectos.component.css']
})
export class ProyectosComponent implements OnInit {

  proyectosOriginal: {
    idProyecto: number;
    titulo: string;
    grupo: string;
    lider: string;
    fecha: string;
    descripcion: string;
    estado: string;
    evaluadores: string[];
  }[] = [];
  proyectos: typeof this.proyectosOriginal = [];
  participantesInternos: ParticipanteInterno[] = [];
  proyectoSeleccionado: any;
  mostrarModal = false;
  seguimientos: SeguimientoProyecto[] = [];
  estadosDisponibles: string[] = [];
  busqueda: string = '';
  evaluadoresAsignados: ConsultarDocente[] = [];

  constructor(private proyectoService: ProyectoService,
    private router: Router,
    private evaluadoresService: EvaluadoresService,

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

  abrirModal(proyecto: any): void {
    this.proyectoSeleccionado = proyecto;
    this.mostrarModal = true;
  }

  cerrarModal() {
    this.mostrarModal = false;
    this.proyectoSeleccionado = null;
  }
  refrescarProyectos() {
    const documento = localStorage.getItem('documento');
    if (!documento) {
      console.error('Documento no disponible.');
      return;
    }

    this.proyectoService.obtenerProyectosUsuario(documento).subscribe({
      next: async (respuesta: DetalleProyectosUsuario) => {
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
        console.error('Error al obtener los proyectos:', err);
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
}
