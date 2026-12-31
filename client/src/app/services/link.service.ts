import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment';
import { LinkResponse } from '../models/responses/link-response';
import { BulkDeleteResponse, LinksResponse } from '../models/responses/links-response';
import { MessageResponse } from '../models/responses/message-response';
import { QrResponse } from '../models/responses/qr-response';

/** Everywhere in this service, `id` is the link's short_url. */
@Injectable({
  providedIn: 'root'
})
export class LinkService {
  private readonly url = `${environment.BASE_URL}/links`;

  constructor(private client: HttpClient) {}

  getLinks(search = '', page = 1, limit = 10): Observable<LinksResponse> {
    const params = new HttpParams().set('page', page).set('limit', limit).set('search', search);
    return this.client.get<LinksResponse>(this.url, { params });
  }

  getLink(id: string): Observable<LinkResponse> {
    return this.client.get<LinkResponse>(this.linkUrl(id));
  }

  createLink(long_url: string, title: string): Observable<LinkResponse> {
    return this.client.post<LinkResponse>(this.url, { long_url, title });
  }

  updateLink(id: string, long_url: string, title: string): Observable<LinkResponse> {
    return this.client.patch<LinkResponse>(this.linkUrl(id), { long_url, title });
  }

  deleteLink(id: string): Observable<MessageResponse> {
    return this.client.delete<MessageResponse>(this.linkUrl(id));
  }

  deleteLinks(ids: string[]): Observable<BulkDeleteResponse> {
    return this.client.post<BulkDeleteResponse>(`${this.url}/bulk-delete`, { ids });
  }

  generateQrCode(id: string): Observable<QrResponse> {
    return this.client.get<QrResponse>(`${this.linkUrl(id)}/qr`);
  }

  private linkUrl(id: string): string {
    return `${this.url}/${encodeURIComponent(id)}`;
  }
}
