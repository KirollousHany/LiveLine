import { Injectable, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { Subject } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { PublicQueue } from '../../features/public-queue/public-queue.models';

export type HubConnectionState = 'connected' | 'reconnecting' | 'disconnected';

/**
 * Observer Pattern via RxJS Streams: wraps SignalR HubConnection and pushes typed QueueUpdated events.
 */
@Injectable({ providedIn: 'root' })
export class QueueHubService {
  private hubConnection: signalR.HubConnection | null = null;
  private activeQueueId: number | null = null;

  private readonly updates$ = new Subject<PublicQueue>();
  readonly queueUpdates$ = this.updates$.asObservable();

  private readonly _connectionState = signal<HubConnectionState>('disconnected');
  readonly connectionState = this._connectionState.asReadonly();

  async connectAndJoin(queueId: number): Promise<void> {
    this.activeQueueId = queueId;

    if (!this.hubConnection) {
      this.hubConnection = new signalR.HubConnectionBuilder()
        .withUrl(`${API_BASE_URL}/hubs/queue`)
        .withAutomaticReconnect([0, 2000, 5000, 10000])
        .configureLogging(signalR.LogLevel.Warning)
        .build();

      this.hubConnection.on('QueueUpdated', (dto: PublicQueue) => {
        this.updates$.next(dto);
      });

      this.hubConnection.onreconnecting(() => {
        this._connectionState.set('reconnecting');
      });

      this.hubConnection.onreconnected(async () => {
        this._connectionState.set('connected');
        if (this.activeQueueId !== null) {
          await this.invokeJoin(this.activeQueueId);
        }
      });

      this.hubConnection.onclose(() => {
        this._connectionState.set('disconnected');
      });
    }

    if (this.hubConnection.state === signalR.HubConnectionState.Disconnected) {
      try {
        await this.hubConnection.start();
        this._connectionState.set('connected');
      } catch {
        this._connectionState.set('disconnected');
        return;
      }
    }

    if (this.hubConnection.state === signalR.HubConnectionState.Connected) {
      await this.invokeJoin(queueId);
    }
  }

  async leave(queueId: number): Promise<void> {
    if (this.activeQueueId === queueId) {
      this.activeQueueId = null;
    }

    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      try {
        await this.hubConnection.invoke('LeaveQueue', queueId);
      } catch {
        // Ignore leave errors during teardown
      }
    }
  }

  private async invokeJoin(queueId: number): Promise<void> {
    try {
      await this.hubConnection?.invoke('JoinQueue', queueId);
    } catch {
      // Ignore transient join errors
    }
  }
}
