import { Injectable, OnDestroy } from '@angular/core';
import { catchError, EMPTY, finalize, Observable, Subject, Subscription, switchMap, tap } from 'rxjs';
import { errorMessage } from '../helpers/error-message';
import { Link } from '../models/link';
import { LinkService } from './link.service';
import { StatsService } from './stats.service';

/** State of one paginated, searchable list of links. Provided by each component that shows one. */
@Injectable()
export class LinksStore implements OnDestroy {
  links: Link[] = [];
  currentPage = 1;
  totalPages = 1;
  /** Links that match the search, on all pages. */
  totalLinks = 0;
  limit = 10;
  search = '';
  loading = true;
  /** At least one answer has arrived, so that an empty list really is empty. */
  loaded = false;
  error = '';
  deleting = false;

  private readonly requests = new Subject<number>();
  private readonly subscription: Subscription;

  constructor(private linkService: LinkService, private statsService: StatsService) {
    this.subscription = this.requests
      .pipe(
        switchMap(page =>
          this.linkService.getLinks(this.search, page, this.limit).pipe(
            catchError((error: unknown) => {
              this.error = errorMessage(error);
              this.loading = false;
              return EMPTY;
            })
          )
        )
      )
      .subscribe(response => {
        this.links = response.links;
        this.currentPage = response.currentPage;
        this.totalPages = response.totalPages;
        this.totalLinks = response.totalLinks;
        this.loading = false;
        this.loaded = true;
      });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  /** The server answers with the last page when `page` is past the end. */
  load(page = this.currentPage): void {
    this.loading = true;
    this.error = '';
    this.requests.next(page);
  }

  searchFor(search: string): void {
    this.search = search.trim();
    this.load(1);
  }

  delete(links: Link[]): Observable<unknown> {
    const ids = links.map(link => link.short_url);
    this.deleting = true;
    const request: Observable<unknown> =
      ids.length === 1 ? this.linkService.deleteLink(ids[0]) : this.linkService.deleteLinks(ids);
    return request.pipe(
      tap(() => {
        this.statsService.refreshToday();
        this.load();
      }),
      finalize(() => (this.deleting = false))
    );
  }
}
