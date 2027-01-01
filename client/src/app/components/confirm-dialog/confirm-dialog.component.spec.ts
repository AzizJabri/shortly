import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { button, element, text } from '../../testing';
import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  imports: [ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <button type="button" (click)="open = true">Open</button>
    @if (open) {
      <app-confirm-dialog heading="Sure?" message="Really" (confirmed)="confirmed = true; open = false" (cancelled)="open = false" />
    }
  `
})
class HostComponent {
  open = false;
  confirmed = false;
}

describe('ConfirmDialogComponent', () => {
  function open() {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    button(fixture, 'Open').focus();
    button(fixture, 'Open').click();
    fixture.detectChanges();
    return fixture;
  }

  it('opens as a labelled modal dialog', () => {
    const fixture = open();
    const dialog = element<HTMLDialogElement>(fixture, 'dialog');
    expect(dialog.matches(':modal')).toBeTrue();
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('Sure?');
    expect(text(fixture)).toContain('Really');
  });

  it('confirms, and gives the focus back', () => {
    const fixture = open();
    button(fixture, 'Delete').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.confirmed).toBeTrue();
    expect(fixture.nativeElement.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(button(fixture, 'Open'));
  });

  it('cancels with the button and when the dialog is closed with Escape', () => {
    const fixture = open();
    button(fixture, 'Cancel').click();
    expect(fixture.componentInstance.open).toBeFalse();

    fixture.componentInstance.open = true;
    fixture.detectChanges();
    // What the browser does on Escape
    element<HTMLDialogElement>(fixture, 'dialog').dispatchEvent(new Event('close'));
    expect(fixture.componentInstance.open).toBeFalse();
    expect(fixture.componentInstance.confirmed).toBeFalse();
  });
});
