import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ProyectoJurado, ProyectoJuradoCompleto } from 'src/app/model/ProyectoJurado.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';

@Component({
  selector: 'app-evaluacion',
  templateUrl: './evaluacion.component.html',
  styleUrls: ['./evaluacion.component.css']
})
export class EvaluacionComponent implements OnInit {
  proyectos: ProyectoJuradoCompleto[] = [];
  evaluadoresPorProyecto: { [idProyecto: number]: string[] } = {};
  nombreEvaluadorActual: string = localStorage.getItem('nombre') ?? '';
  paginaActual = 1;
  elementosPorPagina = 3;
  busqueda = '';


  constructor(private evaluadoresService: EvaluadoresService,
      private router: Router,

  ) { }

  ngOnInit(): void {
    const documento = localStorage.getItem('documento');
    if (!documento) return;

    this.evaluadoresService.ObtenerProyectosJurado(documento).subscribe({
      next: (data) => {
        this.proyectos = data;
        this.proyectos.forEach(pj => {
          this.evaluadoresService.obtenerEvaluadoresPorProyecto(pj.proyecto.idProyecto).subscribe({
            next: (evaluadores) => {
              this.evaluadoresPorProyecto[pj.proyecto.idProyecto] = evaluadores.map((e: any) => e.nombreCompleto);
              
            },
            error: err => console.error(`Error al obtener evaluadores del proyecto ${pj.proyecto.idProyecto}`, err)
          });
        });
      },
      error: (err) => {
        console.error('Error al cargar proyectos como jurado:', err);
      }
    });
  }

  get proyectosFiltrados(): ProyectoJuradoCompleto[] {
    return this.proyectos.filter(p =>
      (p.proyecto.nombreProyecto ?? '').toLowerCase().includes(this.busqueda.toLowerCase())
    );
  }
  irACalificar(proyecto: ProyectoJuradoCompleto) {
    this.evaluadoresService.setProyecto(proyecto);
    this.router.navigate(['/calificacion', proyecto.proyecto.idProyecto]);
  }

}
