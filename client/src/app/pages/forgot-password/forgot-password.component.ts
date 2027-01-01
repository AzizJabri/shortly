import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { errorMessage } from '../../helpers/error-message';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './forgot-password.component.html'
})
export class ForgotPasswordComponent {
  readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]]
  });
  loading = false;
  submitted = false;
  /** Answer of the server, which is the same whether or not the account exists. */
  message = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private authService: AuthService, private alertService: AlertService) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    this.loading = true;
    this.authService
      .forgotPassword(this.form.getRawValue().email)
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => (this.message = response.message),
        error: (error: unknown) => this.alertService.error(errorMessage(error))
      });
  }
}
