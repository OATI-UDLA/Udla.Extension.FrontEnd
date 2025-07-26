import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AsignarEvaluadoresComponent } from './asignar-evaluadores.component';

describe('AsignarEvaluadoresComponent', () => {
  let component: AsignarEvaluadoresComponent;
  let fixture: ComponentFixture<AsignarEvaluadoresComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AsignarEvaluadoresComponent]
    });
    fixture = TestBed.createComponent(AsignarEvaluadoresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
