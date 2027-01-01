import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { button, element, type } from '../../testing';
import { PasswordFieldComponent } from './password-field.component';

describe('PasswordFieldComponent', () => {
  it('shows and hides what was typed, and says which one the button does', () => {
    const control = new FormControl('', { nonNullable: true });
    const fixture = TestBed.createComponent(PasswordFieldComponent);
    Object.entries({
      inputId: 'pw', label: 'New password', control, autocomplete: 'new-password', describedBy: 'pw-error'
    }).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    const input = element<HTMLInputElement>(fixture, '#pw');
    expect(input.type).toBe('password');

    type(fixture, '#pw', 'Abcdefg1');
    button(fixture, 'Show new password').click();
    fixture.detectChanges();
    expect(input.type).toBe('text');
    expect(input.value).toBe('Abcdefg1');
    expect(control.value).toBe('Abcdefg1');

    button(fixture, 'Hide new password').click();
    fixture.detectChanges();
    expect(input.type).toBe('password');
  });
});
