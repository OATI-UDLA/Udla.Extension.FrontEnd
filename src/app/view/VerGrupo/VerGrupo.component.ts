import { AfterViewInit, Component, OnInit } from '@angular/core';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { GrupoInscrito, UsuarioInterno } from 'src/app/model/InscripcionGrupo.model';
import { ObjetivoGrupo } from 'src/app/model/ObjetivoGrupo.model';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { MenuService } from 'src/app/service/menu.service';
import { Router } from '@angular/router';

import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { SolicitudCambioLiderService } from 'src/app/service/SolicitudCambioLiderService.service';
declare var bootstrap: any;


@Component({
  selector: 'app-VerGrupo',
  templateUrl: './VerGrupo.component.html',
  styleUrls: ['./VerGrupo.component.css']
})
export class VerGrupoComponent implements OnInit, AfterViewInit {
  isSidebarReduced: boolean = false;
  grupos: GrupoInscrito[] = [];
  currentPage = 1;
  itemsPerPage = 4;
  generandoPDF: boolean = false;
  cargando = true;
  grupoSeleccionado: GrupoInscrito | null = null;
  liderSeleccionado: UsuarioInterno | null = null;
  correoCoordinador: string = '';
  telefonoCoordinador: string = '';
  objetivosGrupoSeleccionado: ObjetivoGrupo[] = [];
  ordenColumna: string = '';
  ordenAscendente: boolean = true;
  semestresPorDocumento: { [documento: string]: number } = {};
  historialCompleto: GrupoInscrito[] = [];
  todosLosGrupos: GrupoInscrito[] = [];
  mostrarSoloLider: boolean = false;
  documentoUsuario: string = '';
  grupoParaAsignarLider: any = null;
  integrantesInternos: any[] = [];
  nuevoLiderDocumento: string = '';
  archivoLiderCambio: File | null = null;
  observacionCambioLider: string = '';

  alertaVisible = false;
  alertaMensaje = '';
  alertaTipo: 'exito' | 'error' | 'advertencia' = 'exito';
  solicitudesCambioLider: any[] = [];
  private modalConfirmacion: any | null = null;

  constructor(private menuService: MenuService,
    private grupoService: InscripcionGrupoService,
    private infoCoordinadorService: InfoCoordinadorService,
    private router: Router,
    private inscripcionGrupo: InscripcionGrupoService,
    private solicitudCambioLiderService: SolicitudCambioLiderService
  ) { }

