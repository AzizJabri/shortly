import { ComponentFixture, TestBed } from '@angular/core/testing';
import { logIn, provideTesting, text } from '../../testing';
import { PricingComponent } from './pricing.component';

describe('PricingComponent', () => {
  let fixture: ComponentFixture<PricingComponent>;

  function render(): void {
    fixture = TestBed.createComponent(PricingComponent);
    fixture.detectChanges();
  }

  function actions(): (string | null)[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.start td'), td =>
      (td as HTMLElement).querySelector('a, button')?.getAttribute('href') ?? null
    );
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [PricingComponent], providers: provideTesting() }));
  afterEach(() => localStorage.clear());

  it('has a value for every plan in every row', () => {
    render();
    for (const row of fixture.componentInstance.rows) {
      expect(row.values.length).withContext(row.name).toBe(3);
    }
  });

  it('offers no way to buy Premium', () => {
    render();
    expect(actions()).toEqual(['/', '/auth/register', null]);
    expect(text(fixture)).toContain('Not on sale yet');
  });

  it('does not ask users with an account to create one', () => {
    logIn();
    render();
    expect(actions()).toEqual(['/', '/links/new', null]);
  });
});
