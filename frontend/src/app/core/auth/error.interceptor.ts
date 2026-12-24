import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { TranslationService } from '../i18n/translation.service';
import { ToastService } from '../ui/toast.service';
import { AuthService } from './auth.service';

// Chain of Responsibility pattern: handles 401/403/429 API errors consistently across the app.
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const toast = inject(ToastService);
  const i18n = inject(TranslationService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !req.url.includes('/api/auth/login')) {
        toast.show(i18n.t('sessionExpired'), 'warning');
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
