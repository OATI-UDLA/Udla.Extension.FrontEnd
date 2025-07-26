import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { MenuComponent } from './view/menu/menu.component';
import { PrincipalComponent } from './view/principal/principal.component';
import { CrearConvocatoriaComponent } from './view/crear-convocatoria/crear-convocatoria.component';
import { VerConvocatoriasComponent } from './view/ver-convocatorias/ver-convocatorias.component';
import { InscripcionGrupoComponent } from './view/inscripcion-grupo/inscripcion-grupo.component';
import { VerConvocatoriaComponent } from './view/ver-convocatoria/ver-convocatoria.component';
import { GestionarProyectoComponent } from './view/gestionar-proyecto/gestionar-proyecto.component';
import { InscripcionesGruposComponent } from './view/inscripciones-grupos/inscripciones-grupos.component';
import { HttpClientModule } from '@angular/common/http';
import { IndicadoresCoberturaComponent } from './view/IndicadoresCobertura/IndicadoresCobertura.component';
import { RolesPermisosComponent } from './view/RolesPermisos/RolesPermisos.component';
import { ConfiguracionComponent } from './view/Configuracion/Configuracion.component';
import { VerGrupoComponent } from './view/VerGrupo/VerGrupo.component';
import { EvaluacionItemsComponent } from './view/evaluacion-items/evaluacion-items.component';
import { ProyectosComponent } from './view/proyectos/proyectos.component';
import { FomularioUsuarioExternoComponent } from './view/fomulario-usuario-externo/fomulario-usuario-externo.component';
import { ReportesComponent } from './view/reportes/reportes.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AsignarEvaluadoresComponent } from './view/asignar-evaluadores/asignar-evaluadores.component';
import { DetalleProyectoComponent } from './view/detalle-proyecto/detalle-proyecto.component';
import { EvaluacionComponent } from './view/evaluacion/evaluacion.component';
import { CalificacionComponent } from './view/calificacion/calificacion.component';

@NgModule({
  declarations: [
    AppComponent,
    MenuComponent,
    PrincipalComponent,
    CrearConvocatoriaComponent,
    VerConvocatoriasComponent,
    InscripcionGrupoComponent,
    VerConvocatoriaComponent,
    GestionarProyectoComponent,
    InscripcionesGruposComponent, 
    IndicadoresCoberturaComponent,
    ConfiguracionComponent,
    VerGrupoComponent,
    RolesPermisosComponent,
    EvaluacionItemsComponent,
    FomularioUsuarioExternoComponent,
    ProyectosComponent,
    ReportesComponent,
    AsignarEvaluadoresComponent,
    DetalleProyectoComponent,
    EvaluacionComponent,
    CalificacionComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule,
    FormsModule,
    CommonModule,
    BrowserAnimationsModule,
    RouterModule,
    ReactiveFormsModule,
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
