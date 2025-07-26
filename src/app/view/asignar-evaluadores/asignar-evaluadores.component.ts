import { Component, Input } from '@angular/core';
import { ConsultarDocente } from 'src/app/model/ConsultarDocente.model';
import { UsuarioService } from 'src/app/service/Usuario.service';

@Component({
  selector: 'app-asignar-evaluadores',
  templateUrl: './asignar-evaluadores.component.html',
  styleUrls: ['./asignar-evaluadores.component.css']
})
export class AsignarEvaluadoresComponent {
  @Input() proyecto: any;


  termino: string = '';
  docentes: ConsultarDocente[] = [];
  evaluadoresAsignados: ConsultarDocente[] = [];

  constructor(private usuarioService: UsuarioService) { }

  buscar() {
    if (!this.termino || this.termino.trim() === '') {
      this.docentes = [];
      return;
    }

    this.usuarioService.buscarDocentes(this.termino).subscribe({
      next: (data) => {
        this.docentes = data;
      },
      error: (err) => {
        console.error('Error al buscar docentes:', err);
        this.docentes = [];
      }
    });
  }

  asignar(docente: any) {
    if (!this.evaluadoresAsignados.includes(docente)) {
      this.evaluadoresAsignados.push(docente);
    }
  }

  guardar() {
    alert('Evaluadores guardados con éxito');
  }

  cancelar() {
    this.evaluadoresAsignados = [];
  }

  getExpClass(anios: number) {
    return anios >= 10 ? 'verde' : 'naranja';
  }

}
