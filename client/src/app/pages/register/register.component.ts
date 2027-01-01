import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { ResendVerificationComponent } from '../../components/resend-verification/resend-verification.component';
import { errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { FocusHeadingDirective } from '../../layouts/auth/focus-heading.directive';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule, RouterLink, FieldErrorComponent, FocusHeadingDirective, FocusInvalidDirective,
    NewPasswordFieldsComponent, ResendVerificationComponent
  ],
  templateUrl: './register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register.component.scss'
})
export class RegisterComponent {
  readonly form = inject(NonNullableFormBuilder).group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required]
    },
    { validators: mustMatch('password', 'confirmPassword') }
  );
  loading = false;
  submitted = false;
  error = '';
  /** Set when the account exists and waits for its email to be verified. */
  registeredEmail = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private authService: AuthService) {}

  get emailTaken(): boolean {
    return this.error === 'User already exists';
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading = true;
    this.error = '';
    this.authService
      .register({ email, password })
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => (this.registeredEmail = email),
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }
}
