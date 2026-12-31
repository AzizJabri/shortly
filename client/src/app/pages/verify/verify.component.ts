import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ResendVerificationComponent } from '../../components/resend-verification/resend-verification.component';
import { errorMessage } from '../../helpers/error-message';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-verify',
  standalone: true,
  imports: [AsyncPipe, RouterLink, ResendVerificationComponent],
  templateUrl: './verify.component.html',
  styleUrl: './verify.component.scss'
})
export class VerifyComponent {
  state: 'loading' | 'verified' | 'failed' = 'loading';
  error = '';

  constructor(public authService: AuthService, route: ActivatedRoute) {
    const token = route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.state = 'failed';
      this.error = 'This verification link is incomplete';
      return;
    }
    this.authService
      .verify(token)
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: () => (this.state = 'verified'),
        error: (error: unknown) => {
          this.state = 'failed';
          this.error = errorMessage(error);
        }
      });
  }
}
