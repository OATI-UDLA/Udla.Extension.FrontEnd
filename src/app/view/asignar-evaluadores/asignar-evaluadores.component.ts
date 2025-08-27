import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AsignarEvaluador, EditarJuradosPayload } from 'src/app/model/AsignarEvaluador.model';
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
  @Input() modoExtra = false;
  @Input() modoEdicion = false;
  @Output() juradoExtraAsignado = new EventEmitter<void>();
  termino: string = '';
  docentes: ConsultarDocente[] = [];
  evaluadoresAsignados: ConsultarDocente[] = [];
  evaluadoresAsignadosOriginal: ConsultarDocente[] = [];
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

  asignar(docente: ConsultarDocente) {
    if (this.yaEstaAsignado(docente.pege_id)) {
      this.mostrarToast(`El evaluador ${docente.nombreCompleto} ya fue asignado.`, 'error');
      return;
    }
    if (this.modoExtra) {
      this.evaluadoresAsignados = [{ ...docente }];
      return;
    }
    this.evaluadoresAsignados = [...this.evaluadoresAsignados, { ...docente }];
  }

  yaEstaAsignado(pege_id: number): boolean {
    return this.evaluadoresAsignados.some(e => e.pege_id === pege_id);
  }

  guardar() {
    if (!this.proyecto || this.evaluadoresAsignados.length === 0) {
      this.mostrarToast('Debe seleccionar al menos un evaluador', 'error');
      return;
    }

    // 1) Jurado extra
    if (this.modoExtra) {
      const d = this.evaluadoresAsignados[0];
      const dto = {
        idProyecto: this.proyecto.idProyecto,
        pegeId: d.pege_id,
        documento: d.documento,
        nombreCompleto: d.nombreCompleto,
        idTipoJurado: 1,
        motivo: 'Discrepancia'
      };

      this.evaluadoresService.asignarJuradoExtraManual(dto).subscribe({
        next: () => {
          this.mostrarToast('Jurado extra asignado correctamente ✅', 'exito');
          this.juradoExtraAsignado.emit();
          this.resetSeleccion();
        },
        error: (err) => {
          console.error('Error al asignar jurado extra:', err);
          this.mostrarToast('Error al asignar jurado extra ❌', 'error');
        }
      });
      return;
    }
    if (this.modoEdicion) {
      const juradosConId = this.evaluadoresAsignados.map(d => {
        const pegeId =
          d.pege_id
          ?? this.evaluadoresAsignadosOriginal.find(o => o.documento === d.documento)?.pege_id
          ?? 0; // último recurso, cero

        return {
          pegeId,                                // ← ya nunca es undefined
          documento: d.documento,
          nombreCompleto: d.nombreCompleto,
          idTipoJurado: 1
        };
      });

      const sinId = juradosConId.filter(j => !j.pegeId);
      if (sinId.length) {
        console.warn('Jurados sin pegeId:', sinId);
        this.mostrarToast('Hay jurados sin PEGE_ID (no fueron cargados correctamente).', 'error');
        return;
      }

      const payload: EditarJuradosPayload = {
        idProyecto: this.proyecto.idProyecto,
        jurados: juradosConId
      };

      this.evaluadoresService.editarJurados(payload).subscribe({
        next: (res) => {
          this.mostrarToast(res?.message || 'Jurados actualizados ✅', 'exito');
          setTimeout(() => {
            this.evaluadoresAsignadosConExito.emit();
            this.resetSeleccion();
          }, 1200);
        },
        error: (err) => {
          console.error('Error al editar jurados:', err);
          const msg = err?.status === 409
            ? (err?.error?.message || 'Alguno de los jurados ya tiene calificación y no puede ser modificado.')
            : (err?.error?.message || 'No fue posible actualizar los jurados ❌');
          this.mostrarToast(msg, 'error');
        }
      });

      return;
    }
    const payload: AsignarEvaluador[] = this.evaluadoresAsignados.map(d => ({
      IdProyecto: this.proyecto.idProyecto,
      pege_id: d.pege_id,
      Documento: d.documento,
      NombreCompleto: d.nombreCompleto,
      IdTipoJurado: 1
    }));

    this.evaluadoresService.asignarEvaluadores(payload).subscribe({
      next: () => {
        this.evaluacionExitosa = true;
        this.mostrarToast('Evaluadores asignados correctamente ✅', 'exito');
        this.evaluadoresAsignadosConExito.emit();
        this.resetSeleccion();
      },
      error: (err) => {
        console.error('Error al asignar evaluadores:', err);
        this.mostrarToast('Error al asignar evaluadores ❌', 'error');
      }
    });
  }

  private resetSeleccion() {
    this.evaluadoresAsignados = [];
    this.docentes = [];
    this.termino = '';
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
        const norm: ConsultarDocente[] = (evaluadores ?? []).map((e: any) => ({
          idJurado: Number(e.idJurado ?? e.IdJurado ?? 0),
          pege_id: Number(e.pege_id ?? e.pegeId ?? e.PEGE_ID ?? 0),
          documento: String(e.documento ?? e.Documento ?? e.documentoIdentidad ?? ''),
          nombreCompleto: String(e.nombreCompleto ?? e.NombreCompleto ?? ''),
          programa: String(e.programa ?? e.Programa ?? ''),
          dependencia: String(e.dependencia ?? e.Dependencia ?? '')
        }));

        this.evaluadoresAsignados = [...norm];
        this.evaluadoresAsignadosOriginal = [...norm];
      },
      error: () => {
        this.evaluadoresAsignados = [];
        this.evaluadoresAsignadosOriginal = [];
      }
    });
  }


}
