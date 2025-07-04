import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { GrupoInscrito } from 'src/app/model/InscripcionGrupo.model';
import { ConvocatoriaCompleta } from 'src/app/model/ObtenerConvocatoria.models';
import { AreaTrabajoService } from 'src/app/service/AreaTrabajo.service';
import { CicloVidaService } from 'src/app/service/CicloVida.service';
import { ConvocatoriaService } from 'src/app/service/Convocatoria.service';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { PoblacionCondicionService } from 'src/app/service/PoblacionCondicion.service';
import { PoblacionGrupoService } from 'src/app/service/PoblacionGrupo.service';
import { ProductoService } from 'src/app/service/Producto.service';

@Component({
  selector: 'app-gestionar-proyecto',
  templateUrl: './gestionar-proyecto.component.html',
  styleUrls: ['./gestionar-proyecto.component.css']
})
export class GestionarProyectoComponent implements OnInit {
  isSidebarReduced: boolean = false;
  isModalOpen: boolean = false;
  router: any;
  contadorObjetivos = 1;
  nuevoObjetivo = '';
  listaObjetivos: { id: number; texto: string }[] = [];
  isCollapsed: boolean[] = [false, false, false, false];

  convocatorias: ConvocatoriaCompleta[] = [];
  gruposFiltrados: GrupoInscrito[] = [];
  grupoSeleccionado: number | null = null;
  convocatoriaSeleccionada: number | null = null;
  grupoActual: GrupoInscrito | null = null;
  semestresPorDocumento: { [documento: string]: number } = {};
  productosFiltradoss: any[] = [];

  integrantesGrupo: {
    documento: string;
    nombreCompleto: string;
    vinculacion: string;
  }[] = [];

  combinacionesUnicas: {
    dependencia: string;
    facultad: string;
    programa: string;
  }[] = [];

  actividades = [
    {
      nombre: 'Actividad 1',
      semanas: new Array(16).fill(false)
    }
  ];

  areasTrabajo: any[] = [];
  ciclosVida: any[] = [];
  poblacionCondicion: any[] = [];
  gruposPoblacionales: any[] = [];

  areasSeleccionadas: number[] = [];
  ciclosSeleccionados: number[] = [];
  condicionesSeleccionadas: number[] = [];
  gruposSeleccionados: number[] = [];
  productos: any[] = [];
  busquedaProducto: string = '';
  productosSeleccionados: any[] = [];

