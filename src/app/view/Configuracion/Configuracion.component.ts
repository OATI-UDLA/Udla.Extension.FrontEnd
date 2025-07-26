import { Component, OnInit } from '@angular/core';
import { DivisionService } from 'src/app/service/Division.service';
import { GrupoService } from 'src/app/service/Grupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { SesionService } from 'src/app/service/Sesion.service';
import { switchMap } from 'rxjs/operators';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ClaeService } from 'src/app/service/Clase.service';
import { ProductoService } from 'src/app/service/Producto.service';
import { UnidadMedidaService } from 'src/app/service/UnidadMedida.service';
import { PermisosService } from 'src/app/service/Permisos.service';
declare var bootstrap: any;

@Component({
  selector: 'app-Configuracion',
  templateUrl: './Configuracion.component.html',
  styleUrls: ['./Configuracion.component.css']
})
export class ConfiguracionComponent implements OnInit {
  isSidebarReduced: boolean = false;
  tipoSeleccionado: string = '';

  codigoInput: string = '';
  descripcionInput: string = '';

  historial: {
    tipo: string;
    codigo: string;
    descripcion: string;
    seccion?: string;
    division?: string;
    grupo?: string;
    clase?: string;
    unidad?: string;
  }[] = [];

  secciones: any[] = [];
  divisiones: any[] = [];
  grupos: any[] = [];
  clases: any[] = [];
  subclases: any[] = [];
  unidadesMedida: any[] = [];

  selectedSeccion: string = '';
  selectedDivision: string = '';
  selectedGrupo: string = '';
  selectedClase: string = '';
  selectedUnidad: string = '';

  historialAgrupado: any[] = [];
  historialPaginaActual: number = 1;
  historialItemsPorPagina: number = 10;

  mensajeToast: string = '';
  mostrarToastExito: boolean = false;
  mensajeToastExito: string = '';
  productos: any[] = [];
  nombreUnidad: string = '';
  descripcionUnidad: string = '';

  permisosUsuario: number[] = [];

