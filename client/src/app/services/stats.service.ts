import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import {
  catchError, distinctUntilChanged, map, Observable, of, shareReplay, startWith, Subject, switchMap
} from 'rxjs';
import { environment } from '../../environment/environment';
import {
  ClicksResponse, LinkStatsResponse, StatsRange, StatsResponse, TodayResponse
} from '../models/responses/stats-response';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private readonly url = `${environment.BASE_URL}/stats`;
  private readonly reloadToday = new Subject<void>();

  /** Daily quota of the logged in user, null while it is unknown. */
  readonly today$: Observable<TodayResponse | null> = this.authService.user$.pipe(
    map(user => user?._id),
    distinctUntilChanged(),
    switchMap(userId =>
      userId
        ? this.reloadToday.pipe(
            startWith(undefined),
            switchMap(() => this.getLinksCreatedToday().pipe(catchError(() => of(null)))),
            startWith(null)
          )
        : of(null)
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  constructor(private client: HttpClient, private authService: AuthService) {}

  /** Call after creating or deleting links. */
  refreshToday(): void {
    this.reloadToday.next();
  }

  getStats(): Observable<StatsResponse> {
    return this.client.get<StatsResponse>(this.url);
  }

  getPremiumStats(): Observable<StatsResponse> {
    return this.client.get<StatsResponse>(`${this.url}/premium`);
  }

  getLinksCreatedToday(): Observable<TodayResponse> {
    return this.client.get<TodayResponse>(`${this.url}/today`);
  }

  getClicks(days: StatsRange): Observable<ClicksResponse> {
    return this.client.get<ClicksResponse>(`${this.url}/clicks`, { params: { days } });
  }

  getLinkStats(id: string, days: StatsRange): Observable<LinkStatsResponse> {
    return this.client.get<LinkStatsResponse>(`${this.url}/links/${encodeURIComponent(id)}`, { params: { days } });
  }
}
