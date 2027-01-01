import { TestBed } from '@angular/core/testing';
import { element, provideTesting } from '../../testing';
import { AuthComponent } from './auth.component';

describe('AuthComponent', () => {
  it('pulls the tape out as far as the content is long', async () => {
    TestBed.configureTestingModule({ imports: [AuthComponent], providers: provideTesting() });
    const fixture = TestBed.createComponent(AuthComponent);
    fixture.detectChanges();
    const main = element(fixture, 'main');
    main.style.height = '500px';
    await new Promise(resolve => setTimeout(resolve, 100));
    fixture.detectChanges();
    expect(fixture.componentInstance.pulled()).toBe(main.offsetTop + 500);
    expect(element(fixture, '.tape').getAttribute('aria-hidden')).toBe('true');
  });
});
