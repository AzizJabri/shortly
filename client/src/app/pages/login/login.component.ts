import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { PasswordFieldComponent } from '../../components/password-field/password-field.component';
import { ResendVerificationComponent } from '../../components/resend-verification/resend-verification.component';
import { errorCode, errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { safeNextUrl } from '../../helpers/safe-next-url';
import { FocusHeadingDirective } from '../../layouts/auth/focus-heading.directive';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule, RouterLink, FieldErrorComponent, FocusHeadingDirective, FocusInvalidDirective,
    PasswordFieldComponent, ResendVerificationComponent
  ],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  /** The page that sent the visitor here, if any. */
  readonly next: unknown = inject(ActivatedRoute).snapshot.queryParams['next'];
  loading = false;
  submitted = false;
  error?: { title: string; advice: string };
  /** Set when the credentials are right but the email was never verified. */
  unverifiedEmail = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private router: Router, private authService: AuthService) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const credentials = this.form.getRawValue();
    this.loading = true;
    this.error = undefined;
    this.authService
      .login(credentials)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.router.navigateByUrl(safeNextUrl(this.next)),
        error: (error: unknown) => {
          this.loading = false;
          if (errorCode(error) === 'EMAIL_NOT_VERIFIED') {
            this.unverifiedEmail = credentials.email;
          } else {
            this.error = this.explain(error);
          }
        }
      });
  }

  private explain(error: unknown): { title: string; advice: string } {
    if (errorCode(error) === 'RATE_LIMITED') {
      return { title: 'Too many failed attempts.', advice: 'Wait 15 minutes, then try again.' };
    }
    if (error instanceof HttpErrorResponse && error.status === 400) {
      return {
        title: 'That email and password don\'t match.',
        advice: 'Check both for typos. If the password is the problem, you can choose a new one.'
      };
    }
    return { title: 'You are not logged in.', advice: errorMessage(error) };
  }
}
