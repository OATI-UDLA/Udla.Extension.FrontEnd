import { Component, OnInit } from '@angular/core';
import { AreaTrabajo } from 'src/app/model/AreaTrabajo.model';
import { Linea } from 'src/app/model/Linea.model';
import { Objetivo } from 'src/app/model/Objetivo.model';
import { LineaService } from 'src/app/service/Linea.service';
import { MenuService } from 'src/app/service/menu.service';
import { ObjetivoService } from 'src/app/service/Objetivo.service';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { ModalidadService } from 'src/app/service/Modalidad.service';
import { Modalidad } from 'src/app/model/Modalidad.model';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { CicloVida } from 'src/app/model/CicloVida.model';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionCondicion } from 'src/app/model/PoblacionCondicion.model';
import { PoblacionGrupo } from 'src/app/model/PoblacionGrupo.model';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';
import { Router } from '@angular/router';
@Component({
  selector: 'app-IndicadoresCobertura',
  templateUrl: './IndicadoresCobertura.component.html',
  styleUrls: ['./IndicadoresCobertura.component.css']
})
export class IndicadoresCoberturaComponent implements OnInit {
  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  alerta: string | null = null;
  editando: { [seccionKey: string]: { [id: string]: any } } = {};
  mostrarModalConfirmacion = false;
  mensajeConfirmacion = '';
  elementoAEliminar: any = null;
  seccionAEliminar: string = '';

  constructor(private menuService: MenuService,
    private lineaService: LineaService,
    private AreaTrabajo: AreaTrabajoService,
    private ModalidadService: ModalidadService,
    private CicloVidaService: CicloVidaService,
    private PoblacionServices: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
    private router: Router,

  ) { }

  ngOnInit() {
    this.secciones.forEach(seccion => {
      seccion.paginaActual = 1;
      seccion.itemsPorPagina = 3;
      this.recargarSeccion(seccion.key);
    });
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
  }
  secciones = [
    {
      key: 'areas',
      titulo: 'Áreas de Trabajo',
      icon: 'fa-building',
      nombreSingular: 'área',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    },
    {
      key: 'ciclo',
      titulo: 'Población por Ciclo de Vida',
      icon: 'fa-child',
      nombreSingular: 'ciclo',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    },
    {
      key: 'condicion',
      titulo: 'Población por Condición',
      icon: 'fa-wheelchair',
      nombreSingular: 'condición',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    },
    {
      key: 'lineas',
      titulo: 'Líneas de Profundización',
      icon: 'fa-layer-group',
      nombreSingular: 'línea',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    },
    {
      key: 'modalidades',
      titulo: 'Modalidad',
      icon: 'fa-cogs',
      nombreSingular: 'modalidad',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    },
    {
      key: 'grupos',
      titulo: 'Población por grupos',
      icon: 'fa-users',
      nombreSingular: 'grupo',
      items: [] as { id: number | string, nombre: string, descripcion: string }[],
      nuevo: '',
      alerta: '',
      abierto: false,
      paginaActual: 1,
      itemsPorPagina: 3
    }
  ];

