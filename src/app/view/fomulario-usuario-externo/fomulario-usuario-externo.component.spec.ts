import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FomularioUsuarioExternoComponent } from './fomulario-usuario-externo.component';

describe('FomularioUsuarioExternoComponent', () => {
  let component: FomularioUsuarioExternoComponent;
  let fixture: ComponentFixture<FomularioUsuarioExternoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ FomularioUsuarioExternoComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FomularioUsuarioExternoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
