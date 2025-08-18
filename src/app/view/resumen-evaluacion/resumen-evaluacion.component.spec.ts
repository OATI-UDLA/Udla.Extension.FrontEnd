import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ResumenEvaluacionComponent } from './resumen-evaluacion.component';

describe('ResumenEvaluacionComponent', () => {
  let component: ResumenEvaluacionComponent;
  let fixture: ComponentFixture<ResumenEvaluacionComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ResumenEvaluacionComponent]
    });
    fixture = TestBed.createComponent(ResumenEvaluacionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
