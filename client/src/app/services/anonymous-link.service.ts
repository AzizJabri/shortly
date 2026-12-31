import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment';
import { AnonymousLinkResponse, AnonymousLinksResponse } from '../models/responses/anonymous-links-response';

/** Anonymous links belong to a session cookie that only the server reads and writes. */
@Injectable({
  providedIn: 'root'
})
export class AnonymousLinkService {
  private readonly url = `${environment.BASE_URL}/anonymous`;

  constructor(private client: HttpClient) {}

  createAnonymousLink(long_url: string): Observable<AnonymousLinkResponse> {
    return this.client.post<AnonymousLinkResponse>(this.url, { long_url }, { withCredentials: true });
  }

  getAnonymousLinks(): Observable<AnonymousLinksResponse> {
    return this.client.get<AnonymousLinksResponse>(this.url, { withCredentials: true });
  }
}
