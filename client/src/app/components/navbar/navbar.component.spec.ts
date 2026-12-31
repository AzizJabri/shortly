import { TestBed } from '@angular/core/testing';
import { logIn, provideTesting } from '../../testing';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  function links(): (string | null)[] {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    const found: NodeListOf<HTMLAnchorElement> = fixture.nativeElement.querySelectorAll('.navbar-end a');
    return Array.from(found, a => a.getAttribute('href'));
  }

  beforeEach(() => TestBed.configureTestingModule({ imports: [NavbarComponent], providers: provideTesting() }));
  afterEach(() => localStorage.clear());

  it('offers visitors to log in or register', () => {
    expect(links()).toEqual(['/auth/login', '/auth/register']);
  });

  it('takes logged in users to the dashboard', () => {
    logIn();
    expect(links()).toEqual(['/dashboard']);
  });
});
