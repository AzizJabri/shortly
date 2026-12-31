import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { API, button, makeLink, provideTesting, text, type } from '../../testing';
import { LinksListComponent } from './links-list.component';

describe('LinksListComponent', () => {
  let fixture: ComponentFixture<LinksListComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LinksListComponent], providers: provideTesting() });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LinksListComponent);
    fixture.detectChanges();
  });

  const expectList = () => http.expectOne(r => r.method === 'GET' && r.url === `${API}/links`);
  const page = (ids: string[], currentPage = 1, totalPages = 1) => ({
    type: 'success', links: ids.map(id => makeLink(id)), currentPage, totalPages, totalLinks: ids.length
  });

  it('shows five links per page', () => {
    const request = expectList();
    expect(request.request.params.get('limit')).toBe('5');
    request.flush(page(['a', 'b']));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Link a');
    expect(text(fixture)).toContain('http://localhost:3000/b');
  });

  it('offers to try again after an error', () => {
    expectList().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Could not reach the server');
    button(fixture, 'Try again').click();
    expectList().flush(page([]));
    fixture.detectChanges();
    expect(text(fixture)).toContain('No links found');
  });

  it('ignores the answer to an outdated search', fakeAsync(() => {
    expectList().flush(page(['a']));
    type(fixture, 'input', 'x');
    tick(300);
    const outdated = expectList();
    type(fixture, 'input', 'xy');
    tick(300);
    expect(outdated.cancelled).toBeTrue();
    const request = expectList();
    expect(request.request.params.get('search')).toBe('xy');
    request.flush(page([]));
    fixture.detectChanges();
    expect(text(fixture)).toContain('No links match your search');
  }));

  it('deletes only after a confirmation', () => {
    expectList().flush(page(['a', 'b'], 2, 2));
    fixture.detectChanges();
    button(fixture, 'Delete Link a').click();
    fixture.detectChanges();
    http.expectNone(r => r.method === 'DELETE');
    button(fixture, 'Delete').click();
    http.expectOne({ method: 'DELETE', url: `${API}/links/a` }).flush({ type: 'success', message: 'ok' });
    const reload = expectList();
    expect(reload.request.params.get('page')).toBe('2');
    reload.flush(page(['b'], 1, 1));
    fixture.detectChanges();
    expect(text(fixture)).toContain('Page 1 / 1');
    expect(text(fixture)).not.toContain('Link a');
  });
});
