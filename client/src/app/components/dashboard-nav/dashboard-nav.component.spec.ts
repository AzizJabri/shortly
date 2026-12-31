import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { API, button, element, logIn, provideTesting } from '../../testing';
import { DashboardNavComponent } from './dashboard-nav.component';

describe('DashboardNavComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [DashboardNavComponent], providers: provideTesting() });
  });

  afterEach(() => localStorage.clear());

  it('shows the daily quota to free users', () => {
    logIn();
    const fixture = TestBed.createComponent(DashboardNavComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${API}/stats/today`).flush({ type: 'success', links: 2, limit: 5 });
    fixture.detectChanges();
    expect(element(fixture, '.navbar-center').textContent).toContain('2/5 links created today');
    expect(element<HTMLProgressElement>(fixture, 'progress').value).toBe(2);
    expect(element<HTMLProgressElement>(fixture, 'progress').max).toBe(5);
  });

  it('does not ask for the quota of premium users', () => {
    logIn({ plan: 'premium' });
    const fixture = TestBed.createComponent(DashboardNavComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectNone(`${API}/stats/today`);
    expect(element(fixture, '.navbar-center').textContent).toContain('premium plan');
  });

  it('logs out', () => {
    logIn({ plan: 'premium' });
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const fixture = TestBed.createComponent(DashboardNavComponent);
    fixture.detectChanges();
    button(fixture, 'Logout').click();
    expect(TestBed.inject(AuthService).user).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/auth/login']);
  });
});
