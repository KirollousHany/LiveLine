import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'warning' | 'danger' | 'success';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _message = signal<string | null>(null);
  private readonly _variant = signal<ToastVariant>('warning');
  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly message = this._message.asReadonly();
  readonly variant = this._variant.asReadonly();

  show(message: string, variant: ToastVariant = 'warning', durationMs = 4000): void {
    this.dismiss();
    this._variant.set(variant);
    this._message.set(message);
    this.timer = setTimeout(() => this._message.set(null), durationMs);
  }

  dismiss(): void {
    this._message.set(null);
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
