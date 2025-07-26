import { Component, Input } from '@angular/core';
import { Usuario } from 'src/app/model/Usuario.model';
import { UsuarioExterno } from 'src/app/model/UsuarioExterno.model';
import { Output, EventEmitter } from '@angular/core';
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
    eps: '',
    correo: '',
  };
  integrantesExternos: any[] = [];

  esExistente = false;
  router: any;

  usuariosEncontrados: UsuarioExterno[] = [];
  @Output() enviarIntegrante = new EventEmitter<any>();
  @Input() integrantesActuales: any[] = [];

  constructor(private usuarioExternoService: UsuarioExternoService) {

  }
  buscarIntegrante() {

    if (!this.nuevoIntegrante.cedula) return;

    this.usuarioExternoService.obtenerUsuariosExternos(this.nuevoIntegrante.cedula).subscribe({
      next: (usuarios) => {
        this.usuariosEncontrados = usuarios;
        if (usuarios.length === 0) {
          this.mostrarAlertaSimple('⚠️ No se encontró ningún usuario con ese número de documento', 'warning');
        }
      },
      error: () => {
        this.mostrarAlertaSimple('❌ Error al consultar usuario externo', 'danger');
      }
    });
  }
  agregarAIntegrantes(usuario: UsuarioExterno) {
    const documento = usuario.documentoIdentidad;
    const yaAgregado = this.integrantesActuales.some(i => String(i.documento) === String(documento));
    if (yaAgregado) {
      this.mostrarAlertaSimple('⚠️ Este usuario ya fue agregado anteriormente.', 'warning');
      return;
    }
    this.integrantesExternos.push({ documento });

    const integrante = {
      documento: documento,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      eps: usuario.eps,
      estatus: 'EXTERNO',
      programa: 'N/A',
      dependencia: 'N/A'
    };

    this.enviarIntegrante.emit(integrante);
    this.mostrarAlertaSimple('✅ Usuario enviado al grupo de integrantes', 'success');
  }

  cancelarRegistro() {
    this.mostrarFormularioRegistro = false;
    this.nuevoIntegrante = {
      identificacion: '',
      cedula: '',
      nombres: '',
      apellidos: '',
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
  registrarUsuarioExterno() {
    const usuario: UsuarioExterno = {
      documentoIdentidad: Number(this.nuevoIntegrante.identificacion),
      nombres: this.nuevoIntegrante.nombres,
      apellidos: this.nuevoIntegrante.apellidos,
      correo: this.nuevoIntegrante.correo,
      eps: this.nuevoIntegrante.eps
    };

    this.usuarioExternoService.crearUsuarioExterno(usuario).subscribe({
      next: () => {
        this.mostrarAlertaSimple('✅ Usuario externo registrado correctamente', 'success');
        this.mostrarFormularioRegistro = false;
        this.buscarIntegrante();
      },
      error: () => {
        this.mostrarAlertaSimple('❌ Error al registrar usuario externo', 'danger');
      }
    });
  }

  Salir() {
    this.router.navigate(['/principal']);
  }
}
