import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { usesAccessToken, withAccessToken } from './api-request';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).accessToken;
  return next(token && usesAccessToken(req) ? withAccessToken(req, token) : req);
};