  recargarSeccion(key: string): void {
    switch (key) {
      case 'lineas':
        this.lineaService.getLineas().subscribe({
          next: (data: any[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(linea => ({
                id: linea.idLineaProfundizacion,
                nombre: linea.nombre,
                descripcion: linea.descripcion
              }));
            }
          },
          error: err => console.error('Error al cargar líneas:', err)
        });
        break;
      case 'areas':
        this.AreaTrabajo.obtenerAreasTrabajo().subscribe({
          next: (data: AreaTrabajo[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(area => ({
                id: area.idAreaTrabajo,
                nombre: area.nombre,
                descripcion: area.descripcion || ""

              }));
            }
          },
          error: err => console.error('Error al cargar áreas de trabajo:', err)
        });
        break;
      case 'modalidades':
        this.ModalidadService.obtenerModalidades().subscribe({
          next: (data: Modalidad[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(mod => ({
                id: mod.idModalidad,
                nombre: mod.nombre,
                descripcion: mod.descripcion
              }));
            }
          },
          error: err => console.error('Error al cargar modalidades:', err)
        });
        break;
      case 'ciclo':
        this.CicloVidaService.obtenerCicloVida().subscribe({
          next: (data: CicloVida[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(ciclo => ({
                id: ciclo.idCicloVida,
                nombre: ciclo.nombre,
                descripcion: ""
              }));
            }
          },
          error: err => console.error('Error al cargar ciclos de vida:', err)
        });
        break;
      case 'condicion':
        this.PoblacionServices.obtenerPoblacion().subscribe({
          next: (data: PoblacionCondicion[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(condicion => ({
                id: condicion.idPoblacion,
                nombre: condicion.nombre,
                descripcion: ""
              }));
            }
          },
          error: err => console.error('Error al cargar condiciones de población:', err)
        });
        break;
      case 'grupos':
        this.poblacionGrupoService.obtenerPoblacionGrupo().subscribe({
          next: (data: any[]) => {
            const seccion = this.obtenerSeccion(key);
            if (seccion) {
              seccion.items = data.map(grupo => ({
                id: grupo.idGrupo,
                nombre: grupo.nombre,
                descripcion: grupo.descripcion || ""
              }));
            }
          },
          error: err => console.error('Error al cargar grupos de población:', err)
        });
        break;
      default:
        console.warn(`No hay servicio para la clave '${key}'`);
        break;
    }
  }
  agregar(seccionKey: string): void {
    const seccion = this.obtenerSeccion(seccionKey);
    if (!seccion) return;
    switch (seccionKey) {
      case 'lineas':
        if (!seccion.nuevo) return;
        const nuevaLinea: Linea = {
          idLineaProfundizacion: '',
          nombre: seccion.nuevo
        };
        this.lineaService.crearLinea(nuevaLinea).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Linea creada con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);

          },
          error: err => console.error('Error al crear línea:', err)
        });
        break;
      case 'areas':
        if (!seccion.nuevo) return;
        const nuevaAreaTrabajo: AreaTrabajo = {
          idAreaTrabajo: 0,
          nombre: seccion.nuevo,
          descripcion: "",
        };
        this.AreaTrabajo.crearAreaTrabajo(nuevaAreaTrabajo).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Área de trabajo creada con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          },
          error: err => console.error('Error al crear área de trabajo:', err)
        });
        break;
      case 'modalidades':
        if (!seccion.nuevo) return;
        const nuevaModalidad: Modalidad = {
          idModalidad: 0,
          nombre: seccion.nuevo,
          descripcion: ""
        };
        this.ModalidadService.crearModalidad(nuevaModalidad).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Modalidad creada con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          },
          error: err => console.error('Error al crear modalidad:', err)
        });
        break;
      case 'ciclo':
        if (!seccion.nuevo) return;
        const nuevoCicloVida: CicloVida = {
          idCicloVida: 0,
          nombre: seccion.nuevo,
          descripcion: "",
          estado: 1
        };
        this.CicloVidaService.crear(nuevoCicloVida).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Ciclo de vida creado con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          },
          error: err => console.error('Error al crear ciclo de vida:', err)
        });
        break;
      case 'condicion':
        if (!seccion.nuevo) return;
        const nuevaCondicion: PoblacionCondicion = {
          idPoblacion: 0,
          nombre: seccion.nuevo,
          descripcion: "",
          estado: 1
        };
        this.PoblacionServices.crearPoblacion(nuevaCondicion).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Condición creada con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          },
          error: err => console.error('Error al crear condición:', err)
        });
        break;
      case 'grupos':
        if (!seccion.nuevo) return;
        const nuevoGrupo: PoblacionGrupo = {
          idGrupo: 0,
          nombre: seccion.nuevo,
          descripcion: "",
        };
        this.poblacionGrupoService.crearPoblacionGrupo(nuevoGrupo).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            seccion.nuevo = '';
            seccion.alerta = '✅ ¡Grupo creado con éxito!';
            setTimeout(() => seccion.alerta = '', 3000);
          },
          error: err => console.error('Error al crear grupo:', err)
        });
        break;
      default:
        console.warn(`No hay lógica de creación para la sección: ${seccionKey}`);
    }
  }
  iniciarEdicion(seccionKey: string, item: any): void {
    if (!this.editando[seccionKey]) {
      this.editando[seccionKey] = {};
    }
    this.editando[seccionKey][item.id] = { ...item };
  }
  cancelarEdicion(seccionKey: string, id: any): void {
    if (this.editando[seccionKey]) {
      delete this.editando[seccionKey][id];
    }
  }
  guardarEdicion(seccionKey: string, id: any): void {
    const itemEditado = this.editando[seccionKey]?.[id];
    if (!itemEditado) return;
    switch (seccionKey) {
      case 'lineas':
        const lineaActualizada: Linea = {
          idLineaProfundizacion: itemEditado.id,
          nombre: itemEditado.nombre
        };
        this.lineaService.actualizarLinea(lineaActualizada).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ ¡Línea editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }

          },
          error: err => console.error('Error al editar línea:', err)
        });
        break;
      case 'modalidades':
        const modalidad: Modalidad = {
          idModalidad: itemEditado.id,
          nombre: itemEditado.nombre,
          descripcion: itemEditado.descripcion
        };
        this.ModalidadService.editarModalidad(modalidad).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ Modalidad editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al editar modalidad:', err)
        });
        break;
      case 'areas':
        const areaTrabajos: AreaTrabajo = {
          idAreaTrabajo: itemEditado.id,
          nombre: itemEditado.nombre,
          descripcion: itemEditado.descripcion,
        };
        this.AreaTrabajo.editarAreaTrabajo(areaTrabajos).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ ¡Area de Trabajo editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al editar área de trabajo:', err)
        });
        break;
      case 'ciclo':
        const cicloVida: CicloVida = {
          idCicloVida: itemEditado.id,
          nombre: itemEditado.nombre,
          descripcion: itemEditado.descripcion || "",
          estado: 1
        };
        this.CicloVidaService.editarCicloVida(cicloVida).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ ¡Ciclo de vida editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al editar ciclo de vida:', err)
        });
        break;
      case 'condicion':
        const condicion: PoblacionCondicion = {
          idPoblacion: itemEditado.id,
          nombre: itemEditado.nombre,
          descripcion: itemEditado.descripcion || "",
          estado: 1
        };
        this.PoblacionServices.editarPoblacion(condicion).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ ¡Población editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al editar condición:', err)
        });
        break;
      case 'grupos':
        const grupo: PoblacionGrupo = {
          idGrupo: itemEditado.id,
          nombre: itemEditado.nombre,
          descripcion: itemEditado.descripcion || ""
        };
        this.poblacionGrupoService.editarPoblacionGrupo(grupo).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            this.cancelarEdicion(seccionKey, id);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '✅ ¡Grupo Poblacional editada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al editar grupo:', err)
        });
        break;
      default:
        console.warn(`No hay lógica de edición para la sección: ${seccionKey}`);
    }
  }
  cancelarConfirmacion() {
    this.mostrarModalConfirmacion = false;
    this.elementoAEliminar = null;
    this.seccionAEliminar = '';
  }
  eliminar(seccionKey: string, item: any): void {
    this.mensajeConfirmacion = 'Esta acción no se puede deshacer.';
    this.seccionAEliminar = seccionKey;
    this.elementoAEliminar = item;
    this.mostrarModalConfirmacion = true;
  }

  confirmarEliminacion() {
    const item = this.elementoAEliminar;
    const seccionKey = this.seccionAEliminar;

    if (!item || !seccionKey) return;
    this.mostrarModalConfirmacion = false;


    switch (seccionKey) {
      case 'lineas':
        this.lineaService.eliminarLinea(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Línea eliminada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar línea:', err)
        });
        break;

      case 'modalidades':
        this.ModalidadService.eliminarModalidad(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Modalidad eliminada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar modalidad:', err)
        });
        break;
      case 'areas':
        if (item.id <= 0) {
          console.error('ID inválido para eliminación:', item.id);
          return;
        }

        this.AreaTrabajo.eliminarAreaTrabajo(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Area de Trabajo eliminado con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar área de trabajo:', err)
        });
        break;
      case 'ciclo':
        if (item.id <= 0) {
          console.error('ID inválido para eliminación:', item.id);
          return;
        }
        this.CicloVidaService.eliminarCicloVida(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Ciclo de vida eliminado con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar ciclo de vida:', err)
        });
        break;
      case 'condicion':
        if (item.id <= 0) {
          console.error('ID inválido para eliminación:', item.id);
          return;
        }
        this.PoblacionServices.eliminarPoblacion(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Población eliminada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar condición:', err)
        });
        break;
      case 'grupos':
        if (item.id <= 0) {
          console.error('ID inválido para eliminación:', item.id);
          return;
        }
        this.poblacionGrupoService.eliminarPoblacionGrupo(item.id).subscribe({
          next: () => {
            this.recargarSeccion(seccionKey);
            const seccion = this.obtenerSeccion(seccionKey);
            if (seccion) {
              seccion.alerta = '❌ ¡Grupo eliminada con éxito!';
              setTimeout(() => seccion.alerta = '', 3000);
            }
          },
          error: err => console.error('Error al eliminar grupo:', err)
        });
        break;
      default:
        console.warn(`No hay lógica de eliminación para la sección: ${seccionKey}`);
    }
  }
  toggleSeccion(key: string): void {
    const seccion = this.secciones.find(s => s.key === key);
    if (seccion) {
      seccion.abierto = !seccion.abierto;
    }
  }
  obtenerSeccion(key: string) {
    return this.secciones.find(sec => sec.key === key);
  }
  getItemsPaginados(seccion: any): any[] {
    const inicio = (seccion.paginaActual - 1) * seccion.itemsPorPagina;
    const fin = inicio + seccion.itemsPorPagina;
    return seccion.items.slice(inicio, fin);
  }
  getTotalPaginas(seccion: any): number {
    return Math.ceil(seccion.items.length / seccion.itemsPorPagina);
  }
  cambiarPagina(key: string, nuevaPagina: number): void {
    const seccion = this.obtenerSeccion(key);
    if (seccion) {
      seccion.paginaActual = nuevaPagina;
    }
  }
  capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  Salir() {
    this.router.navigate(['/principal']);
  }
  obtenerClaseAlerta(alerta: string): string {
    if (alerta.startsWith('✅')) return 'alerta-success';
    if (alerta.startsWith('❌')) return 'alerta-error';
    if (alerta.startsWith('⚠️')) return 'alerta-warning';
    return 'alerta-info';
  }

}
