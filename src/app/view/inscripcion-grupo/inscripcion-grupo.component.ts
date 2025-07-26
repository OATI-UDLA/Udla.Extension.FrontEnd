import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { AreaTrabajo } from 'src/app/model/AreaTrabajo.model';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { MenuService } from 'src/app/service/menu.service';
import { UsuarioService } from 'src/app/service/Usuario.service';
declare var bootstrap: any;
import { debounceTime, distinctUntilChanged, Observable, Subject } from 'rxjs';
import { InformacionUsuario } from 'src/app/model/InformacionUsuario.model';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { GrupoInscrito, InscripcionGrupo } from 'src/app/model/InscripcionGrupo.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-inscripcion-grupo',
  templateUrl: './inscripcion-grupo.component.html',
  styleUrls: ['./inscripcion-grupo.component.css']
})
export class InscripcionGrupoComponent implements OnInit {
  @ViewChild('modalBienvenida') modalBienvenidaRef!: ElementRef;
  @ViewChild('modalEdicion') modalEdicionRef!: ElementRef;

  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  mostrarFormularioExterno = false;
  integrantess: any[] = [];
  estadoGuardado: 'inicial' | 'cargando' | 'exito' | 'error' = 'inicial';
  idGrupo?: number;
  modoEdicion: boolean = false;
  private contadorExterno = -1;

  areasTrabajo: AreaTrabajo[] = [];
  selectedAreaTrabajo: number | null = null;

  busquedaUsuario: string = '';
  usuariosEncontrados: any[] = [];
  usuarioSeleccionado: any = null;

  infoUsuarioSeleccionado: any = null;
  fueEdicion: boolean = false;
  esBorrador: boolean = false;

  tituloGrupo: string = '';

  private busquedaSubject = new Subject<string>();
  enviando: boolean = false;

  vinculacionesPendientes: InformacionUsuario[] = [];
  documentoPendiente: string = '';
  mostrarSelectorVinculacion: boolean = false;
  integrantes: (InformacionUsuario & {
    vinculaciones?: InformacionUsuario[],
    vinculacionSeleccionada?: InformacionUsuario
  })[] = [];
  alertaVisible: boolean = false;
  alertaMensaje: string = '';
  alertaColor: 'success' | 'danger' | 'warning' = 'success';

