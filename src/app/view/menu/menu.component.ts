import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { MenuService } from 'src/app/service/menu.service';
import { LoginRequest } from 'src/app/model/LoginRequest.model';
import { UsuarioService } from 'src/app/service/Usuario.service';
import { Usuario } from 'src/app/model/Usuario.model';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent implements OnInit {
  @ViewChild('dropdownButton') dropdownButton!: ElementRef;
  isSidebarVisible: boolean = true;
  isMobile: boolean = false;
  isSidebarReduced: boolean = false; 
  currentYear: number = new Date().getFullYear();

  private readonly MOBILE_BREAKPOINT = 768; 
  router: any;
  nombreUsuario: string = '';
  usuarioCorreo: string = '';
  usuarioTelefono: string = '';
  usuarioDocumento: string = '';
  
  constructor(private menuService: MenuService, private usuarioService: UsuarioService) {} 
  login(){
    const credentials: LoginRequest = { 
      correo: 'edi.ramos@udla.edu.co',
      contraseña: '12334554'
    };
    this.usuarioService.loginUsuario(credentials).subscribe({
      next: (response) => {
        console.log('Usuario logueado:', response);

        this.nombreUsuario = response.usuario.nombre;
        this.usuarioTelefono = response.usuario.telefono;
        this.usuarioDocumento = response.usuario.documento;
        
      },
      error: (error) => {
        console.error('Error al iniciar sesión:', error);
      }
    })
  }
  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.dropdownButton) {
        console.log(this.dropdownButton.nativeElement);
      }
    });
  }

  ngOnInit() {
    this.updateSidebarVisibility();
    this.menuService.isSidebarReduced$.subscribe((isReduced) => {
      this.isSidebarReduced = isReduced;
    });
    if (window.innerWidth < 768) {
      this.isSidebarVisible = true;
      this.isMobile = true;
    }
      this.login(); 
      this.actualizarClasesBody();

  }
  @HostListener('window:resize')
  onResize() {
    this.updateSidebarVisibility();
  }


  private updateSidebarVisibility() {
    this.isMobile = window.innerWidth <= this.MOBILE_BREAKPOINT;
    this.isSidebarVisible = !this.isMobile || this.isSidebarVisible;
    this.actualizarClasesBody();

  }
  /**
   * Alterna la visibilidad del menú lateral.
   * @param event (opcional) Evento del clic para detener propagación si es necesario.
   */
  toggleSidebar(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
  
    this.isSidebarVisible = !this.isSidebarVisible;
    this.menuService.toggleSidebar(); 
    this.actualizarClasesBody();

  }
  
  isConvocatoriasOpen = false;
  isProyectosOpen = false; 
  isGrupoOpen = false;

  toggleAccordion(accordion: string) {
    if (accordion === 'convocatorias') {
      this.isConvocatoriasOpen = !this.isConvocatoriasOpen;
      if (this.isConvocatoriasOpen) {
        this.isProyectosOpen = false;
        this.isGrupoOpen = false;
      }
    } else if (accordion === 'proyectos') {
      this.isProyectosOpen = !this.isProyectosOpen;
      if (this.isProyectosOpen) {
        this.isConvocatoriasOpen = false;
        this.isGrupoOpen = false;
      }
      }else if (accordion === 'grupos') {
        this.isGrupoOpen = !this.isGrupoOpen;
        if (this.isGrupoOpen) {
          this.isProyectosOpen = false;
          this.isConvocatoriasOpen = false;
        }
    }
  }

  reloadPage(): void {
    this.router.navigate(['/principal']).then(() => {
      window.location.reload();
    }).catch((err: unknown) => console.error('Error en la navegación:', err));
  }
  private actualizarClasesBody() {
    document.body.classList.remove('menu-open', 'menu-reduced', 'menu-hidden');
  
    if (!this.isSidebarVisible) {
      document.body.classList.add('menu-hidden');
    } else if (this.isSidebarReduced) {
      document.body.classList.add('menu-reduced');
    } else {
      document.body.classList.add('menu-open');
    }
  }
  
  
}
