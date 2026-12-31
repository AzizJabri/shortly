import { environment } from '../../environment/environment';

export function shortLink(id: string): string {
  return `${environment.BACKEND_URL}/${id}`;
}
