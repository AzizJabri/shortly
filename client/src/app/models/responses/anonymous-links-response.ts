import { AnonymousLink } from '../anonymous-link';
import { MessageResponse } from './message-response';

export interface AnonymousLinksResponse {
  type: string;
  links: AnonymousLink[];
}

export interface AnonymousLinkResponse extends MessageResponse {
  link: AnonymousLink;
}
