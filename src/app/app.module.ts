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
import { LOCALE_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { FormularioEvaluacionComponent } from './view/formulario-evaluacion/formulario-evaluacion.component';
import { ResumenEvaluacionComponent } from './view/resumen-evaluacion/resumen-evaluacion.component';
import { ResultadoCalificacionComponent } from './view/resultado-calificacion/resultado-calificacion.component';
import { ResultadoProyectoComponent } from './view/resultado-proyecto/resultado-proyecto.component';
import { ParametrizacionComponent } from './view/parametrizacion/parametrizacion.component';
registerLocaleData(localeEs); 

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
    CalificacionComponent,
    FormularioEvaluacionComponent,
    ResumenEvaluacionComponent,
    ResultadoCalificacionComponent,
    ResultadoProyectoComponent,
    ParametrizacionComponent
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
  providers: [ { provide: LOCALE_ID, useValue: 'es' }],
  bootstrap: [AppComponent]
})
export class AppModule { }
