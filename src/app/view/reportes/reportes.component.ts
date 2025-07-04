import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { Subscription } from 'rxjs';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { MenuService } from 'src/app/service/menu.service';
import { PermisosService } from 'src/app/service/Permisos.service';
Chart.register(...registerables);

@Component({
  selector: 'app-reportes',
  templateUrl: './reportes.component.html',
  styleUrls: ['./reportes.component.css']
})
export class ReportesComponent implements OnInit, AfterViewInit, OnDestroy {
  isSidebarReduced = false;
  private sidebarSub!: Subscription;

  convocatorias: ConvocatoriaCompleta[] = [];
  convocatoriasMostradas: ConvocatoriaCompleta[] = [];
  cantidadActivas = 0;
  cantidadInactivas = 0;
  private rolesChart!: Chart;
  rolesConUsuarios: { nombreRol: string; usuarioAsignados: number }[] = [];
  roles: { nombre: string; cantidad: number }[] = [];
  rolMasUtilizado = '';
  rolMenosUtilizado = '';

  items = [
    { titulo: 'Pertinencia', puntajeMax: 20, vecesUsado: 50 },
    { titulo: 'Impacto Social', puntajeMax: 25, vecesUsado: 65 },
    { titulo: 'Viabilidad Económica', puntajeMax: 15, vecesUsado: 22 },
    { titulo: 'Innovación', puntajeMax: 30, vecesUsado: 90 }
  ];
  itemMasUtilizado = '';
  itemMayorPuntaje = '';

  historial: any[] = Array(6).fill({});
  constructor(
    private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService,
    private router: Router,
    private permisosService: PermisosService
  ) { }

  ngOnInit(): void {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.sidebarSub = this.menuService
      .isSidebarReduced$
      .subscribe(isReduced => {
        this.isSidebarReduced = isReduced;
      });
    this.obtenerResumenRoles();
    this.obtenerResumenItems();
    this.obtenerConvocatorias();
    this.cargarRolesYConteo();

  }
  ngAfterViewInit() {
    this.initChart();
  }
  ngOnDestroy() {
    this.sidebarSub.unsubscribe();

    if (this.rolesChart) {
      this.rolesChart.destroy();
    }
  }
  private initChart() {
    const ctx = (document.getElementById('rolesChart') as HTMLCanvasElement).getContext('2d')!;
    this.rolesChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [{
          label: 'Usuarios por Rol',
          data: [],
          backgroundColor: [],
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 }
          }
        }
      }
    });
  }

  private updateChart() {
    const labels = this.rolesConUsuarios.map(r => r.nombreRol);
    const data = this.rolesConUsuarios.map(r => r.usuarioAsignados);
    this.rolesChart.data.labels = labels;
    this.rolesChart.data.datasets[0].data = data;
    this.rolesChart.update();
  }

  cargarRolesYConteo() {
    this.permisosService.ObtenerPermisoRol().subscribe(rolesData => {
      this.permisosService.contarUsuariosPorRol().subscribe(conteoData => {
        this.rolesConUsuarios = rolesData.map(r => {
          const c = conteoData.find(x => x.idRol === r.idRol);
          return {
            nombreRol: r.nombreRol,
            usuarioAsignados: c ? c.usuarioAsignados : 0
          };
        });
        this.updateChart();
      });
    });
  }
  obtenerConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe(
      (data: ConvocatoriaCompleta[]) => {
        const hoy = new Date();
        this.convocatorias = data.map(conv => {
          const inicio = conv.fechaInicio ? new Date(conv.fechaInicio) : null;
          const fin = conv.fechaFin ? new Date(conv.fechaFin) : null;
          const estado = (inicio && fin && hoy >= inicio && hoy <= fin) ? 'Activa' : 'Inactiva';
          return { ...conv, estado };
        });

        this.cantidadActivas = this.convocatorias.filter(c => c.estado === 'Activa').length;
        this.cantidadInactivas = this.convocatorias.filter(c => c.estado === 'Inactiva').length;

        this.convocatoriasMostradas = [...this.convocatorias]
          .sort((a, b) => new Date(b.fechaInicio!).getTime() - new Date(a.fechaInicio!).getTime())
          .slice(0, 3);
      },
      error => console.error('Error cargando convocatorias:', error)
    );
  }


  obtenerResumenRoles() {
    if (!this.roles || this.roles.length === 0) return;
    const ordenados = [...this.roles].sort((a, b) => b.cantidad - a.cantidad);
    this.rolMasUtilizado = ordenados[0]?.nombre || 'N/D';
    this.rolMenosUtilizado = ordenados[ordenados.length - 1]?.nombre || 'N/D';
  }

  obtenerResumenItems() {
    if (!this.items || this.items.length === 0) return;
    const masUsado = [...this.items].sort((a, b) => b.vecesUsado - a.vecesUsado)[0];
    const mayorPuntaje = [...this.items].sort((a, b) => b.puntajeMax - a.puntajeMax)[0];
    this.itemMasUtilizado = masUsado?.titulo || 'N/D';
    this.itemMayorPuntaje = mayorPuntaje?.titulo || 'N/D';
  }

  formatearFecha(fecha: any): string {
    const date = new Date(fecha);
    return !isNaN(date.getTime()) ? date.toLocaleDateString('es-CO') : 'Sin fecha';
  }

  calcularEstado(conv: ConvocatoriaCompleta): string {
    const hoy = new Date();
    const inicio = new Date(conv.fechaInicio!);
    const fin = new Date(conv.fechaFin!);
    return hoy >= inicio && hoy <= fin ? 'Activa' : 'Inactiva';
  }

  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
}
