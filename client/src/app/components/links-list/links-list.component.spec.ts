import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LinksStore } from '../../services/links-store';
import { API, button, logIn, makeLink, provideTesting, text } from '../../testing';
import { LinksListComponent } from './links-list.component';

describe('LinksListComponent', () => {
  let fixture: ComponentFixture<LinksListComponent>;
  let http: HttpTestingController;

  function create(plan: 'free' | 'premium' = 'free') {
    TestBed.configureTestingModule({ imports: [LinksListComponent], providers: [...provideTesting(), LinksStore] });
    logIn({ plan });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(LinksStore).load();
    fixture = TestBed.createComponent(LinksListComponent);
    fixture.detectChanges();
  }

  const expectList = () => http.expectOne(r => r.method === 'GET' && r.url === `${API}/links`);
  const flushList = (ids: string[]) => {
    expectList().flush({ type: 'success', links: ids.map(id => makeLink(id)), currentPage: 1, totalPages: 1, totalLinks: ids.length });
    fixture.detectChanges();
  };

  afterEach(() => localStorage.clear());

  it('shows the links, ready to copy', () => {
    create();
    flushList(['a', 'b']);
    expect(text(fixture)).toContain('Link a');
    expect(text(fixture)).toContain('localhost:3000/b');
    expect(button(fixture, 'Copy http://localhost:3000/b')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[aria-label="Statistics of Link a"]')).toBeNull();
  });

  it('leads premium users to the statistics', () => {
    create('premium');
    flushList(['a']);
    expect(fixture.nativeElement.querySelector('[aria-label="Statistics of Link a"]').getAttribute('href')).toBe('/links/a/stats');
  });

  it('offers to try again after an error', () => {
    create();
    expectList().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Could not reach the server');
    button(fixture, 'Try again').click();
    flushList(['a']);
    expect(text(fixture)).toContain('Link a');
  });
});
