import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { ResendVerificationComponent } from '../../components/resend-verification/resend-verification.component';
import { errorCode, errorMessage } from '../../helpers/error-message';
import { safeNextUrl } from '../../helpers/safe-next-url';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, ResendVerificationComponent],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  loading = false;
  submitted = false;
  /** Set when the credentials are right but the email was never verified. */
  unverifiedEmail = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private alertService: AlertService
  ) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const credentials = this.form.getRawValue();
    this.loading = true;
    this.unverifiedEmail = '';
    this.authService
      .login(credentials)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.alertService.success('Login successful', { keepAfterRouteChange: true });
          this.router.navigateByUrl(safeNextUrl(this.route.snapshot.queryParams['next']));
        },
        error: (error: unknown) => {
          this.loading = false;
          if (errorCode(error) === 'EMAIL_NOT_VERIFIED') {
            this.unverifiedEmail = credentials.email;
          }
          this.alertService.error(errorMessage(error));
        }
      });
  }
}
