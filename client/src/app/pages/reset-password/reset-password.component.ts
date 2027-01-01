import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { errorMessage } from '../../helpers/error-message';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, NewPasswordFieldsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './reset-password.component.html'
})
export class ResetPasswordComponent {
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  readonly form = inject(NonNullableFormBuilder).group(
    {
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required]
    },
    { validators: mustMatch('password', 'confirmPassword') }
  );
  loading = false;
  submitted = false;
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private router: Router, private authService: AuthService, private alertService: AlertService) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    this.loading = true;
    this.error = '';
    this.authService
      .resetPassword(this.token, this.form.getRawValue().password)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          // Any session open in this browser was started with the old password.
          this.authService.logout();
          this.alertService.success('Password changed, you can now log in', { keepAfterRouteChange: true });
          this.router.navigateByUrl('/auth/login');
        },
        error: (error: unknown) => {
          this.loading = false;
          this.error = errorMessage(error);
        }
      });
  }
}