  constructor(private menuService: MenuService,
    private convocatoriaService: ConvocatoriaService,
    private grupoService: InscripcionGrupoService,
    private infoCoordinadorService: InfoCoordinadorService,
    private cdr: ChangeDetectorRef,
    private areaTrabajoService: AreaTrabajoService,
    private cicloVidaService: CicloVidaService,
    private poblacionCondicionService: PoblacionCondicionService,
    private poblacionGrupoService: PoblacionGrupoService,
    private productoService: ProductoService
  ) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    this.cargarConvocatorias();
    this.cargarGruposAceptados();
    this.areaTrabajoService.obtenerAreasTrabajo().subscribe(data => this.areasTrabajo = data);
    this.cicloVidaService.obtenerCicloVida().subscribe(data => this.ciclosVida = data);
    this.poblacionCondicionService.obtenerPoblacion().subscribe(data => this.poblacionCondicion = data);
    this.poblacionGrupoService.obtenerPoblacionGrupo().subscribe(data => this.gruposPoblacionales = data);
    this.productoService.obtenerProducto().subscribe({
      next: (data) => {
        this.productos = data;
      },
      error: (err) => {
        console.error('❌ Error al cargar productos', err);
      }
    });

  }
  dividirEnPares(lista: any[]): any[][] {
    const pares = [];
    for (let i = 0; i < lista.length; i += 2) {
      pares.push([lista[i], lista[i + 1]]);
    }
    return pares;
  }

  agregarObjetivo(): void {
    const input = document.getElementById("objetivoEspecifico") as HTMLInputElement;
    const lista = document.getElementById("listaObjetivos");

    if (input && lista && input.value.trim() !== "") {
      const li = document.createElement("li");
      li.className = "list-group-item d-flex align-items-center";

      li.innerHTML = `
          <span class="numero me-2">${this.contadorObjetivos}.</span>  
          <span class="objetivo-texto flex-grow-1">${input.value}</span>  
          <button class="btn btn-danger btn-sm eliminar-btn">Eliminar</button>
        `;

      const botonEliminar = li.querySelector(".eliminar-btn") as HTMLButtonElement;
      botonEliminar.addEventListener("click", () => this.eliminarObjetivo(li));

      lista.appendChild(li);

      this.contadorObjetivos++;
      input.value = "";
    }
  }

  eliminarObjetivo(elemento: HTMLElement): void {
    elemento.remove();
    this.reenumerarObjetivos();
  }

  reenumerarObjetivos(): void {
    const lista = document.getElementById("listaObjetivos");
    if (!lista) return;

    const items = Array.from(lista.children) as HTMLElement[];
    this.contadorObjetivos = 1;

    for (const li of items) {
      const numero = li.querySelector(".numero");
      if (numero) {
        numero.textContent = `${this.contadorObjetivos}.`;
        this.contadorObjetivos++;
      }
    }
  }

  toggleAccordion(index: number): void {
    this.isCollapsed[index] = !this.isCollapsed[index];
  }

  cargarConvocatorias(): void {
    this.convocatoriaService.obtenerConvocatorias().subscribe({
      next: (data) => {
        const hoy = new Date();

        this.convocatorias = data.filter(c => {
          const inicio = new Date(c.fechaInicio);
          const cierre = new Date(c.fechaFin);
          return hoy >= inicio && hoy <= cierre;
        });
      },
      error: (error) => {
        console.error('Error al obtener convocatorias', error);
      }
    });
  }
  cargarGruposAceptados(): void {
    const documento = localStorage.getItem('documento');

    if (!documento) {
      console.error('❌ No se encontró el documento del usuario');
      return;
    }

    this.grupoService.obtenerHistorialGrupo(documento).subscribe({
      next: (grupos) => {
        const gruposPorId = new Map<number, GrupoInscrito[]>();

        grupos.forEach(grupo => {
          if (!gruposPorId.has(grupo.idGrupo)) {
            gruposPorId.set(grupo.idGrupo, []);
          }
          gruposPorId.get(grupo.idGrupo)!.push(grupo);
        });

        const gruposLiderYAceptado: GrupoInscrito[] = [];

        gruposPorId.forEach((historialGrupo, idGrupo) => {
          const grupoMasReciente = historialGrupo.reduce((a, b) =>
            new Date(a.fechaCreacion) > new Date(b.fechaCreacion) ? a : b
          );

          const lider = grupoMasReciente.internos.find(i => i.esLider);
          const esLider = lider?.documento === documento;
          const estado = grupoMasReciente.estadoActual?.toLowerCase() === 'aceptado';

          if (esLider && estado) {
            gruposLiderYAceptado.push(grupoMasReciente);
          }
        });

        this.gruposFiltrados = gruposLiderYAceptado;
      },
      error: (error) => {
        console.error('❌ Error al obtener historial de grupos', error);
      }
    });
  }
  onGrupoSeleccionado(): void {

    if (!this.grupoSeleccionado || !this.convocatoriaSeleccionada) {
      console.warn('⚠️ Debes seleccionar un grupo y una convocatoria.');
      this.grupoActual = null;
      this.integrantesGrupo = [];
      return;
    }

    const grupo = this.gruposFiltrados.find(g => g.idGrupo === this.grupoSeleccionado);
    if (!grupo) {
      this.grupoActual = null;
      this.integrantesGrupo = [];
      return;
    }

    this.grupoActual = grupo;
    this.integrantesGrupo = [
      ...grupo.internos.map(i => ({
        documento: String(i.documento),
        nombreCompleto: `${i.nombres} ${i.apellidos}`,
        vinculacion: i.estatus || 'Interno'
      })),
      ...(grupo.externos?.map(e => ({
        documento: String(e.documentoIdentidad),
        nombreCompleto: `${e.nombres} ${e.apellidos}`,
        vinculacion: 'Externo'
      })) ?? [])
    ];
    const estudiantes = this.integrantesGrupo.filter(i => i.vinculacion != 'Externo');
    estudiantes.forEach(estudiante => {
      this.infoCoordinadorService.obtenerSemestre(estudiante.documento).subscribe({
        next: (semestres) => {
          const semestre = semestres[0];
          if (semestre && semestre.documento) {
            this.semestresPorDocumento[String(semestre.documento)] = semestre.estp_semestreactual;
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          console.warn(`❌ No se encontró semestre para ${estudiante.documento}`, err);
        }
      });
    });
    this.combinacionesUnicas = [];
    const combinacionesSet = new Set<string>();

    grupo.internos.forEach(integrante => {
      const dependencia = 'N/D';
      const facultad = integrante.dependencia ?? 'N/D';
      const programa = integrante.programa ?? 'N/D';

      const clave = `${dependencia}|${facultad}|${programa}`;
      if (!combinacionesSet.has(clave)) {
        combinacionesSet.add(clave);
        this.combinacionesUnicas.push({ dependencia, facultad, programa });
      }
    });
  }
  obtenerSemestre(documento: string): number | string {
    return this.semestresPorDocumento[documento] ?? 'N/A';
  }

  Salir() {
    this.router.navigate(['/principal']);
  }
  agregarActividad() {
    this.actividades.push({
      nombre: `Actividad ${this.actividades.length + 1}`,
      semanas: new Array(16).fill(false)
    });
  }
  toggleSemanasHasta(actividad: any, index: number) {
    const activar = !actividad.semanas[index];
    for (let i = 0; i < actividad.semanas.length; i++) {
      actividad.semanas[i] = i <= index ? activar : false;
    }
  }
  toggleSeleccion(id: number, lista: number[]): void {
    const index = lista.indexOf(id);
    if (index >= 0) {
      lista.splice(index, 1);
    } else {
      lista.push(id);
    }
  }
  get productosFiltrados(): any[] {
    if (!this.busquedaProducto) return this.productos;
    return this.productos.filter(p =>
      p.nombre?.toLowerCase().includes(this.busquedaProducto.toLowerCase())
    );
  }
  filtrarProductos() {
    const query = this.busquedaProducto.toLowerCase();
    this.productosFiltradoss = this.productos.filter(p =>
      p.nombre.toLowerCase().includes(query)
    );
  }

  agregarProductoSeleccionado(producto: any) {
    this.productosSeleccionados.push({
      ...producto,
      cantidad: null,
      unidad: '',
      valorUnitario: null
    });
    this.busquedaProducto = '';
    this.productosFiltradoss = [];
  }

  eliminarProducto(index: number) {
    this.productosSeleccionados.splice(index, 1);
  }

}
