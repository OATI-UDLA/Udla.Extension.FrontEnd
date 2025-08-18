import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { Permisos } from 'src/app/model/Permisos.model';
import { PermisosService } from 'src/app/service/Permisos.service';

@Component({
  selector: 'app-ver-convocatorias',
  templateUrl: './ver-convocatorias.component.html',
  styleUrls: ['./ver-convocatorias.component.css']
})
export class VerConvocatoriasComponent implements OnInit {
  isSidebarReduced: boolean = false;
  mostrarOpciones: boolean = false;
  filtroSeleccionado: string = 'activos';
  convocatorias: ConvocatoriaCompleta[] = [];
  router: any;

  currentPage: number = 1;
  convoPerPage: number = 7
  mostrarOpcionesOrden = false;
  ordenSeleccionado: 'asc' | 'desc' = 'desc';
  convocatoriasMostradas: ConvocatoriaCompleta[] = [];
  totalPages1: number = 0;
  permisosUsuario: Permisos[] = [];
  rolUsuario: string = '';

  constructor(
    private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService,
    private permisosService: PermisosService
  ) { }

  ngOnInit() {
    const savedFilter = localStorage.getItem('filtroSeleccionado');
    this.filtroSeleccionado = (savedFilter === 'todos') ? 'todos' : 'activos';

    const savedPage = localStorage.getItem('paginaActual');
    this.currentPage = savedPage ? parseInt(savedPage) : 1;

    this.permisosService.permisos$.subscribe(permisos => {
      this.permisosUsuario = permisos;
    });

    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
      this.rolUsuario = localStorage.getItem('rol') || '';

    });
    this.cargarConvocatorias();
    setInterval(() => {
      const fechaActual = new Date();
      this.convocatorias.forEach(c => {
        const fechaInicio = new Date(c.fechaInicio);
        const fechaFin = new Date(c.fechaFin);
        c.estado = (fechaInicio && fechaFin && fechaActual >= fechaInicio && fechaActual <= fechaFin)
          ? 'Activa'
          : 'Inactiva';
      });
      this.actualizarVista();
    }, 60000);
  }

  cargarConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe(
      (data: ConvocatoriaCompleta[]) => {
        const hoy = new Date();
        this.convocatorias = data.map(conv => ({
          ...conv,
          estado: (new Date(conv.fechaInicio) <= hoy && hoy <= new Date(conv.fechaFin))
            ? 'Activa' : 'Inactiva'
        }));

        const maxPages = this.totalPages;
        if (this.currentPage > maxPages) {
          this.currentPage = maxPages || 1;
          localStorage.setItem('paginaActual', this.currentPage.toString());
        }

        this.actualizarVista();
      },
      error => console.error('Error al cargar las convocatorias:', error)
    );
  }

  esReciente(fecha: any): boolean {
    if (!fecha) return false;
    const fechaConvocatoria = new Date(fecha);
    const hoy = new Date();
    const diferenciaEnDias = (hoy.getTime() - fechaConvocatoria.getTime()) / (1000 * 60 * 60 * 24);
    return diferenciaEnDias <= 1;
  }
  actualizarEstadoConvocatoria(id: number, nuevoEstado: number): void {
    this.convocatoriaService.actualizarEstado(id, nuevoEstado).subscribe(
      () => {
        console.log(`Estado de la convocatoria ${id} actualizado a ${nuevoEstado}`);
      },
      (error) => {
        console.error(`Error al actualizar el estado de la convocatoria ${id}:`, error);
      }
    );
  }
  Salir() {
    this.router.navigate(['/ver-convocatorias']);
  }

  toggleFiltro() {
    this.mostrarOpciones = !this.mostrarOpciones;
  }
  get convocatoriasFiltradas() {
    if (this.filtroSeleccionado === 'todos') {
      return this.convocatorias;
    }
    return this.convocatorias.filter(c => c.estado === 'Activa');
  }
  verDetalle(convocatoria: ConvocatoriaCompleta) {
    this.convocatoriaService.convocatoriaSeleccionada = convocatoria;
    this.router.navigate(['/ver-convocatoria']);
  }
  formatearFecha(fecha: any): string {
    const date = new Date(fecha);
    return !isNaN(date.getTime()) ? date.toLocaleDateString('es-CO') : 'No disponible';
  }
  get totalPages(): number {
    const filtradas = this.filtroSeleccionado === 'todos'
      ? this.convocatorias
      : this.convocatorias.filter(c => c.estado === 'Activa');

    return Math.ceil(filtradas.length / this.convoPerPage);
  }

  get paginatedItems() {
    const filtradas = this.filtroSeleccionado === 'todos'
      ? this.convocatorias
      : this.convocatorias.filter(c => this.calcularEstado(c) === 'Activa');

    const start = (this.currentPage - 1) * this.convoPerPage;
    const end = start + this.convoPerPage;
    return filtradas.slice(start, end);
  }
  get cantidadActivas(): number {
    return this.convocatorias.filter(c => this.calcularEstado(c) === 'Activa').length;
  }

  get cantidadInactivas(): number {
    return this.convocatorias.filter(c => this.calcularEstado(c) === 'Inactiva').length;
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
  actualizarVista() {
    let itemsFiltrados = this.filtroSeleccionado === 'todos'
      ? this.convocatorias
      : this.convocatorias.filter(c => this.calcularEstado(c) === 'Activa');
    itemsFiltrados = itemsFiltrados.sort((a, b) => {
      const fechaA = new Date(a.fechaInicio!).getTime();
      const fechaB = new Date(b.fechaInicio!).getTime();

      return this.ordenSeleccionado === 'asc'
        ? fechaA - fechaB
        : fechaB - fechaA;
    });
    this.totalPages1 = Math.ceil(itemsFiltrados.length / this.convoPerPage);
    const start = (this.currentPage - 1) * this.convoPerPage;
    const end = start + this.convoPerPage;
    this.convocatoriasMostradas = itemsFiltrados.slice(start, end);
  }

  seleccionarFiltro(filtro: string) {
    this.filtroSeleccionado = filtro;
    localStorage.setItem('filtroSeleccionado', filtro);
    this.mostrarOpciones = false;
    this.currentPage = 1;
    this.actualizarVista();
  }
  seleccionarOrden(orden: 'asc' | 'desc') {
    this.ordenSeleccionado = orden;
    this.mostrarOpcionesOrden = false;
    this.currentPage = 1;
    this.actualizarVista();
  }
  changePage(event: Event, page: number) {
    event.preventDefault();
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      localStorage.setItem('paginaActual', page.toString());
      this.actualizarVista();
    }
  }
  toggleFiltroOrden() {
    this.mostrarOpcionesOrden = !this.mostrarOpcionesOrden;
  }

  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }

}