  constructor(private menuService: MenuService,
    private AreaTrabajoService: AreaTrabajoService,
    private usuariosService: UsuarioService,
    private inscripcionGrupoService: InscripcionGrupoService,
    private router: Router,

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

    this.AreaTrabajoService.obtenerAreasTrabajo().subscribe((areas: AreaTrabajo[]) => {
      this.areasTrabajo = areas;

      const state = history.state as { grupoEditado?: GrupoInscrito };

      if (state?.grupoEditado) {
        this.modoEdicion = true;

        const grupo = state.grupoEditado;

        this.tituloGrupo = grupo.titulo;
        this.idGrupo = grupo.idGrupo;

        const area = this.areasTrabajo.find(a => a.nombre === grupo.areaTrabajo);
        if (area) {
          this.selectedAreaTrabajo = area.idAreaTrabajo;
        }
        this.integrantes = grupo.internos.map(usuario => {
          const tipoVinculacion = usuario.tipoVinculacion ?? usuario.estatus ?? 'EXTERNO';

          const vinc: InformacionUsuario = {
            pege_id: usuario.pege_id,
            documento: usuario.documento,
            nombres: usuario.nombres,
            apellidos: usuario.apellidos,
            dependencia: usuario.dependencia ?? 'N/A',
            eps: usuario.eps ?? 'N/A',
            programa: usuario.programa ?? 'N/A',
            estatus: tipoVinculacion,
            tipoVinculacion: tipoVinculacion,
            esLider: usuario.esLider ?? false
          };

          return {
            ...vinc,
            vinculaciones: [vinc],
            vinculacionSeleccionada: vinc
          };
        });
        if (grupo.externos && grupo.externos.length > 0) {
          grupo.externos.forEach((externo: any) => {
            this.agregarIntegranteExterno(externo);
          });
        }

        this.objetivosSeleccionados = grupo.objetivos ?? [];

        setTimeout(() => {
          const modal = new bootstrap.Modal(this.modalEdicionRef.nativeElement);
          modal.show();
          setTimeout(() => modal.hide(), 4000);
        }, 200);

      } else {
        setTimeout(() => {
          const modal = new bootstrap.Modal(this.modalBienvenidaRef.nativeElement);
          modal.show();
          setTimeout(() => modal.hide(), 4000);
        }, 200);
      }

    });
  }
  agregarIntegranteExterno(integrante: any) {
    if (!integrante.documento && integrante.documentoIdentidad) {
      integrante.documento = String(integrante.documentoIdentidad);
      integrante.estatus = 'EXTERNO';
      integrante.dependencia = 'N/A';
      integrante.programa = 'N/A';
    }

    const yaExiste = this.integrantes.some(i => String(i.documento) === String(integrante.documento));
    if (!yaExiste) {
      integrante.pege_id = this.contadorExterno--;
      this.integrantes.push(integrante);
    } else {
      console.warn('🚫 Ya existe el documento:', integrante.documento);
    }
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
  guardarCambios() {
    this.esBorrador = false;
    if (!this.tituloGrupo || !this.selectedAreaTrabajo || this.integrantes.length === 0 || this.objetivosSeleccionados.length === 0) {
      this.estadoGuardado = 'error';
      const modal = bootstrap.Modal.getInstance(document.getElementById('modalConfirmarGuardado'));
      if (modal) {
        modal.hide();
      }
      setTimeout(() => {
        this.estadoGuardado = 'inicial';
      }, 1000);
      return;
    }
    const pegeIdLider = Number(localStorage.getItem('pege_id'));
    const documentoLider = localStorage.getItem('documento');
    const nombreLider = localStorage.getItem('nombre');
    if (!nombreLider || !documentoLider || !pegeIdLider) {
      this.estadoGuardado = 'error';
      return;
    }
    this.estadoGuardado = 'cargando';
    const modalElement = document.getElementById('modalConfirmarGuardado');
    if (modalElement) {
      const modal = bootstrap.Modal.getInstance(modalElement);
      modal?.hide();
    }
    const partes = nombreLider.split(' ');
    const nombres = partes[0];
    const apellidos = partes.slice(1).join(' ');
    const yaExiste = this.integrantes.some(i => i.pege_id == pegeIdLider);

    if (!yaExiste) {
      this.integrantes.unshift({
        pege_id: pegeIdLider,
        documento: documentoLider,
        nombres: nombres,
        apellidos: apellidos,
        eps: 'N/A',
        estatus: 'LIDER',
        programa: 'N/A',
        dependencia: 'N/A'
      });
    }
    const grupo: InscripcionGrupo = {
      titulo: this.tituloGrupo,
      idAreaTrabajo: Number(this.selectedAreaTrabajo),
      integrantes: this.integrantes.map(i => ({
        pege_id: i.pege_id ?? -1,
        documento: String(i.documento),
        tipoVinculacion: i.vinculacionSeleccionada ? i.vinculacionSeleccionada.estatus : i.estatus,
        nombreCompleto: `${i.nombres} ${i.apellidos}`.trim(),
        esLider: i.pege_id == pegeIdLider
      })),
      objetivos: this.objetivosSeleccionados
    };

    this.fueEdicion = this.modoEdicion && !!this.idGrupo;

    const accionGuardar: Observable<any> = this.fueEdicion
      ? this.inscripcionGrupoService.editarGrupo(this.idGrupo!, grupo)
      : this.inscripcionGrupoService.crearGrupo(grupo);

    accionGuardar.subscribe({
      next: (_) => {
        setTimeout(() => {
          this.estadoGuardado = 'exito';
          this.limpiarCampos();
          setTimeout(() => this.estadoGuardado = 'inicial', 3000);
        }, 1500);
      },
      error: (err) => {
        console.error(err);
        this.estadoGuardado = 'error';
        setTimeout(() => this.estadoGuardado = 'inicial', 3000);
      }
    });

  }
  get formularioValido(): boolean {
    return !!(
      this.tituloGrupo &&
      this.selectedAreaTrabajo &&
      this.integrantes.length > 0 &&
      this.objetivosSeleccionados.length > 0
    );
  }

  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
  selectedOption: string = "";
  selectedOptions: string[] = [];

  updateBox() {
    if (this.selectedOption && !this.selectedOptions.includes(this.selectedOption)) {
      this.selectedOptions.push(this.selectedOption);
    }
    this.selectedOption = "";
  }
  limpiarCampos() {
    this.tituloGrupo = '';
    this.selectedAreaTrabajo = null;
    this.integrantes = [];
    this.objetivosSeleccionados = [];
    setTimeout(() => {
      this.estadoGuardado = 'inicial';
    }, 2500);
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
    this.busquedaUsuario = usuario.nombreCompleto || usuario.nommbreCompleto;
    this.usuariosEncontrados = [];
  }
  agregarUsuarioSeleccionado() {
    if (!this.usuarioSeleccionado) return;

    this.usuariosService.InformacionUsuario(this.usuarioSeleccionado.documentoIdentidad).subscribe({
      next: (data) => {
        console.log('📦 Resultado de InformacionUsuario:', data);
        if (!Array.isArray(data) || data.length === 0) {
          console.warn('📛 Usuario no encontrado o respuesta no válida:', data);
          this.mostrarAlerta('❌ No se encontró información para el documento.', 'danger');
          return;
        }

        data.forEach(d => {
          if (d.tipoVinculacion && !d.estatus) {
            d.estatus = d.tipoVinculacion;
          }
        });
        const info = data[0];

        if (!info || !info.documento) {
          console.warn('❌ Información del usuario incompleta:', info);
          this.mostrarAlerta('Información del usuario incompleta', 'warning');
          return;
        }
        const yaExiste = this.integrantes.some(i => i.documento === data[0].documento);
        if (yaExiste) {
          this.mostrarAlerta('⚠️ El usuario ya fue agregado', 'warning');
          return;
        }

        if (data.length > 1) {
          const noEgresados = data.filter(d => d.estatus !== 'Egresado');
          const registrosFiltrados = noEgresados.length > 0 ? noEgresados : data;

          const prioridad = ['Docente', 'Administrativo', 'Estudiante', 'Egresado'];
          const ordenado = registrosFiltrados.sort((a, b) =>
            prioridad.indexOf(a.estatus) - prioridad.indexOf(b.estatus)
          );

          this.integrantes.push({
            ...ordenado[0], 
            vinculaciones: registrosFiltrados,
            vinculacionSeleccionada: ordenado[0]
          });
        }
        else {
          this.integrantes.push({
            ...data[0],
            vinculaciones: [data[0]],
            vinculacionSeleccionada: data[0]
          });
        }
        this.usuarioSeleccionado = null;
        this.busquedaUsuario = '';
      },
      error: (err) => {
        console.error('Error al consultar información del usuario:', err);
        this.mostrarAlerta('❌ Error al obtener la información del usuario', 'danger');
      }
    });
  }

  actualizarVinculacion(integrante: any) {
    const v = integrante.vinculacionSeleccionada;
    if (v) {
      integrante.estatus = v.estatus;
      integrante.programa = v.programa;
      integrante.dependencia = v.dependencia;
      integrante.eps = v.eps;
    }
  }

  SalirSinGuardar() {
    const modals = document.querySelectorAll('.modal.show');
    modals.forEach((modalEl: any) => {
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      modalInstance?.hide();
    });
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach((el) => el.remove());
    this.router.navigate(['/principal']);
  }

  guardarComoBorrador() {
    if (!this.idGrupo || !this.modoEdicion) return;
    this.enviando = true;
    this.esBorrador = true;
    this.estadoGuardado = 'cargando';

    const grupo: InscripcionGrupo = {
      titulo: this.tituloGrupo || '(sin título)',
      idAreaTrabajo: Number(this.selectedAreaTrabajo),
      integrantes: this.integrantes.map(i => ({
        pege_id: i.pege_id ?? -1,
        documento: String(i.documento),
        tipoVinculacion: i.vinculacionSeleccionada ? i.vinculacionSeleccionada.estatus : i.estatus,
        nombreCompleto: `${i.nombres} ${i.apellidos}`.trim(),
        esLider: false
      })),
      objetivos: this.objetivosSeleccionados,
      estado: 'Borrador'
    };

    this.inscripcionGrupoService.editarGrupo(this.idGrupo, grupo).subscribe({
      next: (res) => {
        if (res.success) {
          this.estadoGuardado = 'exito';
          this.limpiarCampos();
          setTimeout(() => {
            this.router.navigate(['/VerGrupo']);
          }, 1500);
        } else {
          console.error('Error lógico al guardar borrador:', res.message);
          this.estadoGuardado = 'error';
        }
        this.enviando = false;
        setTimeout(() => this.estadoGuardado = 'inicial', 3000);
      },
      error: (err) => {
        console.error('Error HTTP al guardar borrador:', err);
        this.estadoGuardado = 'error';
        this.enviando = false;
        setTimeout(() => this.estadoGuardado = 'inicial', 3000);
      }
    });
  }
  eliminarIntegrante(documento: string): void {
    this.integrantes = this.integrantes.filter(i => String(i.documento) !== String(documento));
    const modal = bootstrap.Modal.getInstance(document.getElementById('modalIntegranteExterno'));
    modal?.hide();
  }
  mostrarAlerta(mensaje: string, tipo: 'success' | 'danger' | 'warning' = 'success') {
    this.alertaMensaje = mensaje;
    this.alertaColor = tipo;
    this.alertaVisible = true;
    setTimeout(() => {
      this.alertaVisible = false;
      this.alertaMensaje = '';
    }, 3000);
  }
}