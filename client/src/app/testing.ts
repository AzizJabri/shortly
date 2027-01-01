import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Routes } from '@angular/router';
import { environment } from '../environment/environment';
import { authInterceptor } from './interceptors/auth.interceptor';
import { refreshInterceptor } from './interceptors/refresh.interceptor';
import { Link } from './models/link';
import { StatsResponse } from './models/responses/stats-response';
import { User } from './models/user';
import { AuthService } from './services/auth.service';

/** Helpers shared by the specs. */

export const API = environment.BASE_URL;

/** The app's http setup on top of a mocked backend. */
export function provideTesting(routes: Routes = []): (Provider | EnvironmentProviders)[] {
  return [
    provideRouter(routes),
    provideHttpClient(withXhr(), withInterceptors([authInterceptor, refreshInterceptor])),
    provideHttpClientTesting()
  ];
}

export function makeUser(user: Partial<User> = {}): User {
  return {
    _id: 'u1',
    email: 'jane@example.com',
    plan: 'free',
    role: 'user',
    isVerified: true,
    createdAt: '2024-07-01T00:00:00.000Z',
    ...user
  };
}

export function makeLink(id: string, link: Partial<Link> = {}): Link {
  return {
    _id: `id-${id}`,
    title: `Link ${id}`,
    long_url: `https://example.com/${id}`,
    short_url: id,
    user: 'u1',
    totalVisits: 3,
    createdAt: '2024-07-01T00:00:00.000Z',
    ...link
  };
}

export function makeStats(stats: Partial<StatsResponse> = {}): StatsResponse {
  return {
    type: 'success',
    totalClicks: 400,
    clicksLast30Days: 30,
    clicksLast7Days: 7,
    clicksLast24Hours: 1,
    monthIntervalName: 'June 1 - July 1',
    ...stats
  };
}

/** Logs a user in without going through the API. */
export function logIn(user: Partial<User> = {}): AuthService {
  const authService = TestBed.inject(AuthService);
  localStorage.setItem('access_token', 'access');
  localStorage.setItem('refresh_token', 'refresh');
  authService['userSubject'].next(makeUser(user));
  return authService;
}

export function element<T extends HTMLElement>(fixture: ComponentFixture<unknown>, selector: string): T {
  const found = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
  if (!found) {
    throw new Error(`No element matches ${selector}`);
  }
  return found;
}

export function text(fixture: ComponentFixture<unknown>): string {
  return (fixture.nativeElement as HTMLElement).innerText;
}

export function button(fixture: ComponentFixture<unknown>, label: string): HTMLButtonElement {
  const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
  const found = buttons.find(b => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === label);
  if (!found) {
    throw new Error(`No button is labelled "${label}"`);
  }
  return found;
}

export function type(fixture: ComponentFixture<unknown>, selector: string, value: string): void {
  const input = element<HTMLInputElement>(fixture, selector);
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

/** Provider for components that read the token or id from the url. */
export function routeSnapshot(params: Record<string, string>, queryParams: Record<string, string> = {}) {
  const map = (values: Record<string, string>) => ({ get: (name: string) => values[name] ?? null });
  return {
    snapshot: { paramMap: map(params), queryParamMap: map(queryParams), queryParams }
  };
}
