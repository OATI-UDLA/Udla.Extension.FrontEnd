import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultadoCalificacionComponent } from './resultado-calificacion.component';

describe('ResultadoCalificacionComponent', () => {
  let component: ResultadoCalificacionComponent;
  let fixture: ComponentFixture<ResultadoCalificacionComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ResultadoCalificacionComponent]
    });
    fixture = TestBed.createComponent(ResultadoCalificacionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
