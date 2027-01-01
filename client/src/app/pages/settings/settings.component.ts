import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { PasswordFieldComponent } from '../../components/password-field/password-field.component';
import { errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-settings',
  imports: [
    DatePipe, TitleCasePipe, ReactiveFormsModule, RouterLink, FieldErrorComponent, FocusInvalidDirective, ModalComponent,
    NewPasswordFieldsComponent, PasswordFieldComponent
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent {
  readonly user = this.authService.user;

  readonly form = inject(NonNullableFormBuilder).group(
    {
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, strongPassword]],
      confirmPassword: ['', Validators.required]
    },
    { validators: mustMatch('password', 'confirmPassword') }
  );
  submitted = false;
  loading = false;
  changed = false;
  error = '';

  confirmingDelete = false;
  readonly deletePassword = new FormControl('', { nonNullable: true, validators: Validators.required });
  deleteSubmitted = false;
  deleting = false;
  deleteError = '';

  constructor(private router: Router, private authService: AuthService, private alertService: AlertService) {}

  changePassword(): void {
    this.submitted = true;
    this.changed = false;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { currentPassword, password } = this.form.getRawValue();
    this.loading = true;
    this.error = '';
    // Not cancelled when leaving the page: the new tokens in the response must be stored.
    this.authService
      .changePassword(currentPassword, password)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.submitted = false;
          this.form.reset();
          this.changed = true;
        },
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }

  openDeleteDialog(): void {
    this.deletePassword.reset();
    this.deleteSubmitted = false;
    this.deleteError = '';
    this.confirmingDelete = true;
  }

  deleteAccount(event: Event): void {
    event.preventDefault();
    this.deleteSubmitted = true;
    if (this.deletePassword.invalid || this.deleting) {
      return;
    }
    this.deleting = true;
    this.deleteError = '';
    this.authService
      .deleteAccount(this.deletePassword.value)
      .pipe(finalize(() => (this.deleting = false)))
      .subscribe({
        next: () => {
          this.alertService.success('Your account is deleted', { keepAfterRouteChange: true });
          this.router.navigateByUrl('/');
        },
        error: (error: unknown) => (this.deleteError = errorMessage(error))
      });
  }
}
