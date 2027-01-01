import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** First validation error of a control. Give it an id and point the input's aria-describedby to it. */
@Component({
  selector: 'app-field-error',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (show && message) {
      <span class="error small">{{ message }}</span>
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
    if (errors['email']) return 'Enter a valid email address';
    if (errors['url']) return 'Enter a full address that starts with http:// or https://';
    if (errors['maxlength']) return `${this.label} can't be longer than ${errors['maxlength'].requiredLength} characters`;
    if (errors['weakPassword']) {
      return `${this.label} must have at least 8 characters, with a lowercase letter, an uppercase letter and a digit`;
    }
    return `${this.label} is invalid`;
  }
}
