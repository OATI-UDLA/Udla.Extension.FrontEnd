import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';

@Component({
  selector: 'app-reportes',
  templateUrl: './reportes.component.html',
  styleUrls: ['./reportes.component.css']
})
export class ReportesComponent implements OnInit {
  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  router: any;
  selectedPeriod = '2025';
  selectedStatus = 'todas';

  convocatoriasData = [
    { id: 1, titulo: 'V CONVOCATORIA DE PROYECTOS DE EXTENSIÓN Y PROYECCIÓN SOCIAL', estado: 'Activa', fechaInicio: new Date(2025, 4, 23), fechaCierre: new Date(2025, 4, 29), inscripciones: 45, evaluaciones: 12, avancePorcentaje: 80 },
    { id: 2, titulo: 'IV CONVOCATORIA DE PROYECTOS DE EXTENSIÓN Y/O PROYECCIÓN SOCIAL', estado: 'Activa', fechaInicio: new Date(2025, 4, 23), fechaCierre: new Date(2025, 5, 8), inscripciones: 32, evaluaciones: 8, avancePorcentaje: 50 },
    { id: 3, titulo: 'PRUEBA CONVOCATORIA PRUEBA CON EVALUACION', estado: 'Activa', fechaInicio: new Date(2025, 3, 4), fechaCierre: new Date(2025, 4, 29), inscripciones: 18, evaluaciones: 5, avancePorcentaje: 75 },
  ];

  estadisticasGenerales = {
    totalConvocatorias: 23,
    convocatoriasActivas: 8,
    convocatoriasInactivas: 15,
    totalInscripciones: 156,
    totalEvaluaciones: 89,
    promedioCalificacion: 7.8,
  };

  datosGraficoBarras = [
    { name: 'Ene', activas: 4, inactivas: 2 },
    { name: 'Feb', activas: 6, inactivas: 3 },
    { name: 'Mar', activas: 5, inactivas: 4 },
    { name: 'Abr', activas: 7, inactivas: 2 },
    { name: 'May', activas: 8, inactivas: 1 },
  ];

  datosGraficoPie = [
    { name: 'Activas', value: this.estadisticasGenerales.convocatoriasActivas },
    { name: 'Inactivas', value: this.estadisticasGenerales.convocatoriasInactivas },
  ];

  datosLinea = [
    { name: 'Ene', inscripciones: 20, evaluaciones: 15 },
    { name: 'Feb', inscripciones: 35, evaluaciones: 28 },
    { name: 'Mar', inscripciones: 45, evaluaciones: 38 },
    { name: 'Abr', inscripciones: 52, evaluaciones: 42 },
    { name: 'May', inscripciones: 65, evaluaciones: 55 },
  ];

  coloresPie = ['#10b981', '#ef4444'];
  constructor(private menuService: MenuService) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
  }
  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
}
