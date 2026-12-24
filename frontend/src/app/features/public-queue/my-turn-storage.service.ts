import { Injectable } from '@angular/core';

/**
 * Storage Adapter Pattern: wraps browser localStorage access for visitor turn numbers.
 */
@Injectable({ providedIn: 'root' })
export class MyTurnStorageService {
  getTurn(queueId: number): number | null {
    try {
      const raw = localStorage.getItem(this.key(queueId));
      if (raw === null) return null;
      const parsed = Number(raw);
      return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  saveTurn(queueId: number, turn: number): void {
    try {
      localStorage.setItem(this.key(queueId), String(turn));
    } catch {
      // Ignore storage errors in private browsing mode
    }
  }

  clearTurn(queueId: number): void {
    try {
      localStorage.removeItem(this.key(queueId));
    } catch {
      // Ignore storage errors
    }
  }

  private key(queueId: number): string {
    return `liveline:turn:${queueId}`;
  }
}
