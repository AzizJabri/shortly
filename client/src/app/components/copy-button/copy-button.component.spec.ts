import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AlertService } from '../../services/alert.service';
import { element } from '../../testing';
import { CopyButtonComponent } from './copy-button.component';

describe('CopyButtonComponent', () => {
  function create() {
    const fixture = TestBed.createComponent(CopyButtonComponent);
    fixture.componentRef.setInput('text', 'http://localhost:3000/abc');
    fixture.detectChanges();
    return fixture;
  }

  it('copies the text and says so for a moment', fakeAsync(() => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    const fixture = create();
    element(fixture, 'button').click();
    tick();
    fixture.detectChanges();
    expect(write).toHaveBeenCalledOnceWith('http://localhost:3000/abc');
    expect(element(fixture, 'button').innerText.trim()).toBe('Copied');
    expect(element(fixture, 'button').getAttribute('aria-label')).toBe('Copied http://localhost:3000/abc');
    tick(3000);
    fixture.detectChanges();
    expect(element(fixture, 'button').innerText.trim()).toBe('Copy');
  }));

  it('tells the user when the clipboard is not available', async () => {
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new Error('denied'));
    const error = spyOn(TestBed.inject(AlertService), 'error');
    const fixture = create();
    await fixture.componentInstance.copy();
    expect(error).toHaveBeenCalled();
    expect(fixture.componentInstance.copied).toBeFalse();
  });
});
