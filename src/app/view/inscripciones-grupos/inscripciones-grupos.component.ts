import { Component, OnInit } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { InscripcionGrupoService } from 'src/app/service/InscripcionGrupo.service';
import { GrupoInscrito, UsuarioInterno } from 'src/app/model/InscripcionGrupo.model';
import { InfoCoordinadorService } from 'src/app/service/InfoCoordinador.service';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { ObjetivoGrupo } from 'src/app/model/ObjetivoGrupo.model';
import { EstadoGrupo } from 'src/app/model/EstadoGrupo.model';

@Component({
  selector: 'app-inscripciones-grupos',
  templateUrl: './inscripciones-grupos.component.html',
  styleUrls: ['./inscripciones-grupos.component.css']
})
export class InscripcionesGruposComponent implements OnInit {
  isSidebarReduced: boolean = false;
  grupos: GrupoInscrito[] = [];
  grupoSeleccionado: GrupoInscrito | null = null;
  mostrartexto: string = "";
  cargando = true;
  isOpen = false;
  currentPage = 1;
  grupoSeleccionadoId: number | null = null;

  itemsPerPage = 5;
  liderSeleccionado: UsuarioInterno | null = null;
  router: any;
  correoCoordinador: string = '';
  telefonoCoordinador: string = '';
  ordenColumna: string = '';
  ordenAscendente: boolean = true;
  semestresPorDocumento: { [documento: string]: number } = {};
  objetivosGrupoSeleccionado: ObjetivoGrupo[] = [];
  estadoSeleccionado: string = '';
  asuntoCorreo: string = '';
  mensajePredeterminado: string = '';
  mostrarAnimacionCorreo = false;
  textoAnimacionCorreo = 'Enviando correo a los integrantes...';
  mostrar = false;
  tipo: 'success' | 'error' | 'warning' = 'success';
  mensaje = '';

  constructor(
    private menuService: MenuService,
    private grupoService: InscripcionGrupoService,
    private infoCoordinadorService: InfoCoordinadorService,
  ) { }

