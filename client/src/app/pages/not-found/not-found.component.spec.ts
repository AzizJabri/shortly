import { TestBed } from '@angular/core/testing';
import { element, provideTesting, text } from '../../testing';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  it('explains what may have happened to a short link and leads home', () => {
    TestBed.configureTestingModule({ imports: [NotFoundComponent], providers: provideTesting() });
    const fixture = TestBed.createComponent(NotFoundComponent);
    fixture.detectChanges();
    expect(text(fixture)).toContain("doesn't exist, or it has expired");
    expect(text(fixture)).toContain('capital and small letters');
    expect(element(fixture, 'a.btn').getAttribute('href')).toBe('/');
  });
});
