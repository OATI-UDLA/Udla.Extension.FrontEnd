import { Component, OnInit } from '@angular/core';
import { AsignarRolUsuario } from 'src/app/model/AsignarUsuarioRol.model';
import { PermisoRol, Rol } from 'src/app/model/Rol.model';
import { RolConConteoUsuarios } from 'src/app/model/RolConConteoUsuarios.model';
import { MenuService } from 'src/app/service/menu.service';
import { PermisosService } from 'src/app/service/Permisos.service';
import { UsuarioService } from 'src/app/service/Usuario.service';

@Component({
  selector: 'app-RolesPermisos',
  templateUrl: './RolesPermisos.component.html',
  styleUrls: ['./RolesPermisos.component.css']
})
export class RolesPermisosComponent implements OnInit {
  isSidebarReduced: boolean = false;
  mostrarModal = false;
  mostrarModalEditar = false;
  nuevoRol = { nombre: '', color: '', todosLosPermisos: false };
  colores = ['#f44336', '#2196f3', '#4caf50', '#ffeb3b', '#9c27b0', '#e91e63'];
  private requestId = 0;
  mostrarResultados = false;
  rolesConUsuarios: RolConConteoUsuarios[] = [];
  mostrarModalUsuariosRol = false;
  usuariosDelRol: any[] = [];
  rolSeleccionadoParaUsuarios: any = null;
  mostrarModalCambioRol: boolean = false;
  usuarioParaCambio: any = null;
  nuevoRolSeleccionadoId: number | null = null;

  busquedaUsuario: string = '';
  usuariosEncontrados: any[] = [];
  usuarioSeleccionado: any = null;

  permisos: any[] = [];

  rolEditable: any = {};

  rolesPorPagina: number = 4;
  paginaActual: number = 1;
  rolesPaginados: PermisoRol[] = [];
  roles: PermisoRol[] = [];
  rolesFiltrados: PermisoRol[] = [];
  selectedRol: any = null;
  busquedaRol: string = '';

  alertaVisible: boolean = false;
  alertaMensaje: string = '';
  alertaTipo: 'success' | 'danger' | 'warning' = 'success';

  usuarioDesactivar: any = null;
  idRolDesactivar: number | null = null;

  intervaloConteo: any;
  itemMasUtilizado: string = '';
  itemMayorPuntaje: string = '';
  puedeVerRoles: boolean = false;
  puedeCrearRol: boolean = false;
  puedeEditarRol: boolean = false;
  puedeEliminarRol: boolean = false;
  puedeAsignarRol: boolean = false;
  puedeCambiarRol: boolean = false;
  puedeDesactivarRol: boolean = false;

  constructor(private menuService: MenuService,
    private usuariosService: UsuarioService,
    private permisosService: PermisosService
  ) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    const permisosLocales = localStorage.getItem('permisos');
    if (permisosLocales) {
      this.permisosService.actualizarPermisos(JSON.parse(permisosLocales));
    }

    this.permisosService.permisos$.subscribe((permisos) => {
      const ids = permisos.map(p => p.idPermiso);
      this.puedeVerRoles = ids.includes(4);
      this.puedeCrearRol = ids.includes(5);
      this.puedeEditarRol = ids.includes(7);
      this.puedeEliminarRol = ids.includes(8);
      this.puedeAsignarRol = ids.includes(6);
      this.puedeCambiarRol = ids.includes(36);
      this.puedeDesactivarRol = ids.includes(37);

    });

    this.permisosService.ObtenerPermisoRol().subscribe((data) => {
      this.roles = data;
      this.rolesFiltrados = this.roles;
      this.actualizarRolesPaginados();
      this.cargarRolesYConteo();
    });

    this.intervaloConteo = setInterval(() => {
      this.cargarRolesYConteo();
    }, 10000);

