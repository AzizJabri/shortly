import { environment } from '../../environment/environment';

export function shortLink(id: string): string {
  return `${environment.BACKEND_URL}/${id}`;
}

/** The short link as it is shown and measured: nobody has to type the scheme. */
export function shortLinkText(id: string): string {
  return shortLink(id).replace(/^https?:\/\//, '');
}
