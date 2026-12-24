import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TranslationService } from '../i18n/translation.service';
import { ToastService } from '../ui/toast.service';
import { UserRole } from './auth.models';
import { AuthService } from './auth.service';

export function roleGuard(expectedRole: UserRole): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const toast = inject(ToastService);
    const i18n = inject(TranslationService);

    const sessionState = auth.ensureValidSession();
    if (sessionState !== 'valid') {
      if (sessionState === 'expired') {
        toast.show(i18n.t('sessionExpired'), 'warning');
      }
      return router.createUrlTree(['/org/login']);
    }

    if (auth.role() !== expectedRole) {
      return router.createUrlTree([auth.role() === 'Admin' ? '/admin' : '/org/dashboard']);
    }

    return true;
  };
}
