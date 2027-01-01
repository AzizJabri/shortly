import { DatePipe, TitleCasePipe } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { ModalComponent } from '../../components/modal/modal.component';
import { NewPasswordFieldsComponent } from '../../components/new-password-fields/new-password-fields.component';
import { errorMessage } from '../../helpers/error-message';
import { mustMatch, strongPassword } from '../../helpers/validators';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-settings',
  imports: [
    DatePipe, TitleCasePipe, ReactiveFormsModule, RouterLink, FieldErrorComponent, ModalComponent, NewPasswordFieldsComponent
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './settings.component.html'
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

  confirmingDelete = false;
  readonly deletePassword = new FormControl('', { nonNullable: true, validators: Validators.required });
  deleteSubmitted = false;
  deleting = false;
  deleteError = '';

  constructor(private router: Router, private authService: AuthService, private alertService: AlertService) {}

  changePassword(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    const { currentPassword, password } = this.form.getRawValue();
    this.loading = true;
    // Not cancelled when leaving the page: the new tokens in the response must be stored.
    this.authService
      .changePassword(currentPassword, password)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.submitted = false;
          this.form.reset();
          this.alertService.success('Password changed successfully');
        },
        error: (error: unknown) => this.alertService.error(errorMessage(error))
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
          this.alertService.success('Your account has been deleted', { keepAfterRouteChange: true });
          this.router.navigateByUrl('/');
        },
        error: (error: unknown) => (this.deleteError = errorMessage(error))
      });
  }
}
