import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { Convocatoria } from 'src/app/model/Convocatoria.model';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';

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
  convoPerPage: number = 6; 

  constructor(
    private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService
  ) {}

  ngOnInit() {
    const savedFilter = localStorage.getItem('filtroSeleccionado');
    const savedPage = localStorage.getItem('paginaActual');
  
    this.filtroSeleccionado = savedFilter || 'activos';
    this.currentPage = savedPage ? parseInt(savedPage) : 1;
  
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.cargarConvocatorias();
  }

  cargarConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe(
      (data: ConvocatoriaCompleta[]) => {
        console.log('📦 Convocatorias recibidas del backend:', data); 
        const fechaActual = new Date();

        this.convocatorias = data.map(convocatoria => {
          const fechaInicio = convocatoria.fechaInicio ? new Date(convocatoria.fechaInicio) : null;
          const fechaFin = convocatoria.fechaFin ? new Date(convocatoria.fechaFin) : null;
          
          const nuevaConvocatoria = {
            ...convocatoria,
            estado: (fechaInicio && fechaFin && fechaActual >= fechaInicio && fechaActual <= fechaFin)
              ? 'Activa'
              : 'Inactiva'
          };
          

          if (nuevaConvocatoria.estado === 'Inactiva' && convocatoria.estado === '1' && convocatoria.idConvocatoria !== undefined) {
            this.actualizarEstadoConvocatoria(convocatoria.idConvocatoria, 0);
          }
          return nuevaConvocatoria;
        }).sort((a, b) => new Date(b.fechaInicio!).getTime() - new Date(a.fechaInicio!).getTime());;
      },
      (error) => {
        console.error('Error al cargar las convocatorias:', error);
      }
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
    window.location.href = '/principal';
  }

  toggleFiltro() {
    this.mostrarOpciones = !this.mostrarOpciones;
  }

  seleccionarFiltro(filtro: string) {
    this.filtroSeleccionado = filtro;
    localStorage.setItem('filtroSeleccionado', filtro); 
    this.mostrarOpciones = false;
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

changePage(event: Event, page: number){
  event.preventDefault();
  if(page >= 1 && page <= this.totalPages){
    this.currentPage = page; 
    localStorage.setItem('paginaActual', page.toString());
}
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


}
