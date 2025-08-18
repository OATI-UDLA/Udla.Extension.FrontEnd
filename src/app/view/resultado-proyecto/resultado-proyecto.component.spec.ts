import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResultadoProyectoComponent } from './resultado-proyecto.component';

describe('ResultadoProyectoComponent', () => {
  let component: ResultadoProyectoComponent;
  let fixture: ComponentFixture<ResultadoProyectoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ResultadoProyectoComponent]
    });
    fixture = TestBed.createComponent(ResultadoProyectoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
