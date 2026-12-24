import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { API_BASE_URL } from '../../core/config/api.config';
import { QueueHubService } from '../../core/realtime/queue-hub.service';
import { MyTurnStorageService } from './my-turn-storage.service';
import { PublicQueue } from './public-queue.models';

export type PublicQueueError = 'not-found' | 'rate-limited' | 'error' | null;

/**
 * Reactive Facade Pattern: combines public API data, browser-only My Turn memory,
 * and live countdown / wait-time calculations into clean Signals.
 */
@Injectable({ providedIn: 'root' })
export class PublicQueueFacade {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(MyTurnStorageService);
  private readonly hub = inject(QueueHubService);
  private hubSub: Subscription | null = null;

  private readonly _queue = signal<PublicQueue | null>(null);
  private readonly _myTurn = signal<number | null>(null);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<PublicQueueError>(null);
  private readonly _nowMs = signal<number>(Date.now());

  readonly queue = this._queue.asReadonly();
  readonly myTurn = this._myTurn.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly connectionState = this.hub.connectionState;

  readonly remainingSeconds = computed<number | null>(() => {
    const q = this._queue();
    if (!q || q.status !== 'InProgress' || q.currentTurn <= 0 || !q.turnEndsAtUtc) {
      return null;
    }
    const endMs = new Date(q.turnEndsAtUtc).getTime();
    return Math.max(0, Math.ceil((endMs - this._nowMs()) / 1000));
  });

  readonly remainingFormatted = computed<string | null>(() => {
    const sec = this.remainingSeconds();
    if (sec === null) return null;
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  });

  readonly isMyTurnCancelled = computed<boolean>(() => {
    const q = this._queue();
    const mine = this._myTurn();
    if (!q || mine === null) return false;
    return q.cancelledTurns?.includes(mine) ?? false;
  });

  readonly turnsAhead = computed<number | null>(() => {
    const q = this._queue();
    const mine = this._myTurn();
    if (!q || mine === null) return null;
    if (mine <= q.currentTurn) return 0;

    const cancelledInBetween = (q.cancelledTurns ?? []).filter(
      (t) => t > q.currentTurn && t < mine
    ).length;

    return Math.max(0, mine - q.currentTurn - cancelledInBetween);
  });

  readonly estimatedWaitMinutes = computed<number | null>(() => {
    const q = this._queue();
    const ahead = this.turnsAhead();
    if (!q || ahead === null || ahead <= 0 || q.status === 'Cancelled' || q.status === 'Finished') {
      return null;
    }

    const currentRemainingSec = this.remainingSeconds();
    if (q.status === 'InProgress' && currentRemainingSec !== null) {
      const currentPersonMin = Math.ceil(currentRemainingSec / 60);
      return currentPersonMin + (ahead - 1) * q.estimatedMinutesPerTurn;
    }

    if (q.status === 'NotStarted' || q.status === 'Delayed') {
      const untilStartMin = Math.ceil((this.secondsUntilStart() ?? 0) / 60);
      return untilStartMin + (ahead - 1) * q.estimatedMinutesPerTurn;
    }

    return ahead * q.estimatedMinutesPerTurn;
  });

  readonly effectiveStartTime = computed<Date | null>(() => {
    const q = this._queue();
    if (!q || !q.scheduledStartUtc || (q.status !== 'NotStarted' && q.status !== 'Delayed')) {
      return null;
    }
    const date = new Date(q.scheduledStartUtc);
    if (q.status === 'Delayed' && q.delayMinutes && q.delayMinutes > 0) {
      date.setMinutes(date.getMinutes() + q.delayMinutes);
    }
    return date;
  });

  readonly secondsUntilStart = computed<number | null>(() => {
    const start = this.effectiveStartTime();
    if (!start) return null;
    const diff = Math.ceil((start.getTime() - this._nowMs()) / 1000);
    return diff > 0 ? diff : null;
  });

  readonly startsInFormatted = computed<string | null>(() => {
    const sec = this.secondsUntilStart();
    if (sec === null) return null;
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  });

  loadQueue(queueId: number): void {
    this._isLoading.set(true);
    this._error.set(null);
    this._myTurn.set(this.storage.getTurn(queueId));

    this.http.get<PublicQueue>(`${API_BASE_URL}/api/public/queues/${queueId}`).subscribe({
      next: (data) => {
        this._queue.set(data);
        this._isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this._queue.set(null);
        this._isLoading.set(false);
        if (err.status === 404) {
          this._error.set('not-found');
        } else if (err.status === 429) {
          this._error.set('rate-limited');
        } else {
          this._error.set('error');
        }
      }
    });
  }

  setPrefetchedQueue(queueId: number, data: PublicQueue): void {
    this._error.set(null);
    this._isLoading.set(false);
    this._myTurn.set(this.storage.getTurn(queueId));
    this._queue.set(data);
  }

  applyLiveUpdate(updated: PublicQueue): void {
    this._queue.set(updated);
  }

  startLiveSync(queueId: number): void {
    this.hubSub?.unsubscribe();
    this.hubSub = this.hub.queueUpdates$.subscribe((updated) => {
      if (updated.id === queueId) {
        this._queue.set(updated);
      }
    });
    void this.hub.connectAndJoin(queueId);
  }

  stopLiveSync(queueId: number): void {
    this.hubSub?.unsubscribe();
    this.hubSub = null;
    void this.hub.leave(queueId);
  }

  tickNow(): void {
    this._nowMs.set(Date.now());
  }

  setMyTurn(queueId: number, turn: number): void {
    this._myTurn.set(turn);
    this.storage.saveTurn(queueId, turn);
  }

  clearMyTurn(queueId: number): void {
    this._myTurn.set(null);
    this.storage.clearTurn(queueId);
  }
}
