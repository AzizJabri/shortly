import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { FocusHeadingDirective } from '../../layouts/auth/focus-heading.directive';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, FocusHeadingDirective, FocusInvalidDirective, NewPasswordFieldsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss'
})
export class ResetPasswordComponent {
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  state: 'form' | 'incomplete' | 'refused' | 'changed' = this.token ? 'form' : 'incomplete';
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

  constructor(private authService: AuthService) {}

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
          this.state = 'changed';
        },
        error: (error: unknown) => {
          this.loading = false;
          // The password follows the same rules as on the server, so what it refuses is the link.
          if (error instanceof HttpErrorResponse && error.status === 400) {
            this.state = 'refused';
          } else {
            this.error = errorMessage(error);
          }
        }
      });
  }
}
