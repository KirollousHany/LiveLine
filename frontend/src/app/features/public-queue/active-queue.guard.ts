import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { API_BASE_URL } from '../../core/config/api.config';
import { TranslationService } from '../../core/i18n/translation.service';
import { ToastService } from '../../core/ui/toast.service';
import { PublicQueueFacade } from './public-queue.facade';
import { PublicQueue } from './public-queue.models';

/**
 * Route Guard: blocks navigation to /q/:id if the queue does not exist
 * or is no longer active (Finished / Cancelled), showing a toast instead.
 */
export const activeQueueGuard: CanActivateFn = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const toast = inject(ToastService);
  const i18n = inject(TranslationService);
  const facade = inject(PublicQueueFacade);

  const rawId = route.paramMap.get('id') ?? '';
  if (!/^[1-9]\d*$/.test(rawId)) {
    toast.show(i18n.t('invalidQueueId'), 'warning');
    return router.createUrlTree(['/']);
  }

  const queueId = Number(rawId);

  return http.get<PublicQueue>(`${API_BASE_URL}/api/public/queues/${queueId}`).pipe(
    map((queue) => {
      if (queue.status === 'Finished' || queue.status === 'Cancelled') {
        toast.show(i18n.t('queueNotActiveToast', { id: queueId }), 'warning');
        return router.createUrlTree(['/']);
      }

      facade.setPrefetchedQueue(queueId, queue);
      return true;
    }),
    catchError((err: HttpErrorResponse) => {
      if (err.status === 429) {
        toast.show(i18n.t('queueRateLimitedDesc'), 'warning');
      } else if (err.status === 0) {
        toast.show(i18n.t('serverUnreachable'), 'danger');
      } else {
        toast.show(i18n.t('queueNotActiveToast', { id: queueId }), 'warning');
      }
      return of(router.createUrlTree(['/']));
    })
  );
};
