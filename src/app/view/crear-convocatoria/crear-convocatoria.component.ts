import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, Inject, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, NgForm, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Convocatoria } from 'src/app/model/Convocatoria.model';
import { Modalidad } from 'src/app/model/Modalidad.model';
import { Objetivo } from 'src/app/model/Objetivo.model';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { LineaService } from 'src/app/service/Linea.service';
import { MenuService } from 'src/app/service/menu.service';
import { ModalidadService } from 'src/app/service/Modalidad.service';
import { ObjetivoService } from 'src/app/service/Objetivo.service';
import { ItemStorageService } from 'src/app/service/AlmacenarItemTemp.service';
import { ItemService } from 'src/app/service/Item.service';

declare var bootstrap: any;

@Component({
  selector: 'app-crear-convocatoria',
  templateUrl: './crear-convocatoria.component.html',
  styleUrls: ['./crear-convocatoria.component.css']
})
export class CrearConvocatoriaComponent implements OnInit, AfterViewInit {
  @ViewChild('btnSiguiente', { static: false }) btnSiguiente!: ElementRef;

  isSidebarReduced: boolean = false;
  isCollapsed: boolean = true;

  selectedOptionId: string | null = null;

  selectedOption: { idLineaProfundizacion: string, nombre: string } | null = null;
  selectedOptions: { idLineaProfundizacion: string, nombre: string }[] = [];
  selectedModalidad: any = null;

  fechaInicio: string = new Date().toISOString().split('T')[0];
  fechaFin: string = new Date().toISOString().split('T')[0];

  objetivos: Objetivo[] = [];
  objetivosSeleccionados: Objetivo[] = [];
  objetivosGuardados: Objetivo[] = [];
  lineas: { idLinea: string, nombre: string }[] = [];
  Modalidades: Modalidad[] = [];

  nuevoObjetivoForm!: FormGroup;
  nuevaLineaForm!: FormGroup;

  objetivoEditado: Objetivo | null = null;

  modalConfirmacionTitulo: string = '';
  modalConfirmacionMensaje: string = '';
  accionPendiente: (() => void) | null = null;

  mostrarAdvertenciaItems: boolean = false;

  convocatoria: Convocatoria = {
    titulo: '',
    resolucion: '',
    nResolucion: '',
    descripcion: '',
    fechaInicio: new Date(),
    fechaFin: new Date(),
    duracion: 0,
    modalidad: 0,
    objetivos: [],
    lineas: [],
  };
  secciones = [
    {
      key: 'objetivos',
      titulo: 'Objetivos',
      alerta: ''
    },
    {
      key: 'Lineas',
      titulo: 'Lineas',
      alerta: ''
    }
  ]
  alerta = {
    visible: false,
    mensaje: '',
    clase: '',
    titulo: ''
  };
  esperarConfirmacionGuardado: boolean = false;
  tooltipInstance: any;
  tooltipMensaje: string = '';
  fechaMinima: string = '';

  constructor(
    private menuService: MenuService,
    private fb: FormBuilder,
    private objetivoService: ObjetivoService,
    private lineaService: LineaService,
    private modalidadService: ModalidadService,
    private convocatoriaService: ConvocatoriaService,
    private ItemStorageService: ItemStorageService,
    private ItemService: ItemService,
    private cdRef: ChangeDetectorRef,
    private router: Router
  ) {
    this.inicializarFormularios();
  }
  ngAfterViewInit(): void {
    const faltantes = this.getCamposFaltantes();
    this.tooltipMensaje = faltantes.length === 0
      ? 'Todos los campos obligatorios están completos.'
      : 'Faltan: ' + faltantes.join(', ');

    if (this.tooltipInstance) {
      this.tooltipInstance.dispose();
    }

    if (this.btnSiguiente?.nativeElement) {
      this.tooltipInstance = new bootstrap.Tooltip(this.btnSiguiente.nativeElement);
    }
  }

  ngOnInit(): void {
    this.cargarLineas();
    this.inicializarComponente();
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = ('0' + (hoy.getMonth() + 1)).slice(-2);
    const dia = ('0' + hoy.getDate()).slice(-2);
    this.fechaMinima = `${anio}-${mes}-${dia}`;
  }

