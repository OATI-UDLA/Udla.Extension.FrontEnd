import { Component } from '@angular/core';

@Component({
  selector: 'app-fomulario-usuario-externo',
  templateUrl: './fomulario-usuario-externo.component.html',
  styleUrls: ['./fomulario-usuario-externo.component.css']
})
export class FomularioUsuarioExternoComponent {
  mostrarFormularioRegistro = false;

  nuevoIntegrante = {
    cedula: '',
    nombres: '',
    apellidos: '',
    expedicion: '',
    eps: '',
  };
  listaUsuarios = [
    { cedula: '1006507972', nombres: 'Edinson Esteban', apellidos: 'Ramos Trujillo', expedicion: 'Bogotá', eps: 'Sanitas' },
    // puedes agregar más registros si deseas simular usuarios
  ];
  integrantesExternos: any[] = [];

  esExistente = false;

  buscarIntegrante() {
    const encontrado = this.listaUsuarios.find(u => u.cedula === this.nuevoIntegrante.cedula);

    if (encontrado) {
      this.nuevoIntegrante = { ...encontrado };
      this.esExistente = true;
    } else {
      this.esExistente = false;
      this.nuevoIntegrante.nombres = '';
      this.nuevoIntegrante.apellidos = '';
      this.nuevoIntegrante.expedicion = '';
      this.nuevoIntegrante.eps = '';
    }
  }

  agregarIntegrante() {
    const integrante = { ...this.nuevoIntegrante, vinculacion: 'Usuario Externo' };
    this.integrantesExternos.push(integrante);
    this.nuevoIntegrante = {
      cedula: '',
      nombres: '',
      apellidos: '',
      expedicion: '',
      eps: '',
    };
    this.esExistente = false;
  }
cancelarRegistro() {
  this.mostrarFormularioRegistro = false;
  this.nuevoIntegrante = {
    cedula: '',
    nombres: '',
    apellidos: '',
    expedicion: '',
    eps: ''
  };
  this.esExistente = false;
}

}
