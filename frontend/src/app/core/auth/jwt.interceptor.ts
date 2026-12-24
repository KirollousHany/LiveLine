import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

// Chain of Responsibility pattern: attaches JWT Bearer token to protected API requests in one place.
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  const needsAuth = req.url.includes('/api/org/') || req.url.includes('/api/admin/');

  if (token && needsAuth) {
    return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }

  return next(req);
};
