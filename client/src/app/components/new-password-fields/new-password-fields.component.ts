import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FieldErrorComponent } from '../field-error/field-error.component';

/** The "password" and "confirm password" inputs of the forms that set a password. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-new-password-fields',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  templateUrl: './new-password-fields.component.html',
  styles: `:host { display: grid; gap: var(--s5); }`
})
export class NewPasswordFieldsComponent {
  @Input({ required: true }) password!: FormControl<string>;
  @Input({ required: true }) confirmPassword!: FormControl<string>;
  /** Whether the form has the `mustMatch` error. */
  @Input({ required: true }) mismatch = false;
  @Input({ required: true }) submitted = false;
  @Input() label = 'Password';

  get confirmInvalid(): boolean {
    return this.confirmPassword.invalid || this.mismatch;
  }
}
