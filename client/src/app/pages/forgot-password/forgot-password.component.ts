import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { FocusHeadingDirective } from '../../layouts/auth/focus-heading.directive';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, FocusHeadingDirective, FocusInvalidDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss'
})
export class ForgotPasswordComponent {
  readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]]
  });
  loading = false;
  submitted = false;
  /** Where a link was sent. The server answers the same whether or not the account exists, and so does the page. */
  sentTo = '';
  sentAgain = false;
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private authService: AuthService) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { email } = this.form.getRawValue();
    this.loading = true;
    this.sentAgain = false;
    this.error = '';
    this.authService
      .forgotPassword(email)
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sentAgain = this.sentTo === email;
          this.sentTo = email;
        },
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }
}
