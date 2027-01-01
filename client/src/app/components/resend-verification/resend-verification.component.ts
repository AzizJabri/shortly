import { Component, DestroyRef, inject, Input, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { errorMessage } from '../../helpers/error-message';
import { AuthService } from '../../services/auth.service';
import { FieldErrorComponent } from '../field-error/field-error.component';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-resend-verification',
  imports: [ReactiveFormsModule, FieldErrorComponent],
  templateUrl: './resend-verification.component.html',
  styles: `
    form, [role='status'] { display: grid; gap: var(--s3); }
  `
})
export class ResendVerificationComponent {
  readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  submitted = false;
  loading = false;
  message = '';
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(private authService: AuthService) {}

  @Input() set initialEmail(email: string) {
    this.email.setValue(email);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submitted = true;
    if (this.email.invalid || this.loading) {
      return;
    }
    this.loading = true;
    this.message = '';
    this.error = '';
    this.authService
      .resendVerification(this.email.value)
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => (this.message = response.message),
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }
}
