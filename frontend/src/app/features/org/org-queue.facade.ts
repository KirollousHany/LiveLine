import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API_BASE_URL } from '../../core/config/api.config';
import {
  AddQueueEntryRequest,
  AdvanceTurnRequest,
  CreateQueueRequest,
  OrgQueue,
  UpdateQueueStateRequest
} from './org-queue.models';

/**
 * Reactive Facade Pattern: hides HTTP calls and state signals behind simple methods for UI components.
 */
@Injectable({ providedIn: 'root' })
export class OrgQueueFacade {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/api/org/queues`;

  private readonly _queues = signal<OrgQueue[]>([]);
  private readonly _selectedQueue = signal<OrgQueue | null>(null);
  private readonly _isLoading = signal(false);
  private readonly _isSaving = signal(false);
  private readonly _errorMessage = signal<string | null>(null);

  readonly queues = this._queues.asReadonly();
  readonly selectedQueue = this._selectedQueue.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isCreating = this._isSaving.asReadonly();
  readonly isSaving = this._isSaving.asReadonly();
  readonly errorMessage = this._errorMessage.asReadonly();

  loadActiveQueues(): void {
    this._isLoading.set(true);
    this._errorMessage.set(null);

    this.http.get<OrgQueue[]>(`${this.baseUrl}/active`).subscribe({
      next: (items) => {
        this._queues.set(items);
        this._isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this._isLoading.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  loadQueueById(queueId: number, onLoaded?: (queue: OrgQueue) => void): void {
    this._isLoading.set(true);
    this._errorMessage.set(null);

    this.http.get<OrgQueue>(`${this.baseUrl}/${queueId}`).subscribe({
      next: (queue) => {
        this._selectedQueue.set(queue);
        this._isLoading.set(false);
        onLoaded?.(queue);
      },
      error: (err: HttpErrorResponse) => {
        this._selectedQueue.set(null);
        this._isLoading.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  createQueue(request: CreateQueueRequest, onSuccess: (created: OrgQueue) => void): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.post<OrgQueue>(this.baseUrl, request).subscribe({
      next: (created) => {
        this._queues.update((list) => [created, ...list]);
        this._isSaving.set(false);
        onSuccess(created);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  advanceTurn(queueId: number, step: 1 | -1, onSuccess?: (updated: OrgQueue) => void): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);
    const body: AdvanceTurnRequest = { step };

    this.http.post<OrgQueue>(`${this.baseUrl}/${queueId}/advance`, body).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  extendTurn(queueId: number, extraMinutes: number, onSuccess?: (updated: OrgQueue) => void): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.post<OrgQueue>(`${this.baseUrl}/${queueId}/extend-turn`, { extraMinutes }).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  updateState(
    queueId: number,
    request: UpdateQueueStateRequest,
    onSuccess?: (updated: OrgQueue) => void
  ): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.patch<OrgQueue>(`${this.baseUrl}/${queueId}/state`, request).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  addEntry(
    queueId: number,
    request: AddQueueEntryRequest,
    onSuccess?: (updated: OrgQueue) => void
  ): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.post<OrgQueue>(`${this.baseUrl}/${queueId}/entries`, request).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  updateEntry(
    queueId: number,
    entryId: number,
    request: AddQueueEntryRequest,
    onSuccess?: (updated: OrgQueue) => void
  ): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.put<OrgQueue>(`${this.baseUrl}/${queueId}/entries/${entryId}`, request).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  deleteEntry(
    queueId: number,
    entryId: number,
    onSuccess?: (updated: OrgQueue) => void
  ): void {
    this._isSaving.set(true);
    this._errorMessage.set(null);

    this.http.delete<OrgQueue>(`${this.baseUrl}/${queueId}/entries/${entryId}`).subscribe({
      next: (updated) => {
        this.syncUpdatedQueue(updated);
        this._isSaving.set(false);
        onSuccess?.(updated);
      },
      error: (err: HttpErrorResponse) => {
        this._isSaving.set(false);
        this._errorMessage.set(this.extractError(err));
      }
    });
  }

  private syncUpdatedQueue(updated: OrgQueue): void {
    this._selectedQueue.set(updated);
    this._queues.update((list) => list.map((q) => (q.id === updated.id ? updated : q)));
  }

  private extractError(err: HttpErrorResponse): string {
    const detail = (err.error as { detail?: string } | null)?.detail;
    return detail ?? 'Something went wrong. Please try again.';
  }
}
