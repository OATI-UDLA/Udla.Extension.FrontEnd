import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
declare var bootstrap: any;

@Component({
  selector: 'app-inscripcion-grupo',
  templateUrl: './inscripcion-grupo.component.html',
  styleUrls: ['./inscripcion-grupo.component.css']
})
export class InscripcionGrupoComponent implements OnInit, AfterViewInit {
  @ViewChild('modalBienvenida') modalBienvenidaRef!: ElementRef;

  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  router: any;
  mostrarFormularioExterno = false;


  constructor(private menuService: MenuService) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
  }
  openModalVolver() {
    const modalElement = document.getElementById('modalConfirmarSalida');
    if (modalElement) {
      const modal = new bootstrap.Modal(modalElement, {
        keyboard: false
      });
      modal.show();
    }
  }
  openModalGuardar() {
    const modalElement = document.getElementById('modalConfirmarGuardado');
    if (modalElement) {
      const modal = new bootstrap.Modal(modalElement, {
        keyboard: false
      });
      modal.show();
    }
  }
  ngAfterViewInit(): void {
    const modal = new bootstrap.Modal(this.modalBienvenidaRef.nativeElement);
    modal.show();
    setTimeout(() => {
      modal.hide();
    }, 4000);
  }
  guardarCambios() {

  }

  Salir() {
    this.router.navigate(['/principal']);
  }
  selectedOption: string = "";
  selectedOptions: string[] = [];

  updateBox() {
    if (this.selectedOption && !this.selectedOptions.includes(this.selectedOption)) {
      this.selectedOptions.push(this.selectedOption);
    }
    this.selectedOption = "";
  }

  removeOption(index: number) {
    this.selectedOptions.splice(index, 1);
  }
  nuevoObjetivo: string = '';
  objetivosSeleccionados: string[] = [];

  agregarObjetivo() {
    const objetivo = this.nuevoObjetivo.trim();
    if (objetivo) {
      this.objetivosSeleccionados.push(objetivo);
      this.nuevoObjetivo = '';
    }
  }

  eliminarObjetivo(index: number) {
    this.objetivosSeleccionados.splice(index, 1);
  }
  abrirModalIntegranteExterno() {
    const modalElement = document.getElementById('modalIntegranteExterno');
    if (modalElement) {
      const modal = new bootstrap.Modal(modalElement);
      modal.show();
    }
  }


}