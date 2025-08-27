import { Component, Input } from '@angular/core';
import { CrearResultadoProyecto } from 'src/app/model/ResultadoProyecto.model';
import { ResultadoProyectoService } from 'src/app/service/resultado-proyecto.service';

@Component({
  selector: 'app-resultado-proyecto',
  templateUrl: './resultado-proyecto.component.html',
  styleUrls: ['./resultado-proyecto.component.css']
})
export class ResultadoProyectoComponent {
  @Input() idProyecto!: number;
  cargando = false;
  error = '';
  resultado: CrearResultadoProyecto = {
    fk_IdProyecto: 0,
    descripcionAcciones: '',
    enumeracionResultados: '',
    gradoImpacto: '',
    aportePerspectiva: '',
    actoresRelevantes: '',
    conclusiones: ''
  };
  mostrarModal: boolean = false;
  mensajeModal: string = 'Enviando resultados...';
  estadoEnvio: 'cargando' | 'exito' | 'error' | null = null;
  bloquearCampos: boolean = false;
  rutasArchivos: string[] = [];
  archivosSeleccionados: File[] = [];

  constructor(private resultadoService: ResultadoProyectoService) {
  }

  ngOnInit(): void {
    this.resultado.fk_IdProyecto = this.idProyecto;
    this.cargarRutasArchivos();

    this.resultadoService.obtenerResultado(this.idProyecto).subscribe({
      next: (res) => {
        if (res) {
          this.resultado = res;
          this.bloquearCampos = true;
        }
      },
      error: (err) => {
        console.log('ℹ️ Proyecto sin resultado registrado aún.');
      }
    });
  }
  onArchivosSeleccionados(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.archivosSeleccionados = Array.from(input.files);
    }
  }

  cargarRutasArchivos(): void {
    const idProyecto = this.idProyecto
    this.resultadoService.obtenerRutasArchivos(idProyecto).subscribe({
      next: (rutas) => {
        this.rutasArchivos = rutas;
      },
      error: (err) => {
        console.error('Error obteniendo rutas de archivos:', err);
      }
    });
  }
  getUrlDescarga(nombreArchivo: string): string {
    return this.resultadoService.obtenerUrlDescarga(nombreArchivo);
  }
  obtenerIconoPorExtension(ruta: string): string {
    const extension = ruta.split('.').pop()?.toLowerCase();

    switch (extension) {
      case 'pdf':
        return 'fas fa-file-pdf text-danger';
      case 'doc':
      case 'docx':
        return 'fas fa-file-word text-primary';
      case 'xls':
      case 'xlsx':
        return 'fas fa-file-excel text-success';
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
        return 'fas fa-file-image text-info';
      case 'zip':
      case 'rar':
        return 'fas fa-file-archive text-warning';
      case 'txt':
        return 'fas fa-file-lines text-secondary';
      default:
        return 'fas fa-paperclip';
    }
  }
  getClasePorExtension(ruta: string): string {
    const extension = ruta.split('.').pop()?.toLowerCase();
    return `archivo-${extension}`;
  }

  guardarResultado(): void {
    this.estadoEnvio = 'cargando';
    this.mensajeModal = 'Enviando resultados...';
    this.mostrarModal = true;

    this.resultadoService.insertarResultado(this.resultado).subscribe({
      next: (res) => {
        if (this.archivosSeleccionados.length > 0) {
          this.resultadoService.subirArchivosResultado(this.idProyecto, this.archivosSeleccionados).subscribe({
            next: (resArchivos) => {
              this.estadoEnvio = 'exito';
              this.mensajeModal = '✅ Resultado y archivos guardados correctamente.';
              setTimeout(() => this.mostrarModal = false, 2000);
              this.bloquearCampos = true;
            },
            error: (errArchivos) => {
              this.estadoEnvio = 'error';
              this.mensajeModal = '❌ Resultado guardado, pero falló la carga de archivos.';
              setTimeout(() => this.mostrarModal = false, 2500);
              console.error(errArchivos);
            }
          });
        } else {
          this.estadoEnvio = 'exito';
          this.mensajeModal = '✅ Resultado guardado correctamente.';
          setTimeout(() => this.mostrarModal = false, 2000);
          this.bloquearCampos = true;
        }
      },
      error: (err) => {
        this.estadoEnvio = 'error';
        this.mensajeModal = '❌ Error al guardar el resultado.';
        setTimeout(() => this.mostrarModal = false, 2500);
        console.error(err);
      }
    });
  }
}