  puedeVisualizarCodigosDane: boolean = false;
  puedeCrearCodigosDane: boolean = false;
  puedeEliminarCodigosDane: boolean = false;
  tabActivo: 'dane' | 'roles' = 'roles';
  mostrarModalConfirmacion: boolean = false;
  elementoAEliminar: any = null;
  constructor(private menuService: MenuService,
    private sesionService: SesionService,
    private divisionService: DivisionService,
    private router: Router,
    private claeService: ClaeService,
    private grupoService: GrupoService,
    private productoService: ProductoService,
    private unidadMedidaService: UnidadMedidaService,
    private permisosService: PermisosService

  ) {
    const permisosGuardados = localStorage.getItem('permisos');
    if (permisosGuardados) {
      const permisos = JSON.parse(permisosGuardados);
      this.permisosUsuario = permisos.map((p: any) => p.idPermiso);

      this.puedeVisualizarCodigosDane = this.permisosUsuario.includes(1);
      this.puedeCrearCodigosDane = this.permisosUsuario.includes(2);
      this.puedeEliminarCodigosDane = this.permisosUsuario.includes(3);
    }
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      const permisosGuardados = localStorage.getItem('permisos');
      if (permisosGuardados) {
        const permisos = JSON.parse(permisosGuardados);
        this.permisosUsuario = permisos.map((p: any) => p.idPermiso);

        this.puedeVisualizarCodigosDane = this.permisosUsuario.includes(1);
        this.puedeCrearCodigosDane = this.permisosUsuario.includes(2);
        this.puedeEliminarCodigosDane = this.permisosUsuario.includes(3);
      }
      this.sesionService.obtenerSesiones().subscribe({
        next: (sesiones) => {
          this.secciones = sesiones.map(s => ({
            idSesion: s.idSesion,
            codigo: String(s.codigo),
            descripcion: s.nombre
          }));
          this.historial = [
            ...this.historial.filter(h => h.tipo !== 'seccion'),
            ...sesiones.map(s => ({
              tipo: 'seccion',
              idSesion: s.idSesion,
              codigo: String(s.codigo),
              descripcion: s.nombre,
              seccion: '',
              division: '',
              grupo: '',
              clase: '',
              unidad: ''
            }))
          ];
          this.selectedSeccion = this.secciones.length > 0 ? this.secciones[0].idSesion : '';
          this.organizarHistorial();
          this.cargarDivisiones(() => {
            this.cargarGrupos(() => {
              this.cargarClases(() => {
                this.cargarProductos();
              });
            });
          });
        },
        error: (error) => {
          console.error('Error al cargar secciones', error);
          this.mostrarToast('Error al cargar secciones');
        }
      });
    });

  }
  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    this.permisosService.permisos$.subscribe((nuevosPermisos) => {
      this.permisosUsuario = nuevosPermisos.map(p => p.idPermiso);
      this.puedeVisualizarCodigosDane = this.permisosUsuario.includes(1);
      this.puedeCrearCodigosDane = this.permisosUsuario.includes(2);
      this.puedeEliminarCodigosDane = this.permisosUsuario.includes(3);
    });

    const permisosGuardados = localStorage.getItem('permisos');
    if (permisosGuardados) {
      const permisos = JSON.parse(permisosGuardados);
      this.permisosUsuario = permisos.map((p: any) => p.idPermiso);
      this.puedeVisualizarCodigosDane = this.permisosUsuario.includes(1);
      this.puedeCrearCodigosDane = this.permisosUsuario.includes(2);
      this.puedeEliminarCodigosDane = this.permisosUsuario.includes(3);
    }
    this.cargarTodoHistorial();

    if (this.tienePermiso(1)) {
      this.tabActivo = 'dane';
    } else if (this.tienePermiso(4)) {
      this.tabActivo = 'roles'
    }
  }
  obtenerTitulo(tipo: string): string {
    switch (tipo) {
      case 'seccion': return '1. Sección';
      case 'division': return '2. División';
      case 'grupo': return '3. Grupo';
      case 'clase': return '4. Clase';
      case 'subclase': return '5. Subclase';
      case 'unidad': return '6. Unidad de Medida';
      default: return '';
    }
  }
  crearItem(): void {
    let codigoFinal = '';
    let descripcionFinal = this.descripcionInput.trim();
    codigoFinal = this.codigoInput;
    const codigoFinalNumber = codigoFinal;
    if (isNaN(Number(codigoFinalNumber))) {
      this.mostrarToast('El código debe ser un número válido');
      return;
    }
    switch (this.tipoSeleccionado) {
      case 'seccion':
        if (!this.codigoInput) {
          this.mostrarToast('El código de la sección no puede estar vacío');
          return;
        }
        codigoFinal = String(this.codigoInput);

        const dtoCrear = {
          nombre: descripcionFinal,
          codigo: codigoFinal
        };

        this.sesionService.crearSesion(dtoCrear).pipe(

          switchMap(() => this.sesionService.obtenerSesiones())
        ).subscribe({
          next: (sesiones) => {
            this.secciones = sesiones.map(s => ({
              idSesion: s.idSesion,
              codigo: String(s.codigo),
              descripcion: s.nombre
            }));
            this.historial = sesiones.map(s => ({
              tipo: 'seccion',
              idSesion: s.idSesion,
              codigo: String(s.codigo),
              descripcion: s.nombre,
              seccion: '',
              division: '',
              grupo: '',
              clase: '',
              unidad: ''
            }));
            this.organizarHistorial();
            this.cargarTodoHistorial();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedSeccion = '';
            this.selectedDivision = '';
            this.selectedGrupo = '';
            this.selectedClase = '';
            this.selectedUnidad = '';

            this.mostrarToastCreado('¡Sección creada exitosamente!');
          },
          error: (error) => {
            console.error('Error al crear sesión o recargar', error);
            this.mostrarToast('Error al crear o recargar sesión');
          }
        });
        return;
      case 'division':
        const seccionPadre = this.secciones.find(s =>
          String(s.idSesion || s.id || s.codigo) === String(this.selectedSeccion)
        );

        if (!seccionPadre) {
          console.error('Sección no encontrada. Verifica selectedSeccion:', this.selectedSeccion);
          this.mostrarToast('Error: No se encontró la sección seleccionada');
          return;
        }
        codigoFinal = String(this.codigoInput).trim();

        const dtoDivision = {
          Nombre: descripcionFinal,
          Codigo: codigoFinal,
          fk_sesion: this.selectedSeccion
        };

        this.divisionService.crearDivision(dtoDivision).subscribe({
          next: (response) => {
            this.cargarTodoHistorial();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedSeccion = '';
            this.mostrarToastCreado('¡División creada exitosamente!');
          },
          error: (error) => {
            this.mostrarToast('Error al crear la división');
          }
        });

        return;
      case 'grupo':
        const selectedSeccionId = this.selectedSeccion;
        const selectedDivisionId = this.selectedDivision;

        if (isNaN(Number(selectedSeccionId)) || isNaN(Number(selectedDivisionId))) {
          alert('Los valores seleccionados para sección y división no son válidos.');
          return;
        }

        const divisionPadre = this.divisiones.find(d => String(d.idDivison) === String(selectedDivisionId));
        if (!divisionPadre) {
          this.mostrarToast('Error: No se encontró la división seleccionada');
          return;
        }

        codigoFinal = String(this.codigoInput).trim();

        const dtoGrupo = {
          nombre: this.descripcionInput.trim(),
          codigo: codigoFinal,
          fk_division: divisionPadre.idDivison
        };

        this.grupoService.crearGrupo(dtoGrupo).subscribe({
          next: (response) => {
            this.cargarTodoHistorial();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedDivision = '';
            this.selectedSeccion = '';
            this.mostrarToastCreado('¡Grupo creado exitosamente!');
          },
          error: (error) => {
            console.error('Error al crear el grupo', error);
            this.mostrarToast('Error al crear el grupo');
          }
        });
        return;

      case 'clase':
        const grupoPadre = this.grupos.find(g => String(g.codigo) === this.selectedGrupo);
        if (!grupoPadre || !grupoPadre.idGrupo) {
          alert('Debe seleccionar un Grupo válido');
          return;
        }
        const divisionPadreClase = this.divisiones.find(d => String(d.idDivison) === grupoPadre.division);
        const seccionPadreClase = this.secciones.find(s => String(s.idSesion || s.id) === String(divisionPadreClase?.seccion));
        codigoFinal = String(this.codigoInput).trim();

        const dtoClase = {
          nombre: descripcionFinal,
          codigo: codigoFinal,
          fk_grupo: grupoPadre.idGrupo
        };

        this.claeService.crearClase(dtoClase).subscribe({
          next: () => {
            this.cargarTodoHistorial();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedGrupo = '';
            this.mostrarToastCreado('¡Clase creada exitosamente!');
          },
          error: (error) => {
            console.error('Error al crear la clase', error);
            this.mostrarToast('Error al crear la clase');
          }
        });

        return;
      case 'subclase':
        const clasePadre = this.clases.find(c => c.codigo === this.selectedClase);

        if (!clasePadre) {
          alert('Debe seleccionar una Clase válida');
          return;
        }
        const grupoPadreSubclase = this.grupos.find(g => String(g.codigo) === clasePadre.grupo);
        const divisionPadreSubclase = this.divisiones.find(d => String(d.idDivison) === grupoPadreSubclase?.division);
        const seccionPadreSubclase = this.secciones.find(s => String(s.id) === String(divisionPadreSubclase?.seccion));

        codigoFinal = String(this.codigoInput).trim();

        if (this.selectedUnidad) {
          descripcionFinal += ` (${this.selectedUnidad})`;
        }

        const dtoProducto = {
          nombre: descripcionFinal.trim(),
          codigo: codigoFinal,
          fk_clase: clasePadre.idClase
        };

        this.productoService.crearProducto(dtoProducto).subscribe({
          next: () => {
            this.cargarTodoHistorial();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedClase = '';
            this.selectedUnidad = '';
            this.mostrarToastCreado('¡Producto Final creado exitosamente!');
          },
          error: (error) => {
            console.error('Error al crear producto final', error);
            this.mostrarToast('Error al crear producto final');
          }
        });

        return;

      case 'unidad':
        if (!this.nombreUnidad || !this.descripcionUnidad) {
          this.mostrarToast('Debe ingresar nombre y descripción para la unidad de medida');
          return;
        }

        const dtoUnidad = {
          nombre: this.nombreUnidad.trim(),
          descripcion: this.descripcionUnidad.trim()
        };

        this.unidadMedidaService.crearUnidadMedida(dtoUnidad).subscribe({
          next: () => {
            this.nombreUnidad = '';
            this.descripcionUnidad = '';
            this.tipoSeleccionado = '';
            this.mostrarToastCreado('¡Unidad de medida creada exitosamente!');
            this.cargarTodoHistorial();
            this.unidadMedidaService.obtenerUnidadMedida().subscribe({
              next: (unidades) => {
                this.unidadesMedida = unidades.map(u => ({
                  tipo: 'unidad',
                  codigo: '',
                  descripcion: u.nombre + ' - ' + u.descripcion
                }));

                this.historial = [
                  ...this.historial.filter(h => h.tipo !== 'unidad'),
                  ...this.unidadesMedida
                ];
                this.organizarHistorial();
              },
              error: () => {
                this.mostrarToast('Error al recargar unidades de medida');
              }
            });
          },
          error: (error) => {
            console.error('Error al crear unidad de medida', error);
            this.mostrarToast('Error al crear unidad de medida');
          }
        });

        return;
    }
  }
  abrirModalUnidades(): void {
    this.unidadMedidaService.obtenerUnidadMedida().subscribe({
      next: (data) => {
        this.unidadesMedida = data;
        const modal = new bootstrap.Modal(document.getElementById('modalUnidades'));
        modal.show();
      },
      error: (error) => {
        console.error('Error al cargar unidades de medida', error);
        this.mostrarToast('No se pudieron cargar las unidades de medida');
      }
    });
  }

  onDivisionSeleccionada(idDivision: string) {
    this.selectedDivision = idDivision;
    const division = this.divisiones.find(d => String(d.idDivison) === String(idDivision));
    if (division) {
      this.selectedSeccion = division.seccion;
    }
  }

  organizarHistorial(): void {
    const agrupado: any = [];

    for (const item of this.historial) {
      if (item.tipo === 'seccion') {
        agrupado.push({ ...item, divisiones: [] });
      }

      if (item.tipo === 'division') {
        const seccionPadre = agrupado.find((s: { idSesion: number }) => String(s.idSesion) === String(item.seccion));
        if (seccionPadre) {
          seccionPadre.divisiones.push({
            ...item,
            codigoSeccion: seccionPadre.codigo,
            grupos: []
          });
        }
      }
      if (item.tipo === 'grupo') {
        let divisionPadre: any = null;
        for (const seccion of agrupado) {
          divisionPadre = seccion.divisiones.find((d: any) =>
            String(d.idDivison) === String(item.division)
          );
          if (divisionPadre) {
            divisionPadre.grupos.push({ ...item, clases: [] });
            break;
          }
        }
      }
      if (item.tipo === 'clase') {
        let grupoPadre: any = null;

        for (const seccion of agrupado) {
          for (const division of seccion.divisiones) {
            grupoPadre = division.grupos.find((g: any) =>
              String(g.codigo) === String(item.grupo)
            );
            if (grupoPadre) {
              grupoPadre.clases.push({ ...item, subclases: [] });
              break;
            }
          }
          if (grupoPadre) break;
        }
      }
      if (item.tipo === 'subclase') {
        for (const seccion of agrupado) {
          for (const division of seccion.divisiones) {
            for (const grupo of division.grupos) {
              for (const clase of grupo.clases) {
                if (String(clase.idClase) === String(item.clase)) {
                  if (!clase.productos) clase.productos = [];
                  clase.productos.push({ ...item });
                  break;
                }
              }
            }
          }
        }
      }

    }
    this.historialAgrupado = agrupado;
  }
  getIndentacion(tipo: string): number {
    switch (tipo) {
      case 'seccion': return 0;
      case 'division': return 3;
      case 'grupo': return 4;
      case 'clase': return 5;
      case 'subclase': return 6;
      default: return 0;
    }
  }

  get historialVisual(): any[] {
    const visual: any[] = [];

    for (const seccion of this.historialAgrupado) {
      visual.push({ tipo: 'seccion', ...seccion });

      for (const division of seccion.divisiones) {
        visual.push({ tipo: 'division', ...division });

        for (const grupo of division.grupos) {
          visual.push({ tipo: 'grupo', ...grupo });

          for (const clase of grupo.clases) {
            visual.push({ tipo: 'clase', ...clase });

            for (const producto of clase.productos || []) {
              visual.push({ tipo: 'subclase', ...producto });
            }

          }
        }
      }
    }
    return visual;
  }
  get historialPaginado(): any[] {
    const inicio = (this.historialPaginaActual - 1) * this.historialItemsPorPagina;
    const fin = inicio + this.historialItemsPorPagina;
    return this.historialVisual.slice(inicio, fin);
  }
  get totalPaginas(): number {
    return Math.ceil(this.historialVisual.length / this.historialItemsPorPagina);
  }

  anteriorPagina() {
    if (this.historialPaginaActual > 1) {
      this.historialPaginaActual--;
    }
  }
  siguientePagina() {
    if (this.historialPaginaActual < this.totalPaginas) {
      this.historialPaginaActual++;
    }
  }

  paginasArray(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  irAPagina(pagina: number) {
    this.historialPaginaActual = pagina;
  }
  mostrarToast(mensaje: string) {
    this.mensajeToast = mensaje;
    const toastElemento = document.getElementById('toastAlerta');
    if (toastElemento) {
      const toastBootstrap = new (window as any).bootstrap.Toast(toastElemento);
      toastBootstrap.show();
    }
  }
  cargarDivisiones(callback?: () => void): void {
    this.divisionService.obtenerDivisiones().subscribe({
      next: (divisiones) => {
        this.divisiones = divisiones.map(d => ({
          tipo: 'division',
          idDivison: d.idDivison,
          codigo: String(d.codigo),
          descripcion: d.nombre,
          seccion: String(d.fk_sesion),
          grupos: []
        }));
        const divisionesHistorial = this.divisiones.map(d => ({
          tipo: 'division',
          idDivison: d.idDivison,
          codigo: d.codigo,
          descripcion: d.descripcion,
          seccion: d.seccion
        }));

        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'division'),
          ...divisionesHistorial
        ];
        this.organizarHistorial();
        if (callback) callback();
      },
      error: (error) => {
        console.error('Error al cargar divisiones', error);
        this.mostrarToast('Error al cargar divisiones');
      }
    });
  }
  cargarGrupos(callback?: () => void): void {
    this.grupoService.obtenerGrupo().subscribe({
      next: (grupos) => {
        this.grupos = grupos.map(g => ({
          tipo: 'grupo',
          idGrupo: g.idGrupo,
          codigo: String(g.codigo),
          descripcion: g.nombre,
          division: String(g.fk_division),
          clases: []
        }));
        const gruposHistorial = this.grupos.map(g => {
          const divisionPadre = this.divisiones.find(d => String(d.idDivison) === g.division);
          const seccionId = divisionPadre ? divisionPadre.seccion : '';
          return {
            tipo: 'grupo',
            idGrupo: g.idGrupo,
            codigo: g.codigo,
            descripcion: g.descripcion,
            division: g.division,
            seccion: seccionId
          };
        });

        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'grupo'),
          ...gruposHistorial
        ];
        this.organizarHistorial();
        if (callback) callback();
      },
      error: (error) => {
        console.error('Error al cargar grupos', error);
        this.mostrarToast('Error al cargar grupos');
      }
    });
  }
  cargarClases(callback?: () => void): void {
    this.claeService.obtenerClase().subscribe({
      next: (clases) => {
        this.clases = clases.map(c => {
          const grupo = this.grupos.find(g => g.idGrupo === c.fk_grupo);
          return {
            tipo: 'clase',
            idClase: c.idClase,
            codigo: c.codigo,
            descripcion: c.nombre,
            grupo: grupo ? String(grupo.codigo) : String(c.fk_grupo),
            fkGrupo: c.fk_grupo,
            subclases: []
          };
        });

        const clasesHistorial = this.clases.map(c => {
          const grupoPadre = this.grupos.find(g => g.idGrupo === c.fkGrupo);
          const divisionId = grupoPadre?.division ?? '';
          const seccionId = this.divisiones.find(d => String(d.codigo) === divisionId)?.seccion ?? '';

          return {
            tipo: 'clase',
            idClase: c.idClase,
            codigo: c.codigo,
            descripcion: c.descripcion,
            grupo: c.grupo,
            division: divisionId,
            seccion: seccionId
          };
        });

        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'clase'),
          ...clasesHistorial
        ];

        this.organizarHistorial();
        if (callback) callback();

      },
      error: (error) => {
        console.error('Error al cargar clases', error);
        this.mostrarToast('Error al cargar clases');
      }
    });
  }
  cargarProductos(callback?: () => void): void {
    this.productoService.obtenerProducto().subscribe({

      next: (productos) => {

        this.productos = productos.map(p => {
          const clasePadre = this.clases.find(c => c.idClase === String(p.fk_clase));

          const grupo = clasePadre?.grupo || '';
          const division = this.grupos.find(g => g.codigo === grupo)?.division || '';
          const seccion = this.divisiones.find(d => d.idDivison == division)?.seccion || '';

          return {
            tipo: 'subclase',
            idProducto: p.idProducto,
            codigo: String(p.codigo),
            descripcion: p.nombre,
            clase: String(p.fk_clase),
            grupo,
            division,
            seccion
          };
        });

        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'subclase'),
          ...this.productos
        ];
        this.organizarHistorial();
        if (callback) callback();
      },
      error: (error) => {
        console.error('Error al cargar productos', error);
        this.mostrarToast('Error al cargar productos');
      }
    });
  }
  get divisionesFiltradas() {
    if (this.selectedSeccion && this.selectedSeccion !== '') {
      return this.divisiones.filter(d => String(d.seccion) === String(this.selectedSeccion));
    }
    return this.divisiones;
  }
  get gruposFiltrados() {
    if (this.selectedDivision && this.selectedDivision !== '') {
      return this.grupos.filter(g => String(g.division) === String(this.selectedDivision));
    }
    return this.grupos;
  }
  get clasesFiltradas() {
    if (this.selectedGrupo && this.selectedGrupo !== '') {
      return this.clases.filter(c => String(c.grupo) === String(this.selectedGrupo));
    }
    return this.clases;
  }
  confirmarEliminacion(): void {
    const item = this.elementoAEliminar;
    this.mostrarModalConfirmacion = false;

    switch (item.tipo) {
      case 'seccion':
        this.sesionService.eliminarSesion(item.idSesion).subscribe({
          next: () => {
            this.mostrarToastCreado('✅ ¡Sección eliminada!');
            this.sesionService.obtenerSesiones().subscribe({
              next: (data) => {
                this.secciones = data;
                this.cargarTodoHistorial();
              }
            });
          },
          error: () => this.mostrarToast('Error al eliminar sección')
        });
        break;

      case 'division':
        this.divisionService.eliminarDivision(item.idDivison).subscribe({
          next: () => {
            this.mostrarToastCreado('✅ ¡División eliminada!');
            this.cargarTodoHistorial();
          },
          error: () => this.mostrarToast('Error al eliminar división')
        });
        break;
      case 'grupo':
        this.grupoService.eliminarGrupo(item.idGrupo).subscribe({
          next: () => {
            this.mostrarToastCreado('✅ ¡Grupo eliminado!');
            this.cargarTodoHistorial();
          },
          error: () => this.mostrarToast('Error al eliminar grupo')
        });

        break;
      case 'clase':
        this.claeService.eliminarClase(item.idClase).subscribe({
          next: () => {
            this.mostrarToastCreado('✅ ¡Clase eliminada!');
            this.cargarTodoHistorial();
          },
          error: () => this.mostrarToast('Error al eliminar clase')
        });
        break;

      case 'subclase':
        this.productoService.eliminarProducto(item.idProducto).subscribe({
          next: () => {
            this.mostrarToastCreado('✅ ¡Producto eliminado!');
            this.cargarTodoHistorial();
          },
          error: () => this.mostrarToast('Error al eliminar producto')
        });
        break;

      default:
        this.mostrarToast('Tipo de ítem no soportado para eliminación');
    }
  }
  confirmarEliminarItem(item: any): void {
    this.elementoAEliminar = item;
    this.mostrarModalConfirmacion = true;
  }

  cancelarConfirmacion(): void {
    this.elementoAEliminar = null;
    this.mostrarModalConfirmacion = false;
  }
  cerrarToast() {
    const toastElemento = document.getElementById('toastAlerta');
    if (toastElemento) {
      const toastBootstrap = (window as any).bootstrap.Toast.getInstance(toastElemento);
      toastBootstrap?.hide();
    }
  }
  mostrarToastCreado(mensaje: string) {
    this.mensajeToastExito = mensaje;
    this.mostrarToastExito = true;

    setTimeout(() => {
      this.mostrarToastExito = false;
    }, 2000);
  }
  onSeccionSeleccionada(seccionId: string): void {
    this.selectedSeccion = seccionId;
    this.selectedDivision = '';
    this.selectedGrupo = '';
    this.selectedClase = '';
  }
  onGrupoSeleccionado(grupoCodigo: string): void {
    this.selectedGrupo = grupoCodigo;
    this.selectedClase = '';
  }

  cerrarToastExito() {
    this.mostrarToastExito = false;
  }
  tienePermiso(id: number): boolean {
    return this.permisosUsuario.includes(id);
  }
  cargarTodoHistorial(): void {
    this.sesionService.obtenerSesiones().subscribe({
      next: (sesiones) => {
        this.secciones = sesiones.map(s => ({
          idSesion: s.idSesion,
          codigo: String(s.codigo),
          descripcion: s.nombre
        }));
        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'seccion'),
          ...sesiones.map(s => ({
            tipo: 'seccion',
            idSesion: s.idSesion,
            codigo: String(s.codigo),
            descripcion: s.nombre,
            seccion: '',
            division: '',
            grupo: '',
            clase: '',
            unidad: ''
          }))
        ];

        this.cargarDivisiones(() => {
          this.cargarGrupos(() => {
            this.cargarClases(() => {
              this.cargarProductos(() => {
                this.organizarHistorial();
              });
            });
          });
        });
      },
      error: (error) => {
        this.mostrarToast('Error al recargar historial');
      }
    });
  }


}



