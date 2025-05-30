import { Component } from '@angular/core';
import { Usuario } from 'src/app/model/Usuario.model';
import { UsuarioExterno } from 'src/app/model/UsuarioExterno.model';
import { UsuarioExternoService } from 'src/app/service/UsuarioExterno.service';

@Component({
  selector: 'app-fomulario-usuario-externo',
  templateUrl: './fomulario-usuario-externo.component.html',
  styleUrls: ['./fomulario-usuario-externo.component.css']
})
export class FomularioUsuarioExternoComponent {
  mostrarFormularioRegistro = false;
  alertaVisible = false;
  alertaMensaje = '';
  alertaColor = 'success';
  nuevoIntegrante = {
    identificacion: '',
    cedula: '',
    nombres: '',
    apellidos: '',
    expedicion: '',
    eps: '',
    correo: '',
  };
  listaUsuarios = [
    { cedula: '1006507972', nombres: 'Edinson Esteban', apellidos: 'Ramos Trujillo', expedicion: 'Bogotá', eps: 'Sanitas' },
  ];
  integrantesExternos: any[] = [];

  esExistente = false;
  router: any;

  constructor(private usuarioExternoService: UsuarioExternoService) {

  }
  buscarIntegrante() {
    const encontrado = this.listaUsuarios.find(u => u.cedula === this.nuevoIntegrante.cedula);
    if (encontrado) {
      this.nuevoIntegrante = {
        identificacion: '',
        correo: '',
        ...encontrado
      };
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
    const usuario: UsuarioExterno = {
      documentoIdentidad: parseInt(this.nuevoIntegrante.identificacion),
      nombres: this.nuevoIntegrante.nombres,
      apellidos: this.nuevoIntegrante.apellidos,
      correo: this.nuevoIntegrante.correo,
      fechaExpedicion: new Date(this.nuevoIntegrante.expedicion),
      eps: this.nuevoIntegrante.eps
    };

    this.usuarioExternoService.crearUsuarioExterno(usuario).subscribe({
      next: () => {
        const integrante = { ...this.nuevoIntegrante, vinculacion: 'Usuario Externo' };
        this.integrantesExternos.push(integrante);
        this.cancelarRegistro();
        this.mostrarAlertaSimple('✅ Usuario creado con éxito', 'success');
      },
      error: (err) => {
        console.error('Error al registrar usuario externo:', err);
        this.mostrarAlertaSimple('✅ ❌ Ocurrió un error al guardar el usuario externo.', 'danger');

      }
    });
  }
  cancelarRegistro() {
    this.mostrarFormularioRegistro = false;
    this.nuevoIntegrante = {
      identificacion: '',
      cedula: '',
      nombres: '',
      apellidos: '',
      expedicion: '',
      eps: '',
      correo: ''
    };
    this.esExistente = false;
  }
  mostrarAlertaSimple(mensaje: string, tipo: 'success' | 'danger' | 'warning' | 'info' = 'success') {
    this.alertaMensaje = mensaje;
    this.alertaColor = tipo;
    this.alertaVisible = true;

    setTimeout(() => {
      this.alertaVisible = false;
    }, 3000);
  }
  Salir() {
    this.router.navigate(['/principal']);
  }
}
