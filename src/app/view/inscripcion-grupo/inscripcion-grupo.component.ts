import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { AreaTrabajo } from 'src/app/model/AreaTrabajo.model';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { MenuService } from 'src/app/service/menu.service';
import { UsuarioService } from 'src/app/service/Usuario.service';
declare var bootstrap: any;
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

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

  areasTrabajo: AreaTrabajo[] = [];
  selectedAreaTrabajo: number | null = null;

  busquedaUsuario: string = '';
  usuariosEncontrados: any[] = [];
  usuarioSeleccionado: any = null;

  private busquedaSubject = new Subject<string>();

  constructor(private menuService: MenuService,
    private AreaTrabajoService: AreaTrabajoService,
    private usuariosService: UsuarioService
  ) { }

  ngOnInit() {
     this.busquedaSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe((termino: string) => {
        if (termino.trim() === '') {
          this.usuariosEncontrados = [];
          return;
        }

        this.usuariosService.buscarUsuariosPorPrefijo(termino).subscribe(
          (usuarios) => {
            this.usuariosEncontrados = usuarios;
          },
          (error) => {
            console.error('Error al buscar usuarios:', error);
            this.usuariosEncontrados = [];
          }
        );
      });
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.AreaTrabajoService.obtenerAreasTrabajo().subscribe(
      (areas: AreaTrabajo[]) => {
        this.areasTrabajo = areas;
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
 buscarUsuario() {
    this.busquedaSubject.next(this.busquedaUsuario);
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
    seleccionarUsuario(usuario: any) {
    this.usuarioSeleccionado = usuario;
    this.busquedaUsuario = usuario.nommbreCompleto;
    this.usuariosEncontrados = [];
    this.busquedaUsuario = usuario.nommbreCompleto;
  }


}