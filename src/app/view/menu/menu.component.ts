import { Component, ElementRef, HostListener, OnInit, TemplateRef, ViewChild } from '@angular/core';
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
import { SolicitudCambioLiderDto } from 'src/app/model/SolicitudCambioLider.model';
import { SolicitudCambioLiderService } from 'src/app/service/SolicitudCambioLiderService.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';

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
  documentoSeleccionadoBase64: SafeResourceUrl | null = null;
  mostrarVisorDocumento: boolean = false;
  acordeonEstado: { [key: string]: boolean } = {};
  rolUsuario: string = '';
  mensajeAlerta: string | null = null;
  tipoAlerta: 'success' | 'danger' = 'success';
  rolesDelUsuario: PermisoRol[] = [];
  permisosUsuario: Permisos[] = [];
  menuFiltrado: MenuItem[] = [];
  ultimaConvocatoriaAplazada: number | null = null;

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
        { titulo: 'Inscribir Grupo', ruta: '/inscripcion-grupo', permisosRequeridos: [19], },
        { titulo: 'Ver Grupo', ruta: '/VerGrupo', permisosRequeridos: [20] },
      ]
    },
    {
      titulo: 'Proyectos',
      permisosRequeridos: [38, 30],
      submenus: [
        { titulo: 'Inscripciones Grupos', ruta: '/inscripciones-grupos', permisosRequeridos: [30] },
        { titulo: 'Gestionar Proyecto', ruta: '/gestionar-proyecto', permisosRequeridos: [38], requiereSerLider: true },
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
  archivoJustificacion?: File;
  opcion: string = 'aplazar';
  sugerencia: string = '';
  esLider: boolean = false;
  solicitudesCambioLider: any[] = [];

  constructor(private menuService: MenuService, private usuarioService: UsuarioService,
    private permisosService: PermisosService,
    private modalService: NgbModal,
    private router: Router,
    private convocatoriaService: ConvocatoriaService,
    private solicitudCambioLiderService: SolicitudCambioLiderService,
    private sanitizer: DomSanitizer,
    private grupoService: InscripcionGrupoService,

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

            this.esLiderDeGrupo().then(resultado => {
              this.esLider = resultado;
              this.onRolSeleccionado();
            });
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

  tienePermiso(id: number): boolean {
    return this.permisosUsuario.some(p => p.idPermiso === id);
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.dropdownButton) {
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

    this.esLiderDeGrupo().then(resultado => {
      this.esLider = resultado;
      this.filtrarMenuPorPermisos();
    });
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
  filtrarMenuPorPermisos() {
    if (!this.permisosUsuario || this.permisosUsuario.length === 0) {
      this.menuFiltrado = [];
      this.router.navigate(['/principal']);
      return;
    }

    const permisosSet = new Set(this.permisosUsuario.map(p => p.idPermiso));

    this.menuFiltrado = this.menuCompleto
      .map(menu => {
        const submenusFiltrados = menu.submenus?.filter(sub => {
          const tienePermiso = sub.permisosRequeridos.some(permiso => permisosSet.has(permiso));
          const pasaLider = !sub.requiereSerLider || this.esLider;

          return tienePermiso || (sub.requiereSerLider && this.esLider);
        }) || [];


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

  cargarSolicitudesCambioLider() {
    const documento = (localStorage.getItem('documento') || '').trim();
    if (!documento) {
      console.error('No hay documento en localStorage');
      this.solicitudesCambioLider = [];
      return;
    }

    this.solicitudCambioLiderService.obtenerSolicitudes(documento).subscribe({
      next: (data) => this.solicitudesCambioLider = data,
      error: (err) => console.error('Error al obtener solicitudes de cambio de líder', err)
    });
  }

  abrirModalConfiguracion(modalRef: TemplateRef<any>) {
    this.opcion = 'aplazar';
    this.cargarSolicitudesCambioLider();

    this.modalService.open(modalRef, {
      centered: true,
      windowClass: 'modal-expandido',
      backdrop: 'static',
      size: 'lg'
    });
  }
  abrirDocumento(base64: string) {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);

    this.documentoSeleccionadoBase64 = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl);
    this.mostrarVisorDocumento = true;
  }
  cerrarVisorDocumento() {
    this.documentoSeleccionadoBase64 = null;
    this.mostrarVisorDocumento = false;
  }
  aceptarSolicitud(solicitud: any) {
    const documentoSesion = (localStorage.getItem('documento') || '').trim();
    if (!documentoSesion) {
      this.mostrarAlerta('No se encontró el documento del usuario en sesión.', 'danger');
      return;
    }

    const comando = {
      idSolicitud: solicitud.idSolicitud,
      accion: 'Aceptar',
      documentoSesion
    };
    this.solicitudCambioLiderService.procesarSolicitudCambioLider(comando).subscribe({
      next: (res) => {
        this.mostrarAlerta(res?.mensaje ?? 'Solicitud procesada', 'success');
        this.cargarSolicitudesCambioLider();
      },
      error: (err) => {
        console.error('Error al aceptar la solicitud:', err);
        alert(err.error?.mensaje || 'Error al procesar la solicitud');
      }
    });
  }
  rechazarSolicitud(solicitud: any) {
    const documentoSesion = (localStorage.getItem('documento') || '').trim();
    if (!documentoSesion) {
      this.mostrarAlerta('No se encontró el documento del usuario en sesión.', 'danger');
      return;
    }
    const comando = {
      idSolicitud: solicitud.idSolicitud,
      accion: 'Rechazar',
      documentoSesion
    };

    this.solicitudCambioLiderService.procesarSolicitudCambioLider(comando).subscribe({
      next: (res) => {
        this.mostrarAlerta(res?.mensaje ?? 'Solicitud procesada', 'success');
        this.cargarSolicitudesCambioLider();
      },
      error: (err) => {
        console.error('Error al rechazar la solicitud:', err);
        this.mostrarAlerta('Error al procesar la solicitud', 'danger');
      }
    });
  }

  mostrarAlerta(mensaje: string, tipo: 'success' | 'danger' = 'success') {
    this.mensajeAlerta = mensaje;
    this.tipoAlerta = tipo;

    setTimeout(() => {
      this.mensajeAlerta = null;
    }, 4000);
  }

  cerrarAlerta() {
    this.mensajeAlerta = null;
  }

  private async esLiderDeGrupo(): Promise<boolean> {
    const documento = localStorage.getItem('documento');
    if (!documento) return false;

    try {
      const grupos = await firstValueFrom(this.grupoService.obtenerHistorialGrupo(documento));
      const grupoMasReciente = grupos.sort((a, b) => b.idGrupo - a.idGrupo)[0];

      if (!grupoMasReciente) return false;

      const lider = grupoMasReciente.internos.find((i: any) => i.esLider);
      return lider?.documento === documento;
    } catch (error) {
      console.error('Error al consultar si es líder:', error);
      return false;
    }
  }
  cargarArchivoJustificacion(ev: Event) {
    const input = ev.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.archivoJustificacion = input.files[0];
    } else {
      this.archivoJustificacion = undefined;
    }
  }
  onSeleccionConvocatoriaChange() {
    if (!this.convocatoriaSeleccionada) {
      this.fechaInicioEditada = '';
      this.fechaFinEditada = '';
      return;
    }
    const fi = new Date(this.convocatoriaSeleccionada.fechaInicio);
    const ff = new Date(this.convocatoriaSeleccionada.fechaFin);

    const toYMD = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    this.fechaInicioEditada = toYMD(fi);
    this.fechaFinEditada = toYMD(ff);
  }

  aplazarConvocatoria() {
    if (!this.convocatoriaSeleccionada) return;
    this.convocatoriaService.aplazarConvocatoria({
      idConvocatoria: this.convocatoriaSeleccionada.idConvocatoria,
      nuevaFechaInicio: this.fechaInicioEditada || undefined,
      nuevaFechaFin: this.fechaFinEditada,
      archivo: this.archivoJustificacion!
    }).subscribe({
      next: r => {
        this.ultimaConvocatoriaAplazada = this.convocatoriaSeleccionada!.idConvocatoria;
        this.mostrarAlerta('Convocatoria aplazada correctamente', 'success');

        this.convocatoriaSeleccionada = null;
        this.fechaInicioEditada = '';
        this.fechaFinEditada = '';
        this.archivoJustificacion = undefined;
      },
      error: e => {
        console.error(e);
      }
    });
  }


}
