import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { Router } from '@angular/router';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { Convocatoria } from 'src/app/model/Convocatoria.model';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { Permisos } from 'src/app/model/Permisos.model';
import { PermisosService } from 'src/app/service/Permisos.service';
declare var bootstrap: any;

@Component({
  selector: 'app-ver-convocatoria',
  templateUrl: './ver-convocatoria.component.html',
  styleUrls: ['./ver-convocatoria.component.css']
})
export class VerConvocatoriaComponent implements OnInit {
  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  convocatoria?: ConvocatoriaCompleta;
  activeTab: string = 'general';
  permisosUsuario: Permisos[] = [];


  constructor(private menuService: MenuService, private router: Router,
    private convocatoriaService: ConvocatoriaService,
    private permisosService: PermisosService,


  ) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.convocatoria = this.convocatoriaService.convocatoriaSeleccionada;
    this.permisosService.permisos$.subscribe(permisos => {
      this.permisosUsuario = permisos;
    });
  }

  openModalVolver() {
    const modalElement = document.getElementById('modalConfirmarSalida');
    if (modalElement) {
      const modalInstance = bootstrap.Modal.getInstance(modalElement);
      if (modalInstance) {
        modalInstance.hide();
      }
    }

    setTimeout(() => {
      document.body.classList.remove('modal-open');

      document.querySelectorAll('.modal-backdrop').forEach(el => el.remove());
      this.router.navigate(['/principal']).then(() => {
      }).catch(err => {
        console.error('Error en la navegación:', err);
      });

    }, 300);
  }
  formatearFecha(fecha: string | Date | null | undefined): string {
    if (!fecha) return 'Sin fecha';

    const fechaDate = typeof fecha === 'string' ? new Date(fecha) : fecha;
    return fechaDate.toLocaleDateString('es-CO');
  }
  calcularProgreso(fechaInicio: string | Date | null | undefined, fechaFin: string | Date | null | undefined): number {
    if (!fechaInicio || !fechaFin) return 0;

    const inicio = new Date(fechaInicio).getTime();
    const fin = new Date(fechaFin).getTime();
    const hoy = new Date().getTime();

    if (hoy < inicio) return 0;

    if (hoy >= fin) return 100;

    const progreso = ((hoy - inicio) / (fin - inicio)) * 100;

    return Math.floor(progreso);
  }
  formatearFechaBonita(fecha: string | Date | null | undefined): string {
    if (!fecha) return 'Sin fecha';

    const meses = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];

    const fechaDate = typeof fecha === 'string' ? new Date(fecha) : fecha;

    if (isNaN(fechaDate.getTime())) return 'Fecha inválida';

    const dia = fechaDate.getDate();
    const mesTexto = meses[fechaDate.getMonth()];
    const año = fechaDate.getFullYear();

    return `${dia} de ${mesTexto} de ${año}`;
  }

  calcularEstado(convocatoria: ConvocatoriaCompleta): string {
    if (!convocatoria.fechaInicio || !convocatoria.fechaFin) return 'Inactiva';

    const hoy = new Date();
    const inicio = new Date(convocatoria.fechaInicio);
    const fin = new Date(convocatoria.fechaFin);

    if (hoy >= inicio && hoy <= fin) {
      return 'Activa';
    }

    return 'Inactiva';
  }
  calcularDiasRestantes(fechaFin: Date | string | null): number {
    if (!fechaFin) return 0;

    const hoy = new Date();
    const fin = new Date(fechaFin);

    const diferenciaMs = fin.getTime() - hoy.getTime();
    const diasRestantes = Math.ceil(diferenciaMs / (1000 * 60 * 60 * 24));

    return diasRestantes > 0 ? diasRestantes : 0;
  }

  tieneModalidad(): boolean {
    return !!this.convocatoria?.modalidadNombre && this.convocatoria.modalidadNombre.trim().length > 0;
  }
  puedeInscribir(convocatoria: ConvocatoriaCompleta): boolean {
    return this.calcularEstado(convocatoria) === 'Activa';
  }

  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }
  Salir() {
    this.router.navigate(['/ver-convocatorias']);
  }

}
