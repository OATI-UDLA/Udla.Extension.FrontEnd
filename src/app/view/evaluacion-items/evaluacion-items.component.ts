import { Component } from '@angular/core';
import { ItemEstandar } from 'src/app/model/Item.model';
import { ItemService } from 'src/app/service/Item.service';
import { ItemStorageService } from 'src/app/service/AlmacenarItemTemp.service';
import { EventEmitter, Output } from '@angular/core';


@Component({
  selector: 'app-evaluacion-items',
  templateUrl: './evaluacion-items.component.html',
  styleUrls: ['./evaluacion-items.component.css']
})
export class EvaluacionItemsComponent {
  nuevoItem = { titulo: '', pregunta: '', puntajeMax: null };
  items: any[] = [];
  cantidadEstudiantes: number = 0;
  puntajeIntegrantes: number = 0;
  ponderadoTotal: number = 0;
  
  currentPage: number = 1; 
  itemsPerPage: number = 10; 

  @Output() itemsGuardados = new EventEmitter<void>();

  rangoIntegrantes = [
    { rango: '4-6', min: 4, max: 6, puntaje: 2 },
    { rango: '8-10', min: 8, max: 10, puntaje: 4 },
    { rango: 'Mayor de 10', min: 11, max: 1000, puntaje: 5 }
  ];
  constructor(
    private itemService: ItemService,
    private itemStorageService: ItemStorageService
  ) {}
  
  guardarItem() {
    if (this.nuevoItem.titulo && this.nuevoItem.puntajeMax != null && this.nuevoItem.puntajeMax > 0) {
      this.items.push({ ...this.nuevoItem });
      this.nuevoItem = { titulo: '', pregunta: '', puntajeMax: null };
  
      this.calcularPonderado();
    }
  }
  eliminarItem(index: number) {
    this.items.splice(index, 1);
  
    this.calcularPonderado();

    if(this.currentPage > this.totalPages){
      this.currentPage = this.totalPages || 1; 
    }
  }
  cerrarModal() {
    const modal = document.querySelector('#modalParametrizarItems') as any;
    if (modal && (window as any).bootstrap) (window as any).bootstrap.Modal.getInstance(modal)?.hide();
  }


calcularPuntajeIntegrantes() {
  const valor = this.cantidadEstudiantes;
  const regla = this.rangoIntegrantes.find(r => valor >= r.min && valor <= r.max);
  this.puntajeIntegrantes = regla ? regla.puntaje : 0;
}
reglasEstudiantes: any[] = [];

cargarItemsEstandar(): void {
  this.itemService.getItemsEstandar().subscribe({
    next: (itemsEstandar: ItemEstandar[]) => {
      const itemsConvertidos = itemsEstandar.map(estandar => ({
        titulo: estandar.titulo,
        pregunta: estandar.pregunta,
        puntajeMax: 0,
        puntajeMin: 0,
        esEstandar: true 
      }));

      this.items = [...this.items, ...itemsConvertidos];

      this.mostrarToastSuccess();
    },
    error: (err) => {
      console.error('❌ Error al traer los ítems estandar:', err);
      alert('Error al traer ítems estandar');
    }
  });
}
calcularPonderado() {
  this.ponderadoTotal = this.items.reduce((total, item) => total + (item.puntajeMax || 0), 0);
}
mostrarToastSuccess() {
  const toastEl = document.getElementById('toastSuccess');
  if (toastEl) {
    const toast = new (window as any).bootstrap.Toast(toastEl);
    toast.show();
  }
}
mostrarErrorPonderado() {
  const modalEl = document.getElementById('modalPonderadoIncorrecto');
  const modal = new (window as any).bootstrap.Modal(modalEl!);
  modal.show();
}
guardarTodo() {
  const tienePuntajeInvalido = this.items.some(item => !item.puntajeMax || item.puntajeMax <= 0);

  if (tienePuntajeInvalido) {
    this.mostrarErrorPonderadoCustom("Todos los ítems deben tener un puntaje mayor a 0.");
    return;
  }

  if (this.ponderadoTotal !== 100) {
    this.mostrarErrorPonderadoCustom("La suma total del ponderado debe ser exactamente 100.");
    return;
  }

  const modalCargandoEl = document.getElementById('modalCargando');
  const modalCargando = new (window as any).bootstrap.Modal(modalCargandoEl!);
  modalCargando.show();

  setTimeout(() => {
    modalCargando.hide(); 

    this.itemStorageService.setItems(this.items);
    this.itemsGuardados.emit(); // 🔔 Notifica al padre que se guardaron los ítems


    this.mostrarModalGuardado();

    setTimeout(() => {
      const modal = document.querySelector('#modalParametrizarItems') as any;
      if (modal && (window as any).bootstrap) (window as any).bootstrap.Modal.getInstance(modal)?.hide();
      this.limpiarBackdrop(); 
    }, 2000);

  }, 2000);
}

mostrarErrorPonderadoCustom(mensaje: string) {
  const modalEl = document.getElementById('modalErrorItems');
  const modalBody = document.getElementById('modalErrorItemsBody');

  if (modalBody) {
    modalBody.textContent = mensaje;
  }

  const modal = new (window as any).bootstrap.Modal(modalEl!);
  modal.show();
}
mostrarModalGuardado() {
  const modalEl = document.getElementById('modalGuardado');
  const modal = new (window as any).bootstrap.Modal(modalEl!);
  modal.show();
  setTimeout(() => {
    modal.hide();

    this.limpiarBackdrop();
  }, 2000);
}

  limpiarBackdrop() {
    const backdrops = document.querySelectorAll('.modal-backdrop.show');
    backdrops.forEach(b => b.parentNode?.removeChild(b));
  }

get totalPages(): number{
  return Math.ceil(this.items.length / this.itemsPerPage);
}
get paginatedItems(){
  const start = (this.currentPage - 1 ) * this.itemsPerPage;
  const end = start + this.itemsPerPage;
  return this.items.slice(start, end)
}
changePage(event: Event, page: number) {
  event.preventDefault(); // <-- Esto es lo que evita que navegue
  if (page >= 1 && page <= this.totalPages) {
    this.currentPage = page;
  }
}

}
