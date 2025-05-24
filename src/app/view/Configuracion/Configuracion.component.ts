import { Component, OnInit } from '@angular/core';
import { DivisionService } from 'src/app/service/Division.service';
import { GrupoService } from 'src/app/service/Grupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { SesionService } from 'src/app/service/Sesion.service';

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
  historialItemsPorPagina: number = 6;

  mensajeToast: string = '';
  mostrarToastExito: boolean = false;
  mensajeToastExito: string = '';

  constructor(private menuService: MenuService,
    private sesionService: SesionService,
    private divisionService: DivisionService,
    private grupoService: GrupoService
  ) { }

  ngOnInit() {
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    this.sesionService.obtenerSesiones().subscribe({
      next: (sesiones) => {
        console.log('Respuesta de la API de sesiones:', sesiones);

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

        this.secciones = this.historial.filter(h => h.tipo === 'seccion');
        console.log('Datos cargados de secciones:', this.secciones);

        this.selectedSeccion = this.secciones.length > 0 ? this.secciones[0].id : '';

        this.cargarDivisiones();
        this.cargarGrupos();
        this.organizarHistorial();
        this.divisiones = this.historial.filter(h => h.tipo === 'division');
        console.log('Datos cargados de divisiones:', this.divisiones);
        this.grupos = this.historial.filter(h => h.tipo === 'grupo');
        this.clases = this.historial.filter(h => h.tipo === 'clase');
        this.subclases = this.historial.filter(h => h.tipo === 'subclase');
        this.unidadesMedida = this.historial.filter(h => h.tipo === 'unidad');
      },
      error: (error) => {
        console.error('Error al cargar secciones', error);
        this.mostrarToast('Error al cargar secciones');
      }
    });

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

    codigoFinal = this.codigoInput !== '' ? this.codigoInput : '0';

    const codigoFinalNumber = Number(codigoFinal);

    if (isNaN(codigoFinalNumber)) {
      this.mostrarToast('El código debe ser un número válido');
      return;
    }
    switch (this.tipoSeleccionado) {
      case 'seccion':
        codigoFinal = String(this.codigoInput);
        break;
      case 'division':
        const seccionPadre = this.secciones.find(s => s.idSesion === Number(this.selectedSeccion));
        console.log('Sección seleccionada:', seccionPadre);
    
        codigoFinal = `${seccionPadre.codigo}${this.codigoInput}`;

        console.log('Código final para división:', codigoFinal);

        const dtoDivision = {
          Nombre: descripcionFinal,
          Codigo: codigoFinal, 
          fk_sesion: Number(this.selectedSeccion) 
        };

        console.log('DTO División:', dtoDivision);

        this.divisionService.crearDivision(dtoDivision).subscribe({
          next: (response) => {
            this.cargarDivisiones();
            this.codigoInput = '';
            this.descripcionInput = '';
            this.tipoSeleccionado = '';
            this.selectedSeccion = '';
            this.mostrarToastCreado('¡División creada exitosamente!');
          },
          error: (error) => {
            console.log('Error al crear la división', error);
            this.mostrarToast('Error al crear la división');
          }
        });
        return;

      case 'grupo':
        console.log("selectedSeccion:", this.selectedSeccion);
        console.log("selectedDivision:", this.selectedDivision);

        const selectedSeccionId = Number(this.selectedSeccion);
        const selectedDivisionId = Number(this.selectedDivision);

        if (isNaN(selectedSeccionId) || isNaN(selectedDivisionId)) {
          alert('Los valores seleccionados para sección y división no son válidos.');
          return;
        }

        console.log('Datos de divisiones:', this.divisiones);

        const divisionPadre = this.divisiones.find(d => d.idDivison === selectedDivisionId);
        const seccionPadreGrupo = this.secciones.find(s => s.id === selectedSeccionId);

        console.log('Division Padre:', divisionPadre);
        console.log('Sección Padre:', seccionPadreGrupo);

        codigoFinal = `${this.codigoInput}`;
        const dtoGrupo = {
          Nombre: this.descripcionInput.trim(),
          Codigo: Number(codigoFinal),
          fk_division: divisionPadre.idDivison,
          fk_sesion: seccionPadreGrupo.id
        };

        console.log('DTO Grupo:', dtoGrupo);

        this.grupoService.crearGrupo(dtoGrupo).subscribe({
          next: (response) => {
            this.cargarGrupos();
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
        const grupoPadre = this.grupos.find(g => g.codigo === this.selectedGrupo);
        if (!grupoPadre) {
          alert('Debe seleccionar un Grupo válido');
          return;
        }
        codigoFinal = `${grupoPadre.codigo}.${this.codigoInput}`;
        break;
      case 'subclase':
        const clasePadre = this.clases.find(c => c.codigo === this.selectedClase);
        if (!clasePadre) {
          alert('Debe seleccionar una Clase válida');
          return;
        }
        codigoFinal = `${clasePadre.codigo}.${this.codigoInput}`;
        if (this.selectedUnidad) {
          descripcionFinal += ` (${this.selectedUnidad})`;
        }
        break;
      case 'unidad':
        codigoFinal = typeof this.codigoInput === 'string' ? this.codigoInput.trim() : String(this.codigoInput);
        break;
    }

    const dtoCrear = {
      nombre: descripcionFinal,
      codigo: Number(codigoFinal)
    };

    this.sesionService.crearSesion(dtoCrear).subscribe({
      next: (response) => {
        const newItem = {
          tipo: this.tipoSeleccionado,
          codigo: codigoFinal,
          descripcion: descripcionFinal,
          seccion: this.tipoSeleccionado !== 'seccion' ? this.selectedSeccion : '',
          division: ['grupo', 'clase', 'subclase'].includes(this.tipoSeleccionado) ? this.selectedDivision : '',
          grupo: ['clase', 'subclase'].includes(this.tipoSeleccionado) ? this.selectedGrupo : '',
          clase: ['subclase'].includes(this.tipoSeleccionado) ? this.selectedClase : '',
          unidad: this.tipoSeleccionado === 'subclase' ? this.selectedUnidad : ''
        };

        this.historial.push(newItem);
        this.organizarHistorial();

        switch (this.tipoSeleccionado) {
          case 'seccion':
            this.secciones.push(newItem);
            break;
          case 'division':
            this.divisiones.push(newItem);
            break;
          case 'grupo':
            this.grupos.push(newItem);
            break;
          case 'clase':
            this.clases.push(newItem);
            break;
          case 'subclase':
            this.subclases.push(newItem);
            break;
          case 'unidad':
            this.unidadesMedida.push(newItem);
            break;
        }

        this.codigoInput = '';
        this.descripcionInput = '';
        this.selectedDivision = '';
        this.selectedGrupo = '';
        this.selectedClase = '';
        this.selectedUnidad = '';
        this.tipoSeleccionado = '';

        this.mostrarToastCreado(`¡${this.obtenerTitulo(this.tipoSeleccionado).replace(/\d\.\s/, '')} creada exitosamente!`);
      },
      error: (error) => {
        console.error('Error al crear la sesión', error);
        this.mostrarToast('Error al crear el código');
      }
    });
  }
  organizarHistorial(): void {
    const agrupado: any = [];

    for (const item of this.historial) {
      if (item.tipo === 'seccion') {
        agrupado.push({ ...item, divisiones: [] });
      }

      if (item.tipo === 'division') {
        const seccionPadre = agrupado.find((s: { codigo: string | undefined; }) => String(s.codigo) === String(item.seccion));
        if (seccionPadre) {
          seccionPadre.divisiones.push({ ...item, grupos: [] });
        }
      }

      if (item.tipo === 'grupo') {
        const seccionPadre = agrupado.find((seccion: { codigo: any; }) =>
          String(seccion.codigo) === String(item.seccion)
        );
        if (seccionPadre) {
          const divisionPadre = seccionPadre.divisiones.find((division: any) =>
            String(division.codigo) === String(item.division)
          );

          if (divisionPadre) {
            divisionPadre.grupos.push({ ...item, clases: [] });
          }
        }
      }

      if (item.tipo === 'clase') {
        for (const seccion of agrupado) {
          for (const division of seccion.divisiones) {
            const grupoPadre = division.grupos.find((g: { codigo: string | undefined; }) => g.codigo === item.grupo);
            if (grupoPadre) {
              grupoPadre.clases.push({ ...item, subclases: [] });
            }
          }
        }
      }

      if (item.tipo === 'subclase') {
        for (const seccion of agrupado) {
          for (const division of seccion.divisiones) {
            for (const grupo of division.grupos) {
              const clasePadre = grupo.clases.find((c: { codigo: string | undefined; }) => c.codigo === item.clase);
              if (clasePadre) {
                clasePadre.subclases.push({ ...item });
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

            for (const subclase of clase.subclases) {
              visual.push({ tipo: 'subclase', ...subclase });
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
  cargarDivisiones(): void {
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
        console.log('Datos cargados de divisiones:', this.divisiones);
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
      },
      error: (error) => {
        console.error('Error al cargar divisiones', error);
        this.mostrarToast('Error al cargar divisiones');
      }
    });
  }

  cargarGrupos(): void {
    this.grupoService.obtenerGrupo().subscribe({
      next: (grupos) => {
        this.grupos = grupos.map(g => ({
          tipo: 'grupo',
          codigo: String(g.codigo),
          descripcion: g.nombre,
          division: String(g.fk_division),
          seccion: String(g.fk_sesion),
          clases: []
        }));
        const gruposHistorial = this.grupos.map(g => ({
          tipo: 'grupo',
          codigo: g.codigo,
          descripcion: g.descripcion,
          division: g.division,
          seccion: g.seccion
        }));
        this.historial = [
          ...this.historial.filter(h => h.tipo !== 'grupo'),
          ...gruposHistorial
        ];
        console.table(this.historial.filter(h => h.tipo === 'grupo'), ['codigo', 'descripcion', 'division', 'seccion']);

        this.organizarHistorial();
      },
      error: (error) => {
        console.error('Error al cargar grupos', error);
        this.mostrarToast('Error al cargar grupos');
      }
    })
  }
  get divisionesFiltradas() {
    return this.selectedSeccion
      ? this.divisiones.filter(d => d.seccion === this.selectedSeccion)
      : [];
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

  cerrarToastExito() {
    this.mostrarToastExito = false;
  }
}



