import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** First validation error of a control. Give it an id and point the input's aria-describedby to it. */
@Component({
  selector: 'app-field-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (show && message) {
      <span class="text-error mt-1 block">{{ message }}</span>
    }
  `
})
export class FieldErrorComponent {
  @Input({ required: true }) control!: AbstractControl;
  @Input({ required: true }) label = '';
  @Input() show = false;

  get message(): string {
    const errors = this.control.errors;
    if (!errors) return '';
    if (errors['required']) return `${this.label} is required`;
    if (errors['email']) return 'Invalid email address';
    if (errors['url']) return 'Invalid URL, it must start with http:// or https://';
    if (errors['maxlength']) return `${this.label} can't be longer than ${errors['maxlength'].requiredLength} characters`;
    if (errors['weakPassword']) {
      return `${this.label} must have at least 8 characters, with a lowercase letter, an uppercase letter and a digit`;
    }
    return `${this.label} is invalid`;
  }
}