  ngOnInit(): void {
    this.cargando = true;
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    const documento = localStorage.getItem('documento');
    if (documento) {
      this.documentoUsuario = documento;

      this.grupoService.obtenerHistorialGrupo(documento).subscribe({
        next: (data) => {
          this.todosLosGrupos = data;

          const gruposPorId = new Map<number, GrupoInscrito[]>();
          data.forEach(grupo => {
            if (!gruposPorId.has(grupo.idGrupo)) gruposPorId.set(grupo.idGrupo, []);
            gruposPorId.get(grupo.idGrupo)!.push(grupo);
          });

          const gruposUnicos = new Map<number, GrupoInscrito>();

          gruposPorId.forEach((historialGrupo, idGrupo) => {
            const grupoMasReciente = historialGrupo.reduce((a, b) =>
              new Date(a.fechaCreacion) > new Date(b.fechaCreacion) ? a : b
            );

            const lider = grupoMasReciente.internos.find(i => i.esLider);
            const esLiderDelGrupo = (lider?.documento?.toString() ?? '') === documento.toString();

            gruposUnicos.set(idGrupo, {
              ...grupoMasReciente,
              internos: grupoMasReciente.internos,
              estadoActual: grupoMasReciente.estadoActual,
              liderNombreCompleto: lider ? `${lider.nombres} ${lider.apellidos}` : 'Sin líder',
              liderDocumento: lider?.documento?.toString() || '',
              esLiderDelGrupo
            });
          });
          const participaEn = (g: GrupoInscrito) => {
            const doc = documento.toString();
            const soyLider = (g.liderDocumento?.toString() ?? '') === doc || g.esLiderDelGrupo === true;
            const soyInterno = (g.internos ?? []).some(i => i?.documento?.toString() === doc);
            const soyExterno = (g.externos ?? []).some(e =>
              e?.documentoIdentidad?.toString() === doc || e?.documentoIdentidad?.toString() === doc
            );
            return soyLider || soyInterno || soyExterno;
          };

          this.grupos = Array.from(gruposUnicos.values()).filter(participaEn);

          this.cargando = false;
        },
        error: (err) => {
          console.error('❌ Error cargando historial de grupos', err);
          this.cargando = false;
        }
      });

    } else {
      console.error('❌ No se encontró documento en localStorage');
      this.cargando = false;
    }
    this.solicitudCambioLiderService.obtenerSolicitudes(this.documentoUsuario).subscribe(solicitudes => {
      this.solicitudesCambioLider = solicitudes;
    });
  }
  filtrarPor(columna: string) {
    if (this.ordenColumna === columna) {
      this.ordenAscendente = !this.ordenAscendente;
    } else {
      this.ordenColumna = columna;
      this.ordenAscendente = true;
    }

    this.grupos.sort((a, b) => {
      let valorA: any;
      let valorB: any;

      switch (columna) {
        case 'grupo':
          valorA = a.titulo?.toLowerCase() || '';
          valorB = b.titulo?.toLowerCase() || '';
          break;

        case 'lider':
          valorA = (a.liderNombreCompleto || '').toLowerCase();
          valorB = (b.liderNombreCompleto || '').toLowerCase();
          break;

        case 'fecha':
          valorA = new Date(a.fechaCreacion);
          valorB = new Date(b.fechaCreacion);
          break;

        case 'estado':
          valorA = a.estadoActual?.toLowerCase() || '';
          valorB = b.estadoActual?.toLowerCase() || '';
          break;
      }

      if (valorA < valorB) return this.ordenAscendente ? -1 : 1;
      if (valorA > valorB) return this.ordenAscendente ? 1 : -1;
      return 0;
    });
  }
  ngAfterViewInit(): void {
    const tooltipTriggerList = Array.from(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.forEach(tooltipTriggerEl => {
      new bootstrap.Tooltip(tooltipTriggerEl);
    });
  }
  obtenerSemestre(documento: any): number | string {
    return this.semestresPorDocumento[documento?.toString()] ?? 'N/A';
  }

  filtroActivo(columna: string): boolean {
    return this.ordenColumna === columna;
  }
  iconoOrden(columna: string): string {
    if (this.ordenColumna !== columna) return 'fas fa-sort';
    return this.ordenAscendente ? 'fas fa-sort-up' : 'fas fa-sort-down';
  }
  seleccionarProyecto(grupo: GrupoInscrito) {
    this.grupoSeleccionado = grupo;
    this.historialCompleto = this.todosLosGrupos
      .filter(g => g.idGrupo === grupo.idGrupo)
      .sort((a, b) => new Date(a.fechaCreacion).getTime() - new Date(b.fechaCreacion).getTime());

    this.liderSeleccionado = grupo.internos.find(i => i.esLider === true) || null;
    const estudiantes = grupo.internos.filter(i => i.tipoVinculacion === 'Estudiante');

    this.grupoService.obtenerObjetivosGrupo(grupo.idGrupo.toString()).subscribe({
      next: (data) => {
        this.objetivosGrupoSeleccionado = data;
      },
      error: (err) => console.error('Error al obtener objetivos:', err)
    });

    if (this.liderSeleccionado?.documento) {
      this.infoCoordinadorService.obtenerInfoCoordinador(this.liderSeleccionado.documento).subscribe({
        next: (datos) => {
          if (datos.length > 0) {
            this.correoCoordinador = datos[0].peng_emailinstitucional;
            this.telefonoCoordinador = datos[0].pege_Telefono;
          } else {
            this.correoCoordinador = 'No disponible';
            this.telefonoCoordinador = 'No disponible';
          }
        },
        error: (err) => {
          console.error('Error al obtener info del coordinador:', err);
          this.correoCoordinador = 'Error';
          this.telefonoCoordinador = 'Error';
        }
      });
    }
    estudiantes.forEach(estudiante => {
      this.infoCoordinadorService.obtenerSemestre(estudiante.documento).subscribe({
        next: (semestres) => {
          const semestre = semestres[0];
          if (semestre && semestre.documento) {
            this.semestresPorDocumento[String(semestre.documento)] = semestre.estp_semestreactual;
          }
        },
        error: (err) => {
          console.warn(`❌ No se encontró semestre para ${estudiante.documento}`, err);
        }
      });
    });

  }
  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPages) {
      this.currentPage = pagina;
    }
  }
  async generarPDF() {
    let elemento: HTMLElement | null = null;
    let originalStyles: any = {};

    try {
      elemento = document.getElementById('contenido-pdf');
      if (!elemento || !this.grupoSeleccionado) {
        console.error('Elemento no encontrado o no hay grupo seleccionado');
        return;
      }

      this.generandoPDF = true;
      originalStyles = {
        display: elemento.style.display,
        position: elemento.style.position,
        left: elemento.style.left,
        top: elemento.style.top,
        zIndex: elemento.style.zIndex,
        opacity: elemento.style.opacity,
        visibility: elemento.style.visibility
      };

      elemento.style.display = 'block';
      elemento.style.position = 'absolute';
      elemento.style.left = '-9999px';
      elemento.style.top = '0';
      elemento.style.zIndex = '10000';
      elemento.style.opacity = '1';
      elemento.style.visibility = 'visible';

      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(elemento, {
        scale: 2,
        logging: false,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        scrollX: 0,
        scrollY: 0,
        windowWidth: elemento.scrollWidth,
        windowHeight: elemento.scrollHeight
      });

      if (canvas.width === 0 || canvas.height === 0) {
        throw new Error('Canvas vacío - elemento no renderizado correctamente');
      }

      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pageHeight = 277;
      const totalPages = Math.ceil(imgHeight / pageHeight);

      const pdf = new jsPDF('p', 'mm', 'a4');

      let heightLeft = imgHeight;
      let position = 0;
      let pageNumber = 1;

      while (heightLeft > 0) {
        const clone = elemento.cloneNode(true) as HTMLElement;
        clone.style.display = 'block';
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '0';
        document.body.appendChild(clone);

        const paginaCelda = clone.querySelector('#celda-pagina') as HTMLElement;
        if (paginaCelda) {
          paginaCelda.innerHTML = `<strong>PÁGINA:</strong><br>${pageNumber} de ${totalPages}`;
        }

        const pageCanvas = await html2canvas(clone, {
          scale: 2,
          logging: false,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0,
          windowWidth: clone.scrollWidth,
          windowHeight: clone.scrollHeight
        });

        const imgDataPage = pageCanvas.toDataURL('image/png');
        const imgHeightPage = (pageCanvas.height * imgWidth) / pageCanvas.width;

        if (pageNumber > 1) pdf.addPage();
        pdf.addImage(imgDataPage, 'PNG', 10, 10, imgWidth, imgHeightPage, undefined, 'FAST');

        document.body.removeChild(clone);

        heightLeft -= pageHeight;
        position -= pageHeight;
        pageNumber++;
      }

      pdf.save(`Inscripcion_Grupo_${this.grupoSeleccionado.titulo || 'Grupo'}.pdf`);

    } catch (error) {
      console.error('Error al generar PDF:', error);
    } finally {
      if (elemento) {
        elemento.style.display = originalStyles.display;
        elemento.style.position = originalStyles.position;
        elemento.style.left = originalStyles.left;
        elemento.style.top = originalStyles.top;
        elemento.style.zIndex = originalStyles.zIndex;
        elemento.style.opacity = originalStyles.opacity;
        elemento.style.visibility = originalStyles.visibility;
      }

      this.generandoPDF = false;
    }
  }

  abrirModalAsignarLider(grupo: any) {
    this.grupoParaAsignarLider = grupo;

  }
  getFacultadesUnicas(): string[] {
    const dependencias = this.grupoSeleccionado?.internos.map(i => i.dependencia) || [];
    return [...new Set(dependencias)];
  }
  get gruposPaginados() {
    let gruposFiltrados = this.mostrarSoloLider
      ? this.grupos.filter(g => g.esLiderDelGrupo)
      : this.grupos;

    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return gruposFiltrados.slice(start, end);
  }
  get totalPages() {
    return Math.ceil(this.grupos.length / this.itemsPerPage);
  }
  getProgramasUnicos(): string[] {
    const programas = this.grupoSeleccionado?.internos.map(i => i.programa) || [];
    return [...new Set(programas)];
  }
  esLiderDelGrupo(grupo: GrupoInscrito): boolean {
    return grupo.liderDocumento === this.documentoUsuario;
  }
  editarGrupo(grupo: GrupoInscrito) {
    this.grupoService.obtenerObjetivosGrupo(grupo.idGrupo.toString()).subscribe({
      next: (objetivos) => {
        const descripciones = objetivos.map(o => o.descripcion);
        const grupoEditado = {
          ...grupo,
          objetivos: descripciones,
          externos: grupo.externos ?? [],
          internos: grupo.internos.map(i => ({
            ...i,
            tipoVinculacion: i.tipoVinculacion ?? i.estatus
          }))
        };
        this.router.navigate(['/inscripcion-grupo'], { state: { grupoEditado } });
      },
      error: (err) => {
        console.error('Error al obtener objetivos:', err);
      }
    });
  }

  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
  tieneVinculacionDocente(interno: any): boolean {
    const vStr = (interno.vinculacion ?? interno.tipoVinculacion ?? interno.vinculacionLaboral ?? '')
      .toString()
      .toLowerCase();

    return interno.esDocente === true
      || interno.vinculacionDocente === true
      || /docente|profesor|catedr[aá]tico/.test(vStr);
  }
  asignarNuevoLider() {
    if (this.nuevoLiderDocumento === null || this.nuevoLiderDocumento === undefined) {
      this.mostrarAlerta('advertencia', 'Debes seleccionar un nuevo líder');
      return;
    }
    const formData = new FormData();
    formData.append('IdGrupo', this.grupoParaAsignarLider.idGrupo.toString());
    formData.append('SolicitanteId', this.grupoParaAsignarLider.liderDocumento);
    formData.append('NuevoLiderId', this.nuevoLiderDocumento);
    formData.append('Observacion', this.observacionCambioLider ?? '');
    this.solicitudCambioLiderService.crearSolicitud(formData).subscribe({
      next: (idSolicitud) => {
        this.mostrarAlerta('exito', 'Solicitud enviada correctamente');
        this.grupoParaAsignarLider = null;
        this.nuevoLiderDocumento = '';
        this.observacionCambioLider = '';
      },
      error: () =>
        this.mostrarAlerta('advertencia', 'Debes seleccionar un nuevo líder')
    });
  }
  abrirModalConfirmacion() {
    if (!this.nuevoLiderDocumento) {
      this.mostrarAlerta('advertencia', 'Debes seleccionar un nuevo líder');
      return;
    }

    const opciones = this.obtenerOpcionesSinLiderActual();
    if (!opciones || opciones.length === 0) {
      this.mostrarAlerta('advertencia', 'No hay otro docente elegible en el grupo.');
      return;
    }

    const el = document.getElementById('confirmCambioLider');
    if (el) {
      this.modalConfirmacion = new bootstrap.Modal(el, { backdrop: 'static', keyboard: false });
      this.modalConfirmacion.show();
    }
  }
  cerrarModalConfirmacion() {
    if (this.modalConfirmacion) {
      this.modalConfirmacion.hide();
      this.modalConfirmacion = null;
    }
  }

  confirmarCambio() {
    this.asignarNuevoLider();
    this.cerrarModalConfirmacion();
  }
  getNombreNuevoLider(): string {
    if (!this.grupoParaAsignarLider || !this.nuevoLiderDocumento) return '—';
    const docSel = String(this.nuevoLiderDocumento);
    const persona = (this.grupoParaAsignarLider.internos || [])
      .find((i: any) => String(i.documento) === docSel);
    return persona ? `${persona.nombres} ${persona.apellidos}` : '—';
  }

  obtenerOpcionesSinLiderActual(): UsuarioInterno[] {
    const liderDoc = this.grupoParaAsignarLider?.liderDocumento;
    const internos = (this.grupoParaAsignarLider?.internos ?? []) as UsuarioInterno[];

    return internos
      .filter((i: UsuarioInterno) => i.documento !== liderDoc)
      .filter((i: UsuarioInterno) => this.tieneVinculacionDocente(i));
  }
  mostrarAlerta(tipo: 'exito' | 'error' | 'advertencia', mensaje: string) {
    this.alertaTipo = tipo;
    this.alertaMensaje = mensaje;
    this.alertaVisible = true;

    setTimeout(() => this.alertaVisible = false, 4000);
  }

  cerrarAlerta() {
    this.alertaVisible = false;
  }
  tieneSolicitudPendiente(grupo: any): boolean {
    const tiene = this.solicitudesCambioLider.some(s =>
      s.nombreGrupo?.trim().toLowerCase() === grupo.titulo?.trim().toLowerCase()
      && s.estadoSolicitud === 'Pendiente'
    );

    return tiene;
  }

}
