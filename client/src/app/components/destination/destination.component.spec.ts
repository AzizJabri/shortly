import { TestBed } from '@angular/core/testing';
import { element } from '../../testing';
import { DestinationComponent } from './destination.component';

describe('DestinationComponent', () => {
  function render(url: string) {
    const fixture = TestBed.createComponent(DestinationComponent);
    fixture.componentRef.setInput('url', url);
    fixture.detectChanges();
    return { link: element<HTMLAnchorElement>(fixture, 'a'), parts: fixture.componentInstance.parts() };
  }

  it('keeps the whole url in the link', () => {
    const url = 'https://www.example.com/a/very/long/path/that/goes/on?ending=kept';
    const { link, parts } = render(url);
    expect(link.href).toBe(url);
    expect(link.title).toBe(url);
    expect(link.textContent).toBe('example.com/a/very/long/path/that/goes/on?ending=kept');
    expect(parts.tail).toBe('on?ending=kept');
  });

  it('does not split short urls', () => {
    expect(render('http://example.com/').parts).toEqual({ head: 'example.com', tail: '' });
  });
});
