import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { LoginRequest } from 'src/app/model/LoginRequest.model';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { Usuario } from 'src/app/model/Usuario.model';
import { PermisoRol } from 'src/app/model/Rol.model';
import { PermisosService } from 'src/app/service/Permisos.service';
import { MenuItem } from 'src/app/model/MenuItem.model';
import { Permisos } from 'src/app/model/Permisos.model';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Router } from '@angular/router';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent implements OnInit {
  @ViewChild('dropdownButton') dropdownButton!: ElementRef;
  isSidebarVisible: boolean = true;
  isMobile: boolean = false;
  isSidebarReduced: boolean = false;
  currentYear: number = new Date().getFullYear();

  private readonly MOBILE_BREAKPOINT = 768;
  pegE_ID: number = 0;
  nombreUsuario: string = '';
  usuarioCorreo: string = '';
  usuarioTelefono: string = '';
  usuarioDocumento: string = '';

  estadosDisponibles: string[] = [];
  estadosSeleccionados: string = '';

  acordeonEstado: { [key: string]: boolean } = {};
  rolUsuario: string = '';
  rolesDelUsuario: PermisoRol[] = [];
  permisosUsuario: Permisos[] = [];
  menuFiltrado: MenuItem[] = [];
  menuCompleto: MenuItem[] = [
    {
      titulo: 'Convocatorias',
      permisosRequeridos: [9, 16],
      submenus: [
        { titulo: 'Crear Convocatoria', ruta: '/crear-convocatoria', permisosRequeridos: [9] },
        { titulo: 'Ver Convocatorias', ruta: '/ver-convocatorias', permisosRequeridos: [16] },
      ]
    },
    {
      titulo: 'Grupos',
      permisosRequeridos: [19, 20],
      submenus: [
        { titulo: 'Inscribir Grupo', ruta: '/inscripcion-grupo', permisosRequeridos: [19] },
        { titulo: 'Ver Grupo', ruta: '/VerGrupo', permisosRequeridos: [20] },
      ]
    },
    {
      titulo: 'Proyectos',
      permisosRequeridos: [38, 30],
      submenus: [
        { titulo: 'Inscripciones Grupos', ruta: '/inscripciones-grupos', permisosRequeridos: [30] },
        { titulo: 'Gestionar Proyecto', ruta: '/gestionar-proyecto', permisosRequeridos: [38] },
      ]
    },
    {
      titulo: 'Indicadores de Cobertura',
      ruta: '/IndicadoresCobertura',
      permisosRequeridos: [25],
    },
    {
      titulo: 'Reportes',
      ruta: '/reportes',
      permisosRequeridos: [33],
    },
    {
      titulo: 'Configuración',
      ruta: '/Configuracion',
      permisosRequeridos: [4, 1],
    },
  ];
  configuracion = {
    aplazamientosMaximos: 1
  };
  convocatorias: ConvocatoriaCompleta[] = [];
  convocatoriaSeleccionada: ConvocatoriaCompleta | null = null;
  fechaInicioEditada: string = '';
  fechaFinEditada: string = '';
  archivoJustificacion: File | null = null;
  opcion: string = 'aplazar';
  sugerencia: string = '';


  constructor(private menuService: MenuService, private usuarioService: UsuarioService,
    private permisosService: PermisosService,
    private modalService: NgbModal,
    private router: Router,
    private convocatoriaService: ConvocatoriaService
  ) { }
  login() {
    const credentials: LoginRequest = {
      correo: 'f.verastegui@udla.edu.co',
      contraseña: '12334554'
    };

    this.usuarioService.loginUsuario(credentials).subscribe({
      next: (response) => {
        this.pegE_ID = response.usuario.pegE_ID;
        this.nombreUsuario = response.usuario.nombre;
        this.usuarioTelefono = response.usuario.telefono;
        this.usuarioDocumento = response.usuario.documento;

        localStorage.setItem('pege_id', this.pegE_ID.toString());
        localStorage.setItem('documento', this.usuarioDocumento);
        localStorage.setItem('nombre', this.nombreUsuario);

        this.permisosService.ObtenerPermisoRolUsuario(this.pegE_ID).subscribe({
          next: (data) => {
            this.rolesDelUsuario = data;
            this.estadosDisponibles = data.map(r => r.nombreRol);
            this.estadosSeleccionados = this.estadosDisponibles[0];
            this.onRolSeleccionado();
          },
          error: (err) => {
            console.error('Error al obtener los permisos:', err);
          }
        });
      },
      error: (error) => {
        console.error('Error al iniciar sesión:', error);
      }
    });
  }
  onRolSeleccionado(): void {
    const rolSeleccionado = this.rolesDelUsuario.find(r => r.nombreRol === this.estadosSeleccionados);
    if (rolSeleccionado) {
      this.rolUsuario = rolSeleccionado.nombreRol;
      this.permisosUsuario = rolSeleccionado.permisos;
      this.permisosService.actualizarPermisos(this.permisosUsuario);
      this.filtrarMenuPorPermisos();
      this.router.navigate(['/principal']);

    }
  }
    abrirConfiguracion(modalRef: any) {
      this.modalService.open(modalRef, { centered: true, windowClass: 'modal-expandido' });
    }

  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.dropdownButton) {
        console.log(this.dropdownButton.nativeElement);
      }
    });
  }
  ngOnInit() {
    this.updateSidebarVisibility();
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    if (window.innerWidth < 768) {
      this.isSidebarVisible = true;
      this.isMobile = true;
    }
    this.login();
    this.actualizarClasesBody();
    this.convocatoriaService.obtenerConvocatorias().subscribe({
      next: (data) => this.convocatorias = data,
      error: (err) => console.error('Error al cargar convocatorias', err)
    });
  }
  @HostListener('window:resize')
  onResize() {
    this.updateSidebarVisibility();
  }
  private updateSidebarVisibility() {
    this.isMobile = window.innerWidth <= this.MOBILE_BREAKPOINT;
    this.isSidebarVisible = !this.isMobile || this.isSidebarVisible;
    this.actualizarClasesBody();

  }
  /**
   * Alterna la visibilidad del menú lateral.
   * @param event (opcional) Evento del clic para detener propagación si es necesario.
   */
  toggleSidebar(event?: Event) {
    if (event) {
      event.stopPropagation();
    }

    this.isSidebarVisible = !this.isSidebarVisible;
    this.menuService.toggleSidebar();
    this.actualizarClasesBody();

  }
  isConvocatoriasOpen = false;
  isProyectosOpen = false;
  isGrupoOpen = false;
  toggleAccordion(accordion: string) {
    if (accordion === 'convocatorias') {
      this.isConvocatoriasOpen = !this.isConvocatoriasOpen;
      if (this.isConvocatoriasOpen) {
        this.isProyectosOpen = false;
        this.isGrupoOpen = false;
      }
    } else if (accordion === 'proyectos') {
      this.isProyectosOpen = !this.isProyectosOpen;
      if (this.isProyectosOpen) {
        this.isConvocatoriasOpen = false;
        this.isGrupoOpen = false;
      }
    } else if (accordion === 'grupos') {
      this.isGrupoOpen = !this.isGrupoOpen;
      if (this.isGrupoOpen) {
        this.isProyectosOpen = false;
        this.isConvocatoriasOpen = false;
      }
    }
  }
  reloadPage(): void {
    this.router.navigate(['/principal']).then(() => {
      window.location.reload();
    }).catch((err: unknown) => console.error('Error en la navegación:', err));
  }
  private actualizarClasesBody() {
    document.body.classList.remove('menu-open', 'menu-reduced', 'menu-hidden');

    if (!this.isSidebarVisible) {
      document.body.classList.add('menu-hidden');
    } else if (this.isSidebarReduced) {
      document.body.classList.add('menu-reduced');
    } else {
      document.body.classList.add('menu-open');
    }
  }
  cargarRolesDelUsuario() {
    this.permisosService.ObtenerPermisoRolUsuario(this.pegE_ID).subscribe({
      next: (data) => {
        this.permisosUsuario = data.flatMap(rol => rol.permisos)
          .filter(p => !!p && p.idPermiso !== null);

        this.permisosService.actualizarPermisos(this.permisosUsuario);

        const primerRol = data[0]?.nombreRol || 'SinRol';
        this.rolUsuario = primerRol;

        this.filtrarMenuPorPermisos();
      },
      error: (err) => {
        console.error('Error al obtener los permisos:', err);
      }
    });
  }
  guardarConfiguracion() {
    console.log('Configuración guardada:', this.configuracion);
  }
  filtrarMenuPorPermisos() {
    if (!this.permisosUsuario || this.permisosUsuario.length === 0) {
      this.menuFiltrado = [];

      this.router.navigate(['/principal']);
      return;
    }

    const permisosSet = new Set(this.permisosUsuario.map(p => p.idPermiso));

    this.menuFiltrado = this.menuCompleto
      .map(menu => {
        const submenusFiltrados = menu.submenus?.filter(sub =>
          sub.permisosRequeridos.some(permiso => permisosSet.has(permiso))
        ) || [];

        const tienePermisoMenu = menu.permisosRequeridos.some(permiso => permisosSet.has(permiso));

        if (tienePermisoMenu || submenusFiltrados.length > 0) {
          return {
            ...menu,
            submenus: submenusFiltrados
          };
        }
        return null;
      })
      .filter(menu => menu !== null) as MenuItem[];

    if (this.menuFiltrado.length === 0) {
      this.router.navigate(['/principal']);
    }
  }
  toggleDynamicAccordion(titulo: string) {
    this.acordeonEstado[titulo] = !this.acordeonEstado[titulo];
    Object.keys(this.acordeonEstado).forEach(key => {
      if (key !== titulo) {
        this.acordeonEstado[key] = false;
      }
    });
  }
  isAccordionOpen(titulo: string): boolean {
    return this.acordeonEstado[titulo] === true;
  }
  activarEdicion(): void {
    if (this.convocatoriaSeleccionada) {
      this.fechaInicioEditada = this.convocatoriaSeleccionada.fechaInicio.split('T')[0];
      this.fechaFinEditada = this.convocatoriaSeleccionada.fechaFin.split('T')[0];
    }
  }
  cargarArchivoJustificacion(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.archivoJustificacion = input?.files?.[0] || null;
  }
  guardarCambios(): void {
    if (!this.convocatoriaSeleccionada || !this.fechaInicioEditada || !this.fechaFinEditada) return;

    const formData = new FormData();
    formData.append('idConvocatoria', this.convocatoriaSeleccionada.idConvocatoria.toString());
    formData.append('fechaInicio', this.fechaInicioEditada);
    formData.append('fechaFin', this.fechaFinEditada);
    if (this.archivoJustificacion) {
      formData.append('anexo', this.archivoJustificacion);
    }


  }

}
