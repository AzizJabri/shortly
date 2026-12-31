import { Link } from '../link';

export interface LinkResponse {
  type: string;
  link: Link;
  message?: string;
}
