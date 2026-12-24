import { Component, computed, inject, input } from '@angular/core';
import { TranslationService } from '../../../core/i18n/translation.service';
import { TranslationKey } from '../../../core/i18n/translations';
import { QueueStatus } from '../../../features/org/org-queue.models';

interface StatusStyle {
  labelKey: TranslationKey;
  bg: string;
  color: string;
  pulse: boolean;
}

// Open/Closed Principle: add new statuses here without modifying template if/else chains.
const STATUS_MAP: Record<QueueStatus, StatusStyle> = {
  NotStarted: { labelKey: 'statusNotStarted', bg: '#f1f5f9', color: '#475569', pulse: false },
  InProgress: { labelKey: 'statusInProgress', bg: 'var(--status-live-bg)', color: 'var(--status-live-text)', pulse: true },
  Delayed: { labelKey: 'statusDelayed', bg: 'var(--status-delay-bg)', color: 'var(--status-delay-text)', pulse: false },
  Cancelled: { labelKey: 'statusCancelled', bg: 'var(--status-cancel-bg)', color: 'var(--status-cancel-text)', pulse: false },
  Finished: { labelKey: 'statusFinished', bg: 'var(--status-finish-bg)', color: 'var(--status-finish-text)', pulse: false }
};

/**
 * Presentational (Dumb) Component: renders a semantic queue status pill.
 */
@Component({
  selector: 'll-status-badge',
  standalone: true,
  template: `
    <span
      class="badge rounded-pill d-inline-flex align-items-center gap-2 px-3 py-2 fw-semibold"
      [style.background-color]="meta().bg"
      [style.color]="meta().color"
    >
      @if (meta().pulse) {
        <span class="ll-pulse-dot" aria-hidden="true"></span>
      }
      <span>{{ i18n.t(meta().labelKey) }}</span>
    </span>
  `,
  styles: `
    .ll-pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background-color: currentColor;
      animation: llPulse 1.6s infinite;
    }

    @keyframes llPulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.45; transform: scale(0.82); }
    }
  `
})
export class StatusBadgeComponent {
  protected readonly i18n = inject(TranslationService);
  readonly status = input.required<QueueStatus>();
  protected readonly meta = computed(() => STATUS_MAP[this.status()]);
}
