import { Component, DestroyRef, inject, Input, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { errorMessage } from '../../helpers/error-message';
import { FocusInvalidDirective } from '../../helpers/focus-invalid.directive';
import { AuthService } from '../../services/auth.service';
import { FieldErrorComponent } from '../field-error/field-error.component';

/** Sends the verification email again, to `address` when the page already knows it. */
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: 'app-resend-verification',
  imports: [ReactiveFormsModule, FieldErrorComponent, FocusInvalidDirective],
  templateUrl: './resend-verification.component.html',
  styles: `
    .field { margin-bottom: var(--s4); }
    [role='status']:not(:empty) { margin-top: var(--s4); }
    .sent { font-weight: 600; }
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

  @Input() address = '';

  onSubmit(event: Event): void {
    event.preventDefault();
    this.submitted = true;
    if ((!this.address && this.email.invalid) || this.loading) {
      return;
    }
    this.loading = true;
    this.message = '';
    this.error = '';
    this.authService
      .resendVerification(this.address || this.email.value)
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: response => (this.message = this.address ? 'Another email is on its way.' : response.message),
        error: (error: unknown) => (this.error = errorMessage(error))
      });
  }
}