  private inicializarFormularios(): void {
    this.nuevoObjetivoForm = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required]
    });

    this.nuevaLineaForm = this.fb.group({
      nombre: ['', Validators.required],
      descripcion: ['', Validators.required]
    });
  }

  private inicializarComponente(): void {
    this.cargarDatosIniciales();
    this.suscribirMenu();
  }

  private cargarDatosIniciales(): void {
    this.cargarModalidades();
    this.recargarObjetivos();
  }

  private suscribirMenu(): void {
    this.menuService.isSidebarReduced$.subscribe(isReduced => {
      this.isSidebarReduced = isReduced;
    });
  }
  actualizarTooltip(): void {
    const faltantes = this.getCamposFaltantes();
    this.tooltipMensaje = faltantes.length === 0
      ? 'Todos los campos obligatorios están completos.'
      : 'Faltan: ' + faltantes.join(', ');

    if (this.tooltipInstance) {
      this.tooltipInstance.setContent?.({ '.tooltip-inner': this.tooltipMensaje });
    }
  }

  cargarLineas(): void {
    this.lineaService.getLineas().subscribe(
      (data) => {
        this.lineas = data.map(linea => ({
          idLinea: String(linea.idLineaProfundizacion),
          nombre: linea.nombre
        }));
      },
      (error) => {
        console.error('Error al cargar las líneas:', error);
      }
    );
  }
  cargarModalidades(): void {

    this.modalidadService.obtenerModalidades().subscribe({
      next: (data: Modalidad[]) => this.Modalidades = data,
      error: (error) => console.error('Error al cargar las modalidades:', error)
    });
  }
  recargarObjetivos(): void {
    this.objetivoService.getObjetivos().subscribe({
      next: (data: Objetivo[]) => {
        this.objetivos = data;
        this.objetivosSeleccionados = this.objetivos.filter(obj =>
          this.objetivosSeleccionados.some(sel => sel.idObjetivo === obj.idObjetivo)
        );
      },
      error: (error) => console.error('Error al cargar objetivos:', error)
    });
  }


  seleccionarObjetivo(objetivo: Objetivo, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      if (!this.objetivosSeleccionados.includes(objetivo)) {
        this.objetivosSeleccionados.push(objetivo);
      }
    } else {
      this.objetivosSeleccionados = this.objetivosSeleccionados.filter(obj => obj !== objetivo);
    }
    this.actualizarTooltip();
  }
  crearConvocatoria(form: NgForm): void {
    const fechaInicioFormateada = this.convocatoria.fechaInicio
      ? new Date(this.convocatoria.fechaInicio).toISOString().split('T')[0]
      : null;

    const fechaFinFormateada = this.convocatoria.fechaFin
      ? new Date(this.convocatoria.fechaFin).toISOString().split('T')[0]
      : null;

    const itemsParametrizados = this.ItemStorageService.getItems().map(item => ({
      titulo: item.titulo,
      pregunta: item.pregunta,
      esEstandar: false,
      estado: true,
      puntajeMax: item.puntajeMax,
      puntajeMin: item.puntajeMin ?? 0
    }));

    if (itemsParametrizados.length === 0) {
      this.mostrarAlerta('warning', 'Debe agregar al menos un ítem antes de guardar.', 'Atención');
      return;
    }

    const nuevaConvocatoria: Convocatoria = {
      titulo: this.convocatoria.titulo,
      resolucion: this.convocatoria.resolucion,
      nResolucion: this.convocatoria.nResolucion,
      descripcion: this.convocatoria.descripcion,
      fechaInicio: fechaInicioFormateada,
      fechaFin: fechaFinFormateada,
      duracion: this.convocatoria.duracion,
      modalidad: this.selectedModalidad ? parseInt(this.selectedModalidad) : null,
      objetivos: this.objetivosSeleccionados.map(obj => obj.idObjetivo),
      lineas: this.selectedOptions
        .map(opt => parseInt(opt.idLineaProfundizacion))
        .filter(id => !isNaN(id)),
      items: itemsParametrizados
    };

    this.convocatoriaService.crearConvocatoria(nuevaConvocatoria).subscribe({
      next: (res) => {
        const idConvocatoria = res.idConvocatoria;

        const payload = {
          idConvocatoria: idConvocatoria,
          items: itemsParametrizados
        };

        this.ItemService.asignarItems(payload).subscribe({
          next: () => {
            this.mostrarAlerta('success', 'Convocatoria creada exitosamente.', '¡Éxito!');
            form.resetForm();
            this.resetearFormulario();
            this.ItemStorageService.clearItems();
            this.limpiarModales();
          }
        });
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarAlerta('danger', 'Error al crear la convocatoria. Intente de nuevo.', 'Error');
      },
    });
  }
  resetearFormulario(): void {
    this.convocatoria = {
      titulo: '',
      resolucion: '',
      nResolucion: '',
      descripcion: '',
      fechaInicio: '',
      fechaFin: '',
      duracion: 0,
      modalidad: 0,
      objetivos: [],
      lineas: [],
    };
    this.selectedOption = null;
    this.selectedOptions = [];
    this.selectedModalidad = '';
    this.objetivosSeleccionados = [];
    this.ItemStorageService.clearItems();
    this.limpiarModales();
    this.cdRef.detectChanges();
  }
  limpiarModales(): void {
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(backdrop => backdrop.remove());
    document.body.classList.remove('modal-open');
  }
  crearObjetivo(): void {
    if (this.nuevoObjetivoForm.valid) {
      this.objetivoService.crearObjetivo(this.nuevoObjetivoForm.value).subscribe({
        next: () => {
          this.recargarObjetivos();
          this.nuevoObjetivoForm.reset();
          const seccion = this.secciones.find(s => s.key === 'objetivos');
          if (seccion) {
            seccion.alerta = '✅ ¡Objetivo creado con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          }
        },
        error: (error) => console.error('Error al crear el objetivo', error)
      });
    }
  }
  habilitarEdicion(objetivo: Objetivo): void {
    this.objetivoEditado = { ...objetivo };
    objetivo.editando = true;
  }
  guardarEdicion(objetivo: Objetivo): void {
    this.abrirModalConfirmacion(
      '¿Confirmar edición?',
      '¿Está seguro que desea editar este objetivo? Tenga en cuenta que puede estar asociado a una convocatoria.',
      () => this.confirmarGuardarEdicion(objetivo)
    );
  }
  confirmarGuardarEdicion(objetivo: Objetivo): void {
    const objetivoActualizado = { ...objetivo };
    delete objetivoActualizado.editando;
    this.objetivoService.actualizarObjetivo(objetivoActualizado).subscribe({
      next: () => {
        objetivo.editando = false;
        this.objetivoEditado = null;
        const objetivoSeleccionado = this.objetivosSeleccionados.find(o => o.idObjetivo === objetivo.idObjetivo);
        if (objetivoSeleccionado) {
          objetivoSeleccionado.nombre = objetivoActualizado.nombre;
          objetivoSeleccionado.descripcion = objetivoActualizado.descripcion;
        }
        this.recargarObjetivos();
      },
      error: () => this.revertirEdicion(objetivo)
    });
  }
  ocultarAdvertenciaItems(): void {
    this.mostrarAdvertenciaItems = false;
  }
  private revertirEdicion(objetivo: Objetivo): void {
    if (this.objetivoEditado) {
      objetivo.nombre = this.objetivoEditado.nombre;
      objetivo.descripcion = this.objetivoEditado.descripcion;
    }
    objetivo.editando = false;
  }
  cancelarEdicion(objetivo: Objetivo): void {
    this.revertirEdicion(objetivo);
    this.objetivoEditado = null;
  }
  eliminarObjetivo(objetivo: Objetivo): void {
    this.abrirModalConfirmacion(
      '¿Confirmar eliminación?',
      '¿Está seguro que desea eliminar este objetivo? Podría estar asociado a una convocatoria y no se podrá recuperar.',
      () => this.confirmarEliminarObjetivo(objetivo)
    );
  }
  getCamposFaltantes(): string[] {
    const faltantes: string[] = [];

    if (!this.convocatoria.titulo?.trim()) faltantes.push('Título');
    if (!this.convocatoria.resolucion?.trim()) faltantes.push('URL Resolución');
    if (!this.convocatoria.nResolucion?.trim()) faltantes.push('N° Resolución');
    if (!this.convocatoria.descripcion?.trim()) faltantes.push('Descripción');
    if (this.objetivosSeleccionados.length === 0) faltantes.push('Objetivos');
    if (this.selectedOptions.length === 0) faltantes.push('Líneas');
    if (!this.convocatoria.fechaInicio) faltantes.push('Fecha Inicio');
    if (!this.convocatoria.fechaFin) faltantes.push('Fecha Fin');

    return faltantes;
  }
  confirmarEliminarObjetivo(objetivo: Objetivo): void {
    this.objetivoService.eliminarObjetivo(objetivo.idObjetivo).subscribe({
      next: () => {
        this.objetivos = this.objetivos.filter(obj => obj.idObjetivo !== objetivo.idObjetivo);
        this.objetivosSeleccionados = this.objetivosSeleccionados.filter(obj => obj.idObjetivo !== objetivo.idObjetivo);
      },
      error: (error) => console.error('Error al eliminar el objetivo', error)
    });
  }
  crearLinea(): void {
    if (this.nuevaLineaForm.valid) {
      this.lineaService.crearLinea(this.nuevaLineaForm.value).subscribe({
        next: () => {
          this.cargarLineas();
          this.nuevaLineaForm.reset();
          const seccion = this.secciones.find(s => s.key === 'Lineas');
          if (seccion) {
            seccion.alerta = '✅ ¡Línea creada con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          }
        },
        error: (error) => console.error('Error al crear línea:', error)
      });
    }
  }
  toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
  }
  abrirModalConfirmacion(titulo: string, mensaje: string, accion: () => void): void {
    this.modalConfirmacionTitulo = titulo;
    this.modalConfirmacionMensaje = mensaje;
    this.accionPendiente = accion;
    const modal = new bootstrap.Modal(document.getElementById('modalConfirmacionObjetivo')!);
    modal.show();
  }
  confirmarAccion(): void {
    if (this.accionPendiente) {
      this.accionPendiente();
      this.accionPendiente = null;
      const modalElement = document.getElementById('modalConfirmacionObjetivo');
      const modal = bootstrap.Modal.getInstance(modalElement!);
      modal?.hide();
    }
  }
  openModal(modalId: string): void {
    if (modalId === 'modalConfirmarGuardado') {
      if (!this.convocatoria.fechaInicio || !this.convocatoria.fechaFin) {
        this.mostrarToast('Debe ingresar la fecha inicio y la fecha fin.');
        return;
      }

      const fechaInicio = new Date(this.convocatoria.fechaInicio);
      const fechaFin = new Date(this.convocatoria.fechaFin);

      if (fechaFin <= fechaInicio) {
        this.mostrarToast('La fecha de fin debe ser mayor a la fecha de inicio.');
        return;
      }
      const items = this.ItemStorageService.getItems();
      if (!items || items.length === 0) {
        this.mostrarAdvertenciaItems = true;
        this.mostrarToast('Debe agregar al menos un ítem de evaluación antes de guardar.');
        this.esperarConfirmacionGuardado = true;

        setTimeout(() => {
          const modalItems = document.getElementById('modalParametrizarItems');
          if (modalItems) {
            new bootstrap.Modal(modalItems, { keyboard: false }).show();
            modalItems.addEventListener('hidden.bs.modal', () => {
              if (this.esperarConfirmacionGuardado) {
                this.esperarConfirmacionGuardado = false;
                this.openModal('modalConfirmarGuardado');
              }
            }, { once: true });
          }
        }, 1000);

        return;
      }
      else {
        this.mostrarAdvertenciaItems = false;
      }
      const modalElement = document.getElementById(modalId);
      if (modalElement) {
        new bootstrap.Modal(modalElement, { keyboard: false }).show();
      }
    }
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
      new bootstrap.Modal(modalElement, { keyboard: false }).show();
    }
  }
  mostrarToast(mensaje: string): void {
    const toastEl = document.getElementById('alertToast');
    if (toastEl) {
      const toastBody = toastEl.querySelector('.toast-body');
      if (toastBody) {
        toastBody.textContent = mensaje;
      }
      const toast = new bootstrap.Toast(toastEl);
      toast.show();
    }
  }
  updateBox() {
    if (!this.selectedOptionId) return;

    const lineaSeleccionada = this.lineas.find(linea => String(linea.idLinea) === String(this.selectedOptionId));
    if (!lineaSeleccionada) return;

    const existe = this.selectedOptions.some(opt => opt.idLineaProfundizacion === lineaSeleccionada.idLinea);
    if (!existe) {
      this.selectedOptions = [
        ...this.selectedOptions,
        {
          idLineaProfundizacion: lineaSeleccionada.idLinea,
          nombre: lineaSeleccionada.nombre
        }
      ];
    }
    this.actualizarTooltip();
    this.selectedOptionId = null;
  }
  calcularDuracion() {
    if (this.convocatoria.fechaInicio && this.convocatoria.fechaFin) {
      const fechaInicio = new Date(this.convocatoria.fechaInicio);
      const fechaFin = new Date(this.convocatoria.fechaFin);

      if (fechaFin >= fechaInicio) {
        const diferenciaDias = (fechaFin.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24);
        this.convocatoria.duracion = Math.floor(diferenciaDias) + 1;
      } else {
        this.convocatoria.duracion = 0;
      }
    }
  }
  trackByLinea(index: number, item: { idLinea: string, nombre: string }) {
    return item.idLinea;
  }
  removeOption(index: number): void {
    this.selectedOptions.splice(index, 1);
    this.actualizarTooltip();
  }
  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
  guardarSeleccion(): void {
    this.objetivosGuardados = [...this.objetivosSeleccionados];
  }
  getLineaNombre(idLinea: string): string {
    const linea = this.lineas.find(l => l.idLinea === idLinea);
    return linea ? linea.nombre : idLinea;
  }

  getModalidadNombre(idModalidad: number): string {
    const modalidad = this.Modalidades.find(m => m.idModalidad === idModalidad);
    return modalidad ? modalidad.nombre : `ID ${idModalidad}`;
  }
  verificarAsignacionItems(): void {
    const items = this.ItemStorageService.getItems();

    if (!items || items.length === 0) {
      this.mostrarAdvertenciaItems = true;
      this.mostrarToast('Debe agregar al menos un ítem de evaluación antes de continuar.');

      this.esperarConfirmacionGuardado = true;

      const modalItems = document.getElementById('modalParametrizarItems');
      if (modalItems) {
        const instanciaModal = new bootstrap.Modal(modalItems, { keyboard: false });
        instanciaModal.show();

        modalItems.addEventListener('hidden.bs.modal', () => {
          if (this.esperarConfirmacionGuardado) {
            this.esperarConfirmacionGuardado = false;
            setTimeout(() => {
              instanciaModal.hide();
              this.abrirModalConfirmacionGuardado();
            }, 2000);
          }
        }, { once: true });
      }

    } else {
      this.abrirModalConfirmacionGuardado();
    }
  }
  abrirModalConfirmacionGuardado(): void {
    const modalResumen = document.getElementById('modalConfirmarGuardado');
    if (modalResumen) {
      new bootstrap.Modal(modalResumen, { keyboard: false }).show();
    }
  }

  camposObligatoriosCompletos(): boolean {
    return (
      this.convocatoria.titulo.trim() !== '' &&
      this.convocatoria.resolucion.trim() !== '' &&
      this.convocatoria.nResolucion.trim() !== '' &&
      this.convocatoria.descripcion.trim() !== '' &&
      this.convocatoria.fechaInicio !== null &&
      this.convocatoria.fechaFin !== null &&
      this.convocatoria.duracion > 0 &&
      this.selectedOptions.length > 0 &&
      this.objetivosSeleccionados.length > 0
    );
  }


  mostrarAlerta(tipo: 'success' | 'warning' | 'danger' | 'info', mensaje: string, titulo?: string): void {
    const clases = {
      success: 'alert-success',
      warning: 'alert-warning',
      danger: 'alert-danger',
      info: 'alert-info'
    };
    this.alerta = {
      visible: true,
      mensaje: mensaje,
      clase: clases[tipo],
      titulo: titulo ?? ''
    };
    setTimeout(() => {
      this.cerrarAlerta();
    }, 3000);
  }
  cerrarAlerta(): void {
    this.alerta.visible = false;
  }
}