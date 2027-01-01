import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AnonymousLinkComponent } from '../../components/anonymous-link/anonymous-link.component';
import { FieldErrorComponent } from '../../components/field-error/field-error.component';
import { TapeComponent } from '../../components/tape/tape.component';
import { errorMessage } from '../../helpers/error-message';
import { httpUrl, notBlank } from '../../helpers/validators';
import { AnonymousLink } from '../../models/anonymous-link';
import { AlertService } from '../../services/alert.service';
import { AnonymousLinkService } from '../../services/anonymous-link.service';
import { AuthService } from '../../services/auth.service';
import { HomeDetailsComponent } from './home-details.component';

/** After this long the backend is probably waking up. */
const SLOW_MS = 3000;

@Component({
  selector: 'app-home',
  imports: [ReactiveFormsModule, RouterLink, AnonymousLinkComponent, FieldErrorComponent, TapeComponent, HomeDetailsComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  /** Long enough to run off the widest screen. */
  readonly andOn = ' and on'.repeat(30);

  readonly form = inject(NonNullableFormBuilder).group({
    long_url: ['', [notBlank, httpUrl]]
  });
  readonly loading = signal(false);
  readonly slow = signal(false);
  readonly submitted = signal(false);
  /** Why the last attempt failed, shown under the input. */
  readonly failure = signal('');

  /** The visitor's link of the last 24 hours. The box shows it in place of the form. */
  readonly link = signal<AnonymousLink | null>(null);
  /** What was pasted to make `link`, if that happened just now. */
  readonly pasted = signal('');
  /** The server refused another link: 'link' because there is one already, 'network' because of the address. */
  readonly refused = signal<'link' | 'network' | null>(null);
  /** Read out by screen readers when the box changes. */
  readonly status = signal('');

  readonly user = toSignal(inject(AuthService).user$);
  readonly value = toSignal(this.form.controls.long_url.valueChanges, { initialValue: '' });
  readonly length = computed(() => this.value().trim().length);
  /** Width means length: the text gets narrower while the link gets longer. */
  readonly stretch = computed(() => Math.max(62, 112 - this.length() * 0.9));

  private readonly input = viewChild<ElementRef<HTMLInputElement>>('input');
  private readonly result = viewChild(AnonymousLinkComponent);
  private readonly limit = viewChild<ElementRef<HTMLElement>>('limit');
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly anonymousLinks = inject(AnonymousLinkService);
  private readonly alertService = inject(AlertService);
  private slowTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.anonymousLinks
      .getAnonymousLinks()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ({ links }) => {
          // The answer can be late. Never take the form away from somebody who is using it.
          if (links.length && !this.value() && !this.loading()) {
            this.link.set(links[links.length - 1]);
          }
        },
        error: (error: unknown) => this.alertService.error(errorMessage(error))
      });

    // On a touch screen the keyboard would cover the page.
    afterNextRender(() => {
      if (matchMedia('(pointer: fine)').matches) {
        this.input()?.nativeElement.focus({ preventScroll: true });
      }
    });

    // The form that had the focus is gone. With a link, the next thing to do is to copy it.
    effect(() => {
      if (this.pasted() || this.refused()) {
        this.result()?.focusCopy();
        this.limit()?.nativeElement.focus({ preventScroll: true });
      }
    });

    this.destroyRef.onDestroy(() => clearTimeout(this.slowTimer));
  }

  onSubmit(): void {
    this.submitted.set(true);
    this.failure.set('');
    if (this.loading()) {
      return;
    }
    if (this.form.invalid) {
      this.input()?.nativeElement.focus();
      return;
    }
    const long_url = this.form.getRawValue().long_url.trim();
    this.loading.set(true);
    this.slowTimer = setTimeout(() => this.slow.set(true), SLOW_MS);
    this.anonymousLinks
      .createAnonymousLink(long_url)
      .pipe(
        finalize(() => {
          clearTimeout(this.slowTimer);
          this.slow.set(false);
          this.loading.set(false);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: ({ link }) => {
          this.link.set(link);
          this.pasted.set(long_url);
          this.refused.set(null);
          this.status.set('Link created');
          this.submitted.set(false);
          this.form.reset();
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 429) {
            this.showLimit();
          } else {
            this.failure.set(errorMessage(error));
          }
        }
      });
  }

  tryAgain(): void {
    this.startOver();
    afterNextRender(() => this.input()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Back to the form, with what was pasted still in it. */
  startOver(): void {
    this.link.set(null);
    this.pasted.set('');
    this.refused.set(null);
    this.failure.set('');
    this.submitted.set(false);
    this.status.set('You can create a link now');
  }

  /** The limit is a normal state: show the link that used it up, or say that the network has none left. */
  private showLimit(): void {
    this.anonymousLinks
      .getAnonymousLinks()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ links }) => this.limitReached(links.at(-1) ?? null),
        error: () => this.limitReached(null)
      });
  }

  private limitReached(link: AnonymousLink | null): void {
    this.link.set(link);
    this.refused.set(link ? 'link' : 'network');
    this.status.set('No new link was created, the limit is reached');
  }
}
