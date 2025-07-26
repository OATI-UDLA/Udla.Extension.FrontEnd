import { Component } from '@angular/core';
import { ProyectoCompleto } from 'src/app/model/ProyectoCompleto.model';

@Component({
  selector: 'app-evaluacion',
  templateUrl: './evaluacion.component.html',
  styleUrls: ['./evaluacion.component.css']
})
export class EvaluacionComponent {
  evaluadores: string[] = ['Esteban Ramos', 'Laura Martínez'];
  nombreEvaluadorActual: string = 'Esteban Ramos';
  paginaActual = 1;
  elementosPorPagina = 3;



}