    this.obtenerPermisos();
  }
  obtenerPermisos() {
    this.permisosService.ObtenerPermisos().subscribe(
      (permisos) => {
        this.permisos = permisos.map(p => ({
          ...p,
          seleccionado: false
        }));
      },
      (error) => {
        console.error('Error al obtener permisos:', error);
      }
    );
  }

  toggleTodosLosPermisos() {
    this.permisos.forEach(permiso => {
      permiso.seleccionado = this.nuevoRol.todosLosPermisos;
    });
  }

  abrirModalNuevoRol() {
    this.mostrarModal = true;
    this.mostrarModalEditar = false;
  }

  cerrarModal() {
    this.mostrarModal = false;
    this.mostrarModalEditar = false;
    this.alertaVisible = false;
    this.alertaMensaje = '';
  }
  seleccionarColor(color: string) {
    if (this.mostrarModal) {
      this.nuevoRol.color = color;
    } else if (this.mostrarModalEditar) {
      this.rolEditable.colorHex = color;
    }
  }

  guardarRol() {
    const permisosSeleccionados = this.permisos
      .filter(p => p.seleccionado)
      .map(p => p.idPermiso);

    if (!this.nuevoRol.nombre || !this.nuevoRol.color || permisosSeleccionados.length === 0) {
      this.mostrarAlerta('Debe completar el nombre, seleccionar un color y al menos un permiso.', 'warning');
      setTimeout(() => {
        this.alertaVisible = false;
      }, 2000);
      return;
    }

    const rolData: Rol = {
      nombre: this.nuevoRol.nombre,
      colorHex: this.nuevoRol.color,
      permisos: permisosSeleccionados
    };

    this.permisosService.crearRol(rolData).subscribe({
      next: (res) => {
        this.mostrarAlerta('Rol creado exitosamente.', 'success');

        this.permisosService.ObtenerPermisoRol().subscribe((data) => {
          this.roles = data;
          this.rolesFiltrados = this.roles;
          this.cargarRolesYConteo();
        });

        setTimeout(() => {
          this.cerrarModal();
          this.resetNuevoRol();
          this.alertaVisible = false;
        }, 1000);

      },
      error: (err) => {
        console.error('Error al crear rol', err);
        this.mostrarAlerta('Hubo un error al crear el rol.', 'danger');
      }
    });
  }
  resetNuevoRol() {
    this.nuevoRol = { nombre: '', color: '', todosLosPermisos: false };
    this.permisos.forEach(p => p.seleccionado = false);
  }
  buscarUsuario() {
    const q = this.busquedaUsuario.trim();
    if (!q) {
      this.usuariosEncontrados = [];
      this.mostrarResultados = false;
      return;
    }

    const myId = ++this.requestId;
    this.mostrarResultados = true;

    this.usuariosService.buscarUsuariosPorPrefijo(q).subscribe({
      next: (usuarios) => {
        if (myId !== this.requestId) return;
        this.usuariosEncontrados = usuarios || [];
        this.mostrarResultados = this.usuariosEncontrados.length > 0;
      },
      error: () => {
        if (myId !== this.requestId) return;
        this.usuariosEncontrados = [];
        this.mostrarResultados = false;
      }
    });
  }

  seleccionarUsuario(usuario: any) {
    this.usuarioSeleccionado = usuario;
    this.busquedaUsuario = usuario.nombreCompleto || usuario.nommbreCompleto;
    this.usuariosEncontrados = [];
    this.mostrarResultados = false;
    this.requestId++;
  }

  tienePermisosSeleccionados(): boolean {
    return this.permisos.some(p => p.seleccionado);
  }


  mostrarAlerta(mensaje: string, tipo: 'success' | 'danger' | 'warning') {
    this.alertaMensaje = mensaje;
    this.alertaTipo = tipo;
    this.alertaVisible = true;
    setTimeout(() => {
      this.alertaVisible = false;
    }, 2000)
  }

  seleccionarRol(rol: any): void {
    this.selectedRol = rol;
  }
  buscarRol() {
    if (this.busquedaRol.trim() === '') {
      this.rolesFiltrados = this.roles;
    } else {
      this.rolesFiltrados = this.roles.filter(rol =>
        rol.nombreRol.toLowerCase().includes(this.busquedaRol.toLowerCase())
      );
    }
    this.paginaActual = 1;
    this.actualizarRolesPaginados();
  }
  actualizarRolesPaginados(): void {
    const startIndex = (this.paginaActual - 1) * this.rolesPorPagina;
    const endIndex = startIndex + this.rolesPorPagina;
    this.rolesPaginados = this.rolesFiltrados.slice(startIndex, endIndex);
  }
  cambiarPagina(pagina: number): void {
    if (pagina > 0 && pagina <= Math.ceil(this.rolesFiltrados.length / this.rolesPorPagina)) {
      this.paginaActual = pagina;
      this.actualizarRolesPaginados();
    }
  }
  totalPages(): number {
    return Math.ceil(this.rolesFiltrados.length / this.rolesPorPagina);
  }

  abrirModalEditarRol(rol: any) {
    this.rolEditable = JSON.parse(JSON.stringify(rol));
    this.rolEditable.colorHex = rol.colorHex;
    if (rol.permisos) {
      this.permisos.forEach(permiso => {
        permiso.seleccionado = rol.permisos.some((p: { idPermiso: number }) => p.idPermiso === permiso.idPermiso);
      });
    }
    this.mostrarModalEditar = true;
    this.mostrarModal = false;
  }
  guardarRolEdicion() {
    const permisosSeleccionados = this.permisos
      .filter(p => p.seleccionado)
      .map(p => p.idPermiso);

    if (!this.rolEditable.nombreRol || permisosSeleccionados.length === 0) {
      this.mostrarAlerta('Debe completar el nombre y seleccionar al menos un permiso.', 'warning');
      setTimeout(() => {
        this.alertaVisible = false;
      }, 2000);
      return;
    }
    const rolData: PermisoRol = {
      idRol: this.rolEditable.idRol,
      nombreRol: this.rolEditable.nombreRol,
      colorHex: this.rolEditable.colorHex,
      permisos: permisosSeleccionados,
      cantidadUsuarios: this.rolEditable.cantidadUsuarios || 0
    };
    this.permisosService.editarRol(rolData).subscribe({
      next: (res) => {
        this.mostrarAlerta('Rol editado con exito', 'success');
        this.cargarRolesYConteo();
        this.permisosService.ObtenerPermisoRol().subscribe((data) => {
          this.roles = data;
          this.rolesFiltrados = this.roles;
          this.actualizarRolesPaginados();
        });

        setTimeout(() => {
          this.cerrarModal();
          this.selectedRol = {
            ...this.rolEditable,
            permisos: this.permisos.filter(p => permisosSeleccionados.includes(p.idPermiso))
          };
          this.alertaVisible = false;
        }, 2000);
      },
      error: (err) => {
        console.error('Error al editar rol', err);
        this.mostrarAlerta('Hubo un error al editar el rol.', 'danger');
      }
    });
  }
  cargarRoles() {
    this.permisosService.ObtenerPermisoRol().subscribe((data) => {
      this.roles = data;
      this.rolesFiltrados = this.roles;
      this.actualizarRolesPaginados();
    }, (error) => {
      console.error('Error al cargar roles:', error);
    });
  }
  eliminarRol(idRol: number) {
    this.permisosService.eliminarRol(idRol).subscribe({
      next: (res: any) => {
        this.mostrarAlerta(res.mensaje, 'success');
        this.cargarRoles();
        this.cargarRolesYConteo();
      },
      error: (err) => {
        const mensajeError =
          err.error?.mensaje ||
          err.error?.message ||
          err.error?.error?.message ||
          err.message ||
          'Error al eliminar el rol.';
        this.mostrarAlerta(mensajeError, 'danger');
      }
    });
  }
  actualizarRolesConConteo() {
    this.roles.forEach(rolesConUsuarios => {
      const conteo = this.rolesConUsuarios.find(r => r.idRol === rolesConUsuarios.idRol);
      rolesConUsuarios.usuarioAsignados = conteo ? conteo.usuarioAsignados : 0;
    });
  }

  cargarConteoUsuariosPorRol() {
    this.permisosService.contarUsuariosPorRol().subscribe({
      next: (data) => {
        this.rolesConUsuarios = data;
        this.actualizarRolesConConteo();
      },
      error: (err) => {
        console.error('Error cargando conteo usuarios por rol', err);
      }
    });
  }
  cargarRolesYConteo() {
    this.permisosService.ObtenerPermisoRol().subscribe((rolesData) => {
      this.roles = rolesData;
      this.rolesFiltrados = this.roles;
      this.actualizarRolesPaginados();

      this.permisosService.contarUsuariosPorRol().subscribe((conteoData) => {
        this.rolesConUsuarios = conteoData;
        this.actualizarRolesConConteo();
      }, (err) => {
        console.error('Error cargando conteo usuarios por rol', err);
      });
    }, (error) => {
      console.error('Error al cargar roles:', error);
    });
  }
  asignarRol() {
    if (!this.usuarioSeleccionado || !this.selectedRol) {
      this.mostrarAlerta('Debe seleccionar un usuario y un rol.', 'warning');
      this.cargarRolesYConteo();
      return;
    }
    const dto: AsignarRolUsuario = {
      pegeId: this.usuarioSeleccionado.pege_id,
      nombreCompleto: this.usuarioSeleccionado.nommbreCompleto,
      documentoIdentidad: this.usuarioSeleccionado.documentoIdentidad,
      idRol: this.selectedRol.idRol
    };

    this.permisosService.asignarRol(dto).subscribe({
      next: (res) => {
        this.mostrarAlerta('Rol asignado correctamente', 'success');
        this.cargarRolesYConteo();
      },
      error: (err) => {
        console.error('Error asignando rol:', err);
        this.mostrarAlerta('Error al asignar el rol.', 'danger');
      }
    });
  }
  abrirModalUsuariosDelRol(rol: any) {
    this.rolSeleccionadoParaUsuarios = rol;
    this.permisosService.obtenerUsuariosPorRol(rol.idRol).subscribe({
      next: (usuarios) => {
        this.usuariosDelRol = usuarios;
        this.mostrarModalUsuariosRol = true;
      },
      error: (err) => {
        console.error('Error al obtener usuarios del rol', err);
        this.mostrarAlerta('Error al obtener usuarios del rol.', 'danger');
      }
    });
  }
  cerrarModalUsuariosRol() {
    this.mostrarModalUsuariosRol = false;
    this.usuariosDelRol = [];
    this.rolSeleccionadoParaUsuarios = null;
  }

  abrirModalCambiarRol(usuario: any) {
    this.usuarioParaCambio = {
      pegeId: usuario.pege_id || usuario.pegeId,
      nombreCompleto: usuario.nommbreCompleto || usuario.nombreCompleto,
      documentoIdentidad: usuario.documentoIdentidad
    };
    this.nuevoRolSeleccionadoId = null;

    this.mostrarModalCambioRol = true;
    this.cargarRolesYConteo();
  }

  cerrarModalCambioRol() {
    this.usuarioParaCambio = null;
    this.nuevoRolSeleccionadoId = null;
    this.mostrarModalCambioRol = false;
  }
  confirmarCambioRol() {
    if (!this.usuarioParaCambio || !this.nuevoRolSeleccionadoId) {
      this.mostrarAlerta('Debe seleccionar un nuevo rol.', 'warning');
      this.cargarRolesYConteo();
      return;
    }

    const dto: AsignarRolUsuario = {
      pegeId: this.usuarioParaCambio.pegeId,
      nombreCompleto: this.usuarioParaCambio.nombreCompleto,
      documentoIdentidad: this.usuarioParaCambio.documentoIdentidad,
      idRol: this.nuevoRolSeleccionadoId
    };

    this.permisosService.asignarRol(dto).subscribe({
      next: () => {
        this.mostrarAlerta('Rol actualizado con éxito.', 'success');
        this.cerrarModalCambioRol();
        this.cargarRolesYConteo();
        this.abrirModalUsuariosDelRol(this.rolSeleccionadoParaUsuarios);
      },
      error: (err) => {
        console.error('Error al cambiar rol', err);
        this.mostrarAlerta('Error al cambiar el rol.', 'danger');
      }
    });
  }

  desactivarRol(usuario: any, idRol: number) {
    if (confirm(`¿Estás seguro de desactivar el rol para ${usuario.nombreCompleto}?`)) {
      this.permisosService.desactivarRolUsuario(usuario.documentoIdentidad, idRol).subscribe({

        next: (res) => {
          this.mostrarAlerta(res.mensaje || 'Rol desactivado correctamente', 'success');
          setTimeout(() => {
            this.abrirModalUsuariosDelRol(this.rolSeleccionadoParaUsuarios);
            this.cargarRolesYConteo();
          }, 300);
        },
        error: (err) => {
          const mensajeError =
            err.error?.mensaje ||
            err.error?.message ||
            err.error?.error?.message ||
            err.message ||
            'No se pudo desactivar el rol';
          this.mostrarAlerta(mensajeError, 'danger');
        }
      });
    }
  }
  abrirModalConfirmarDesactivacion(usuario: any, idRol: number) {
    this.usuarioDesactivar = usuario;
    this.idRolDesactivar = idRol;

    const modalElement = document.getElementById('modalConfirmarDesactivar');
    if (modalElement) {
      const modal = new (window as any).bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  confirmarDesactivacion() {
    if (!this.usuarioDesactivar || !this.idRolDesactivar) return;

    this.permisosService.desactivarRolUsuario(this.usuarioDesactivar.documentoIdentidad, this.idRolDesactivar).subscribe({
      next: (res) => {
        this.mostrarAlerta(res.mensaje || 'Rol desactivado correctamente', 'success');
        this.usuarioDesactivar = null;
        const modal = (window as any).bootstrap.Modal.getInstance(document.getElementById('modalConfirmarDesactivar')!);
        modal?.hide();
        modal?.hide();
        setTimeout(() => {
          this.abrirModalUsuariosDelRol(this.rolSeleccionadoParaUsuarios);
          this.cargarRolesYConteo();
        }, 300);
      },
      error: (err) => {
        const mensajeError =
          err.error?.mensaje ||
          err.error?.message ||
          err.error?.error?.message ||
          err.message ||
          'No se pudo desactivar el rol';
        this.mostrarAlerta(mensajeError, 'danger');
      }
    });
  }
}