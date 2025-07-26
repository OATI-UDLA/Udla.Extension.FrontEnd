import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';

@Component({
  selector: 'app-calificacion',
  templateUrl: './calificacion.component.html',
  styleUrls: ['./calificacion.component.css']
})
export class CalificacionComponent implements OnInit {
  isSidebarReduced: boolean = false;
  tabSeleccionado: string = 'info';

  constructor(
    private menuService: MenuService,

  ) { }
  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
  }
  seleccionarTab(tab: string) {
  this.tabSeleccionado = tab;
}
}