  ngOnInit() {
    this.cargando = true;
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });

    this.grupoService.obtenerGruposInscritos().subscribe({
      next: (data) => {
        this.grupos = data.map(grupo => {
          const lider = grupo.internos.find(i => i.esLider === true);
          return {
            ...grupo,
            liderNombreCompleto: lider ? `${lider.nombres} ${lider.apellidos}` : 'Sin líder',
            liderDocumento: lider?.documento || ''
          };
        });
        this.cargando = false;
      },
      error: (err) => {
        console.error('❌ Error cargando grupos', err);
        this.cargando = false;
      }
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
  filtroActivo(columna: string): boolean {
    return this.ordenColumna === columna;
  }
  iconoOrden(columna: string): string {
    if (this.ordenColumna !== columna) return 'fas fa-sort';
    return this.ordenAscendente ? 'fas fa-sort-up' : 'fas fa-sort-down';
  }
  seleccionarEstado(estado: string) {
    this.estadoSeleccionado = estado;

    const nombreGrupo = this.grupoSeleccionado?.titulo || 'Grupo';

    switch (estado) {
      case 'Aceptado':
        this.asuntoCorreo = `📌 Grupo aceptado: ${nombreGrupo}`;
        this.mensajePredeterminado = `El grupo ha sido aceptado y puede continuar con la inscripción del proyecto.`;
        break;
      case 'Aplazado':
        this.asuntoCorreo = `📌 Grupo aplazado: ${nombreGrupo}`;
        this.mensajePredeterminado = '';
        break;
      case 'Rechazado':
        this.asuntoCorreo = `📌 Grupo rechazado: ${nombreGrupo}`;
        this.mensajePredeterminado = '';
        break;
    }
  }

  seleccionarProyecto(grupo: GrupoInscrito) {
    this.grupoSeleccionado = grupo;
    this.grupoSeleccionadoId = grupo.idGrupo;
    console.log(grupo)
    this.liderSeleccionado = grupo.internos.find(i => i.esLider === true) || null;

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
    console.log("casi llego a documetos unicos")
    const documentosUnicos = new Set<string>();

    this.grupos.forEach(grupo => {
      grupo.internos.forEach(interno => {
        documentosUnicos.add(interno.documento.toString());
        console.log(interno.documento)
      });
    });

    documentosUnicos.forEach(doc => {
      console.log(documentosUnicos)

      this.infoCoordinadorService.obtenerSemestre(doc).subscribe({
        next: (semestres) => {
          console.log(semestres)
          const semestre = semestres[0];
          if (semestre?.documento) {
            this.semestresPorDocumento[String(semestre.documento)] = semestre.estp_semestreactual;
          }
        },
        error: (err) => {
          console.warn(`❌ No se encontró semestre para ${doc}`, err);
        }
      });
    });
  }
  obtenerSemestre(documento: any): number | string {
    return this.semestresPorDocumento[documento?.toString()] ?? 'N/A';
  }

  aceptarProyecto(grupo: GrupoInscrito) {
    this.mostrarAlerta('success', `Grupo "${grupo.titulo}" aceptado.`);
    this.grupoSeleccionado = null;
  }

  rechazarProyecto(grupo: GrupoInscrito) {
    this.mostrarAlerta('warning', `Grupo "${grupo.titulo}" rechazado.`);
    this.grupoSeleccionado = null;
  }

  Estado(id: string) {
    this.mostrartexto = id === 'aceptado' ? "Grupo aceptado" : "Grupo rechazado";
  }

  toggleAcordeon() {
    this.isOpen = !this.isOpen;
  }

  getFacultadesUnicas(): string[] {
    const dependencias = this.grupoSeleccionado?.internos.map(i => i.dependencia) || [];
    return [...new Set(dependencias)];
  }

  getProgramasUnicos(): string[] {
    const programas = this.grupoSeleccionado?.internos.map(i => i.programa) || [];
    return [...new Set(programas)];
  }
  Salir(): void {
    this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      this.router.navigate(['/principal']);
    });
  }
  cerrarproyecto() {
    this.grupoSeleccionado = null;
  }
  get gruposPaginados() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.grupos.slice(start, end);
  }

  get totalPages() {
    return Math.ceil(this.grupos.length / this.itemsPerPage);
  }
  enviarCorreoYActualizarEstado() {
    if (!this.grupoSeleccionado || !this.estadoSeleccionado.trim()) {
      this.mostrarAlerta('warning', '❌ Debe seleccionar un estado antes de enviar.');
      return;
    }
    const mensajeTextarea = (document.querySelector('.area') as HTMLTextAreaElement).value;

    if (!mensajeTextarea.trim()) {
      this.mostrarAlerta('warning', '❌ Debe escribir una observación en el mensaje.');
      return;
    }
    const estadoGrupo: EstadoGrupo = {
      idGrupo: this.grupoSeleccionado.idGrupo,
      estado: this.estadoSeleccionado,
      observacion: mensajeTextarea
    };
    this.mostrarAnimacionCorreo = true;
    this.textoAnimacionCorreo = 'Enviando correo a los integrantes...';

    this.grupoService.ActualizarEstadoGrupo(estadoGrupo).subscribe({
      next: () => {
        this.textoAnimacionCorreo = '✅ ¡Correo enviado con éxito!';
        setTimeout(() => {
          this.mostrarAnimacionCorreo = false;
          this.grupoSeleccionado = null;
          this.estadoSeleccionado = '';
          this.ngOnInit();
        }, 2500);
      },
      error: () => {
        this.textoAnimacionCorreo = '❌ Error al enviar el correo.';
        setTimeout(() => {
          this.mostrarAnimacionCorreo = false;
        }, 2500);
      }
    });
  }

  generarPDF() {
    const elemento = document.getElementById('contenido-pdf');
    if (!elemento) return;

    elemento.style.display = 'block';
    window.scrollTo(0, 0);

    setTimeout(() => {
      html2canvas(elemento, {
        useCORS: true,
        scale: 3,
        scrollY: 0
      }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'A4');
        const imgWidth = 180;
        const pageHeight = 290;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 15, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;

        while (heightLeft > 0) {
          position -= pageHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 15, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        pdf.save(`Inscripcion_Grupo_${this.grupoSeleccionado?.titulo || 'Grupo'}.pdf`);
        elemento.style.display = 'none';

        setTimeout(() => {
          const clone = elemento.cloneNode(true) as HTMLElement;
          elemento.replaceWith(clone);
        }, 100);
      }).catch(err => {
        console.error("❌ Error al generar PDF:", err);
        elemento.style.display = 'none';
      });
    }, 200);
  }

  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPages) {
      this.currentPage = pagina;
    }
  }
  mostrarAlerta(tipo: 'success' | 'error' | 'warning', mensaje: string) {
    this.tipo = tipo;
    this.mensaje = mensaje;
    this.mostrar = true;

    setTimeout(() => {
      this.mostrar = false;
    }, 3000);
  }

  ocultar() {
    this.mostrar = false;
  }

}
