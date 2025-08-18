import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AsignarEvaluador } from 'src/app/model/AsignarEvaluador.model';
import { ConsultarDocente } from 'src/app/model/ConsultarDocente.model';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';
import { UsuarioService } from 'src/app/service/Usuario.service';

@Component({
  selector: 'app-asignar-evaluadores',
  templateUrl: './asignar-evaluadores.component.html',
  styleUrls: ['./asignar-evaluadores.component.css']
})
export class AsignarEvaluadoresComponent implements OnInit {
  @Input() proyecto: any;
  termino: string = '';
  docentes: ConsultarDocente[] = [];
  evaluadoresAsignados: ConsultarDocente[] = [];
  toast = {
    mensaje: '',
    tipo: '',
    mostrar: false
  };
  evaluacionExitosa = false;
  @Output() evaluadoresAsignadosConExito = new EventEmitter<void>();

  constructor(private usuarioService: UsuarioService,
    private evaluadoresService: EvaluadoresService

  ) { }
  ngOnInit(): void {
    if (this.proyecto?.idProyecto) {
      this.cargarEvaluadoresAsignados(this.proyecto.idProyecto);
    }
  }
  buscar() {
    if (!this.termino || this.termino.trim() === '') {
      this.docentes = [];
      return;
    }

    this.usuarioService.buscarDocentes(this.termino).subscribe({
      next: (data) => {
        this.docentes = Array.isArray(data) ? data : [];
      },
      error: (err) => {
        console.error('Error al buscar docentes:', err);
        this.docentes = [];
      }
    });
  }

  asignar(docente: any) {
    const yaAsignado = this.evaluadoresAsignados.some(e => e.pege_id === docente.pege_id);
    if (!yaAsignado) {
      this.evaluadoresAsignados.push({ ...docente });
    } else {
      this.mostrarToast(`El evaluador ${docente.nombreCompleto} ya fue asignado.`, 'error');
    }
  }

  yaEstaAsignado(pege_id: number): boolean {
    return this.evaluadoresAsignados.some(e => e.pege_id === pege_id);
  }

  guardar() {
    if (!this.proyecto || this.evaluadoresAsignados.length === 0) {
      this.mostrarToast('Debe seleccionar al menos un evaluador', 'error');
      return;
    }

    console.log('Evaluadores a asignar:', this.evaluadoresAsignados);

    const payload: AsignarEvaluador[] = this.evaluadoresAsignados.map(docente => ({
      IdProyecto: this.proyecto.idProyecto,
      pege_id: docente.pege_id,
      Documento: docente.documento,
      NombreCompleto: docente.nombreCompleto,
      IdTipoJurado: 1
    }));

    console.log('Payload enviado:', payload); 

    this.evaluadoresService.asignarEvaluadores(payload).subscribe({
      next: () => {
        this.evaluacionExitosa = true;
        this.mostrarToast('Evaluadores asignados correctamente ✅', 'exito');
        this.evaluadoresAsignados = [];
        this.docentes = [];
        this.termino = '';
        this.evaluadoresAsignadosConExito.emit();
      },
      error: (err) => {
        console.error('Error al asignar evaluadores:', err);
        this.mostrarToast('Error al asignar evaluadores ❌', 'error');
      }
    });
  }


  eliminarEvaluador(pege_id: number): void {
    if (this.proyecto?.tieneLideres) {
      this.mostrarToast('No se pueden eliminar evaluadores cuando hay líderes asignados.', 'error');
      return;
    }
    this.evaluadoresAsignados = this.evaluadoresAsignados.filter(e => e.pege_id !== pege_id);
  }

  cancelar() {
    this.evaluadoresAsignados = [];
  }

  getExpClass(anios: number) {
    return anios >= 10 ? 'verde' : 'naranja';
  }
  mostrarToast(mensaje: string, tipo: 'exito' | 'error') {
    this.toast.mensaje = mensaje;
    this.toast.tipo = tipo;
    this.toast.mostrar = true;

    setTimeout(() => {
      this.toast.mostrar = false;
    }, 3000);
  }
  cargarEvaluadoresAsignados(idProyecto: number): void {
    this.evaluadoresService.obtenerEvaluadoresPorProyecto(idProyecto).subscribe({
      next: (evaluadores) => {
        console.log('Evaluadores ya asignados desde BD:', evaluadores); 
        this.evaluadoresAsignados = Array.isArray(evaluadores) ? evaluadores : [];
      },
      error: (err) => {
        console.error('Error al cargar evaluadores asignados:', err);
        this.evaluadoresAsignados = [];
      }
    });
  }

}
