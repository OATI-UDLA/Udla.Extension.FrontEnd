import { Component, EventEmitter, Input, OnInit, OnChanges, SimpleChanges, Output } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { EvaluadoresService } from 'src/app/service/Evaluador.service';

@Component({
  selector: 'app-resultado-calificacion',
  templateUrl: './resultado-calificacion.component.html',
  styleUrls: ['./resultado-calificacion.component.css']
})
export class ResultadoCalificacionComponent implements OnInit, OnChanges {
  @Input() idProyecto?: number;

  @Output() conceptoEvaluacion = new EventEmitter<string>();

  jurados: any[] = [];
  detalleItems: any[] = [];
  seguimiento: any[] = [];
  selectedJurado: any = null;
  private currentProyectoId = 0;

  constructor(
    private evaluadoresService: EvaluadoresService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    let id = Number(this.idProyecto || 0);
    if (!id) {
      id = Number(this.route.snapshot.queryParamMap.get('idProyecto') || this.route.snapshot.paramMap.get('id') || 0);
    }
    if (!id) {
      console.warn('⚠️ No vino idProyecto; usando fallback 1 solo para DEV');
      id = 1;
    }

    this.currentProyectoId = id;
    this.loadCalificaciones(id);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['idProyecto'] && Number(this.idProyecto) > 0) {
      this.currentProyectoId = Number(this.idProyecto);
      this.loadCalificaciones(this.currentProyectoId);
    }
  }

  private emitirConcepto() {
    const concepto = (this.selectedJurado?.conceptoFinal ?? '').trim();
    if (concepto) this.conceptoEvaluacion.emit(concepto);
  }

  loadCalificaciones(idProyecto: number) {
    this.currentProyectoId = idProyecto;
    this.evaluadoresService.obtenerCalificacionProyecto(idProyecto).subscribe(data => {
      if (!data) return;

      this.jurados = Array.isArray(data.resumenPorJurado) ? data.resumenPorJurado : Object.values(data.resumenPorJurado || {});
      this.detalleItems = Array.isArray(data.detalleItems) ? data.detalleItems : Object.values(data.detalleItems || {});
      this.seguimiento = data.seguimiento || [];

      const doc = localStorage.getItem('documento');
      if (doc) {
        const yo = this.jurados.find((j: any) => (j.documentoIdentidad ?? j.documento) === doc);
        if (yo) {
          this.selectedJurado = yo;
          this.selectedJurado.detalleItems = this.detalleItems.filter(
            (it: any) => (it.documentoIdentidad ?? it.documento) === (yo.documentoIdentidad ?? yo.documento)
          );
          this.emitirConcepto();
        }
      }
    });
  }

  onJuradoSelect(event: Event) {
    const selectedValue = String((event.target as HTMLSelectElement).value);
    this.selectedJurado = this.jurados.find((j: any) => String(j.documentoIdentidad) === selectedValue);
    if (this.selectedJurado) {
      this.selectedJurado.detalleItems = this.detalleItems.filter(
        (it: any) => String(it.documentoIdentidad) === String(this.selectedJurado.documentoIdentidad)
      );
      this.emitirConcepto();
    }
  }

  get conceptoFinal(): string {
    const ponderado = this.selectedJurado?.ponderado;
    if (ponderado == null) return 'No disponible';
    return ponderado >= 60 ? 'Aprobado' : 'Rechazado';
  }

  get conceptoFinalClass(): string {
    const ponderado = this.selectedJurado?.ponderado;
    if (ponderado == null) return '';
    return ponderado >= 60 ? 'aprobado' : 'rechazado';
  }

  editarProyecto() {
    const id = Number(this.currentProyectoId || 0);
    if (!id) {
      console.error('❌ No se pudo determinar idProyecto para navegar');
      return;
    }
    console.log(id)
    this.router.navigate(
      ['/gestionar-proyecto'],
      {
        queryParams: {
          tab: 'content1',
          aplazado: '1',
          idProyecto: id
        }
      }
    );
  }
  get totalJurados(): number {
    return this.jurados?.length || 0;
  }

}
