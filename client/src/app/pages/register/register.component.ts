import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { errorMessage } from '../../helpers/error-message';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent, NewPasswordFieldsComponent],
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

  private readonly destroyRef = inject(DestroyRef);

  constructor(private router: Router, private authService: AuthService, private alertService: AlertService) {}

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.loading = true;
    this.authService
      .register({ email, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.alertService.success('Registration successful, check your email for the verification link!', {
            keepAfterRouteChange: true
          });
          this.router.navigateByUrl('/auth/login');
        },
        error: (error: unknown) => {
          this.loading = false;
          this.alertService.error(errorMessage(error));
        }
      });
  }
}
