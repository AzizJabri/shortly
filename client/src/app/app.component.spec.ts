import { HttpTestingController } from '@angular/common/http/testing';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { API, makeUser, provideTesting } from './testing';

describe('AppComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [AppComponent], providers: provideTesting() });
  });

  afterEach(() => localStorage.clear());

  it('covers the page until the session is loaded, without removing the outlet', fakeAsync(() => {
    localStorage.setItem('access_token', 'access');
    const fixture = TestBed.createComponent(AppComponent);
    const page: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(page.querySelector('.loading')).toBeTruthy();
    expect(page.querySelector('router-outlet')).toBeTruthy();
    tick(3000);
    fixture.detectChanges();
    expect(page.textContent).toContain('our backend is starting');

    TestBed.inject(HttpTestingController).expectOne(`${API}/auth/me`).flush({ type: 'success', user: makeUser() });
    fixture.detectChanges();
    expect(page.querySelector('.loading')).toBeNull();
  }));

  it('shows visitors the page right away', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.loading')).toBeNull();
  });
});
