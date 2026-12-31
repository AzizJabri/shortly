import { User } from '../user';
import { MessageResponse } from './message-response';

export interface Tokens {
  access_token: string;
  refresh_token: string;
}

export interface LoginResponse extends Tokens {
  type: string;
  user: User;
}

export interface RefreshResponse {
  type: string;
  access_token: string;
}

export interface ChangePasswordResponse extends MessageResponse, Tokens {}
