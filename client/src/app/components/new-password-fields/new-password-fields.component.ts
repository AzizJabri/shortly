import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { FormControl } from '@angular/forms';
import { PASSWORD_RULES } from '../../helpers/validators';
import { FieldErrorComponent } from '../field-error/field-error.component';
import { PasswordFieldComponent } from '../password-field/password-field.component';

/** The "password" and "confirm password" inputs of the forms that set a password. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-new-password-fields',
  imports: [FieldErrorComponent, PasswordFieldComponent],
  templateUrl: './new-password-fields.component.html',
  styleUrl: './new-password-fields.component.scss'
})
export class NewPasswordFieldsComponent {
  @Input({ required: true }) password!: FormControl<string>;
  @Input({ required: true }) confirmPassword!: FormControl<string>;
  /** Whether the form has the `mustMatch` error. */
  @Input({ required: true }) mismatch = false;
  @Input({ required: true }) submitted = false;
  @Input() label = 'Password';

  readonly rules = PASSWORD_RULES;

  /** Characters to show on the ruler, which ends at 20. */
  get typed(): number {
    return Math.min(this.password.value.length, 20);
  }

  get confirmInvalid(): boolean {
    return this.confirmPassword.invalid || this.mismatch;
  }

  isMet(pattern: RegExp): boolean {
    return pattern.test(this.password.value);
  }
}
