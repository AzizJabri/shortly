import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, inject, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AnonymousLinkComponent } from '../../components/anonymous-link/anonymous-link.component';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { errorMessage } from '../../helpers/error-message';
import { httpUrl, notBlank } from '../../helpers/validators';
import { AnonymousLink } from '../../models/anonymous-link';
import { AlertService } from '../../services/alert.service';
import { AnonymousLinkService } from '../../services/anonymous-link.service';

@Component({
  selector: 'app-home',
  imports: [NgOptimizedImage, ReactiveFormsModule, RouterLink, AnonymousLinkComponent, FieldErrorComponent],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  readonly form = inject(NonNullableFormBuilder).group({
    long_url: ['', [notBlank, httpUrl]]
  });
  loading = false;
  submitted = false;
  links: AnonymousLink[] = [];

  private readonly destroyRef = inject(DestroyRef);

  constructor(private anonymousLinkService: AnonymousLinkService, private alertService: AlertService) {
    this.anonymousLinkService
      .getAnonymousLinks()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: response => (this.links = response.links),
        error: (error: unknown) => this.alertService.error(errorMessage(error))
      });
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.form.invalid || this.loading) {
      return;
    }
    this.loading = true;
    this.anonymousLinkService
      .createAnonymousLink(this.form.getRawValue().long_url.trim())
      .pipe(finalize(() => (this.loading = false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ link }) => {
          this.links = [...this.links, link];
          this.submitted = false;
          this.form.reset();
        },
        error: (error: unknown) => this.alertService.error(errorMessage(error))
      });
  }
}
