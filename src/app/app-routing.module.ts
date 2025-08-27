import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CrearConvocatoriaComponent } from './view/crear-convocatoria/crear-convocatoria.component';
import { VerConvocatoriasComponent } from './view/ver-convocatorias/ver-convocatorias.component';
import { VerConvocatoriaComponent } from './view/ver-convocatoria/ver-convocatoria.component';
import { PrincipalComponent } from './view/principal/principal.component';
import { InscripcionGrupoComponent } from './view/inscripcion-grupo/inscripcion-grupo.component';
import { GestionarProyectoComponent } from './view/gestionar-proyecto/gestionar-proyecto.component';
import { InscripcionesGruposComponent } from './view/inscripciones-grupos/inscripciones-grupos.component';
import { IndicadoresCoberturaComponent } from './view/IndicadoresCobertura/IndicadoresCobertura.component';
import { NotFoundComponent } from './view/NotFound/NotFound.component';
import { ConfiguracionComponent } from './view/Configuracion/Configuracion.component';
import { VerGrupoComponent } from './view/VerGrupo/VerGrupo.component';
import { RolesPermisosComponent } from './view/RolesPermisos/RolesPermisos.component';
import { EvaluacionItemsComponent } from './view/evaluacion-items/evaluacion-items.component';
import { ProyectosComponent } from './view/proyectos/proyectos.component';
import { FomularioUsuarioExternoComponent } from './view/fomulario-usuario-externo/fomulario-usuario-externo.component';
import { ReportesComponent } from './view/reportes/reportes.component';
import { AsignarEvaluadoresComponent } from './view/asignar-evaluadores/asignar-evaluadores.component';
import { DetalleProyectoComponent } from './view/detalle-proyecto/detalle-proyecto.component';
import { EvaluacionComponent } from './view/evaluacion/evaluacion.component';
import { CalificacionComponent } from './view/calificacion/calificacion.component';
import { FormularioEvaluacionComponent } from './view/formulario-evaluacion/formulario-evaluacion.component';

const routes: Routes = [
  { path: '', redirectTo: '/principal', pathMatch: 'full' },
  { path: 'crear-convocatoria', component: CrearConvocatoriaComponent },
  { path: 'ver-convocatorias', component: VerConvocatoriasComponent },
  { path: 'ver-convocatoria', component: VerConvocatoriaComponent },
  { path: 'inscripcion-grupo/:id', component: InscripcionGrupoComponent },
  { path: 'inscripcion-grupo', component: InscripcionGrupoComponent },
  { path: 'gestionar-proyecto', component: GestionarProyectoComponent },
  { path: 'inscripciones-grupos', component: InscripcionesGruposComponent },
  { path: 'IndicadoresCobertura', component: IndicadoresCoberturaComponent },
  { path: 'Configuracion', component: ConfiguracionComponent },
  { path: 'roles-permisos', component: RolesPermisosComponent },
  { path: 'VerGrupo', component: VerGrupoComponent },
  { path: 'evaluacion-items', component: EvaluacionItemsComponent },
  { path: 'fomulario-usuario-externo', component: FomularioUsuarioExternoComponent },
  { path: 'proyectos', component: ProyectosComponent },
  { path: 'reportes', component: ReportesComponent },
  { path: 'principal', component: PrincipalComponent },
  { path: 'asignar-evaluadores', component: AsignarEvaluadoresComponent },
  { path: 'detalle-proyecto/:id', component: DetalleProyectoComponent },
  { path: 'evaluacion', component: EvaluacionComponent },
  { path: 'calificacion/:id', component: CalificacionComponent },
  { path: 'formulario-evaluacion/:id', component: FormularioEvaluacionComponent },
  { path: '**', component: NotFoundComponent }

];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
