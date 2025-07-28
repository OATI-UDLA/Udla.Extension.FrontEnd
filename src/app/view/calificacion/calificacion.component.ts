import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProyectoJuradoCompleto } from 'src/app/model/ProyectoJurado.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { MenuService } from 'src/app/service/menu.service';

@Component({
  selector: 'app-calificacion',
  templateUrl: './calificacion.component.html',
  styleUrls: ['./calificacion.component.css']
})
export class CalificacionComponent implements OnInit {
  isSidebarReduced: boolean = false;
  tabSeleccionado: string = 'info';
  proyecto!: ProyectoJuradoCompleto;

  constructor(
    private menuService: MenuService,
    private route: ActivatedRoute,
    private EvaluadoresService: EvaluadoresService


  ) { }
  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.proyecto = this.EvaluadoresService.getProyecto();

  }
  seleccionarTab(tab: string) {
    this.tabSeleccionado = tab;
  }
}
