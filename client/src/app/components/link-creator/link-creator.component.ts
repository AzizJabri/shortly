import { formatDate } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, Injector, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, filter, map, of, switchMap } from 'rxjs';
import { errorCode, errorMessage } from '../../helpers/error-message';
import { shortLink, shortLinkText } from '../../helpers/short-link';
import { Link } from '../../models/link';
import { AlertService } from '../../services/alert.service';
import { LinkService } from '../../services/link.service';
import { StatsService } from '../../services/stats.service';
import { CopyButtonComponent } from '../copy-button/copy-button.component';
import { DestinationComponent } from '../destination/destination.component';
import { LinkFormComponent, LinkFormValue } from '../link-form/link-form.component';
import { TapeComponent } from '../tape/tape.component';

const DAY = 24 * 60 * 60 * 1000;

/** Creates links in place: the form, then its result, or the daily limit when there is nothing left to create. */
@Component({
  selector: 'app-link-creator',
  imports: [RouterLink, CopyButtonComponent, DestinationComponent, LinkFormComponent, TapeComponent],
  templateUrl: './link-creator.component.html',
  styleUrl: './link-creator.component.scss'
})
export class LinkCreatorComponent {
  readonly created = output<Link>();

  private readonly linkService = inject(LinkService);
  private readonly statsService = inject(StatsService);
  private readonly alertService = inject(AlertService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly loading = signal(false);
  readonly result = signal<Link | null>(null);
  /** The long link that the server refused because of the limit. */
  readonly refused = signal('');

  private readonly today = toSignal(this.statsService.today$);
  readonly limit = computed(() => this.today()?.limit ?? null);
  readonly limitReached = computed(() => {
    const limit = this.limit();
    return !!this.refused() || (limit !== null && this.today()!.links >= limit);
  });

  /**
   * When the next link can be created. The API doesn't tell, but while none of the links that count was deleted,
   * it is a day after the oldest one. Undefined when that isn't known.
   */
  readonly nextAt = toSignal(
    toObservable(computed(() => (this.limitReached() ? this.limit() : null))).pipe(
      filter(limit => limit !== null),
      switchMap(limit =>
        this.linkService.getLinks('', 1, limit).pipe(
          map(({ links }) => nextCreation(links, limit)),
          catchError(() => of(undefined))
        )
      )
    )
  );

  readonly shortLink = computed(() => shortLink(this.result()!.short_url));
  readonly shortText = computed(() => shortLinkText(this.result()!.short_url));

  save({ long_url, title }: LinkFormValue): void {
    this.loading.set(true);
    this.linkService.createLink(long_url, title).subscribe({
      next: ({ link }) => {
        this.statsService.refreshToday();
        if (this.destroyRef.destroyed) {
          return;
        }
        this.loading.set(false);
        this.result.set(link);
        this.created.emit(link);
        this.focus('h2');
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (errorCode(error) === 'DAILY_LIMIT_REACHED') {
          this.statsService.refreshToday();
          this.refused.set(long_url);
          this.focus('h2');
        } else {
          this.alertService.error(errorMessage(error));
        }
      }
    });
  }

  another(): void {
    this.result.set(null);
    this.focus('#long_url, h2');
  }

  /** What had the focus is gone, so take it to what came instead. */
  private focus(selector: string): void {
    if (this.destroyRef.destroyed) {
      return;
    }
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), { injector: this.injector });
  }
}

/** "today at 4:05 PM", or undefined when the last `limit` links aren't all from the last 24 hours. */
function nextCreation(links: Link[], limit: number): string | undefined {
  const oldest = links[limit - 1];
  const next = oldest ? new Date(oldest.createdAt).getTime() + DAY : 0;
  if (next <= Date.now()) {
    return undefined;
  }
  const day = new Date(next).getDate() === new Date().getDate() ? 'today' : 'tomorrow';
  return `${day} at ${formatDate(next, 'h:mm a', 'en-US')}`;
}
