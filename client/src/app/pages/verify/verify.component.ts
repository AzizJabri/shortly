import { AsyncPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ResendVerificationComponent } from '../../components/resend-verification/resend-verification.component';
import { errorMessage } from '../../helpers/error-message';
import { FocusHeadingDirective } from '../../layouts/auth/focus-heading.directive';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-verify',
  imports: [AsyncPipe, RouterLink, FocusHeadingDirective, ResendVerificationComponent],
  templateUrl: './verify.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './verify.component.scss'
})
export class VerifyComponent {
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');
  /** `refused` is a link that can't work, `failed` is a request that can be tried again. */
  state: 'loading' | 'verified' | 'refused' | 'failed' = 'refused';
  error = '';

  private readonly destroyRef = inject(DestroyRef);

  constructor(public authService: AuthService) {
    this.verify();
  }

  verify(): void {
    if (!this.token) {
      return;
    }
    this.state = 'loading';
    this.authService
      .verify(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => (this.state = 'verified'),
        error: (error: unknown) => {
          this.state = error instanceof HttpErrorResponse && error.status === 400 ? 'refused' : 'failed';
          this.error = errorMessage(error);
        }
      });
  }
}
