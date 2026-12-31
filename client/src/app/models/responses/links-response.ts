import { Link } from '../link';
import { MessageResponse } from './message-response';

export interface LinksResponse {
  type: string;
  links: Link[];
  currentPage: number;
  totalPages: number;
  totalLinks: number;
}

export interface BulkDeleteResponse extends MessageResponse {
  deleted: number;
}
