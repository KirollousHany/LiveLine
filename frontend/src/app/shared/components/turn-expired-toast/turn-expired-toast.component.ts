import { Component, inject, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslationService } from '../../../core/i18n/translation.service';

/**
 * Presentational (Dumb) Component: reusable expired-turn pop-up toast
 * shared by both OrgDashboardComponent and OrgQueueControlComponent.
 */
@Component({
  selector: 'll-turn-expired-toast',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="toast-container position-fixed top-0 p-3 ll-toast-layer">
      <div class="toast show border border-warning shadow-lg rounded-4 bg-white" role="alertdialog" aria-live="assertive">
        <div class="toast-header bg-warning-subtle text-dark border-0 rounded-top-4 d-flex align-items-center justify-content-between">
          <div class="fw-bold small">
            <span class="badge text-bg-dark tabular-nums me-1">#{{ queueId() }}</span>
            {{ queueTitle() }} — {{ i18n.t('turnExpiredTitle', { turn: currentTurn() }) }}
          </div>
          <button type="button" class="btn-close" (click)="dismiss.emit()" aria-label="Close"></button>
        </div>

        <div class="toast-body p-3">
          <p class="small text-secondary mb-2">{{ i18n.t('turnExpiredPrompt') }}</p>

          <button
            type="button"
            class="btn btn-primary btn-sm w-100 fw-semibold mb-3"
            [disabled]="isSaving()"
            (click)="advance.emit()"
          >
            {{ i18n.t('nextTurnBtn') }}
          </button>

          <div class="border-top pt-2">
            <div class="small fw-semibold text-secondary mb-2">{{ i18n.t('stillInsideLabel') }}</div>

            <div class="d-flex align-items-center gap-1 mb-2">
              @for (min of presets; track min) {
                <button
                  type="button"
                  class="btn btn-sm rounded-pill px-2 py-1 fw-semibold"
                  [class.btn-warning]="extraMinutesControl.value === min"
                  [class.btn-light]="extraMinutesControl.value !== min"
                  (click)="extraMinutesControl.setValue(min)"
                >
                  +{{ min }}
                </button>
              }

              <input
                type="number"
                min="1"
                max="60"
                class="form-control form-control-sm tabular-nums"
                style="max-width: 70px;"
                [formControl]="extraMinutesControl"
              />
            </div>

            <button
              type="button"
              class="btn btn-warning btn-sm w-100 fw-semibold"
              [disabled]="isSaving() || extraMinutesControl.invalid"
              (click)="onExtend()"
            >
              {{ i18n.t('addTimeBtn') }} (+{{ extraMinutesControl.value }} {{ i18n.t('minutesShort') }})
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .ll-toast-layer {
      z-index: 1080;
      margin-top: 3.5rem;
      inset-inline-end: 0;
    }
  `
})
export class TurnExpiredToastComponent {
  protected readonly i18n = inject(TranslationService);
  protected readonly presets = [5, 10, 15] as const;

  readonly queueId = input.required<number>();
  readonly queueTitle = input.required<string>();
  readonly currentTurn = input.required<number>();
  readonly isSaving = input<boolean>(false);

  readonly advance = output<void>();
  readonly extend = output<number>();
  readonly dismiss = output<void>();

  protected readonly extraMinutesControl = new FormControl<number>(5, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(1), Validators.max(60)]
  });

  protected onExtend(): void {
    if (this.extraMinutesControl.invalid) return;
    this.extend.emit(Number(this.extraMinutesControl.value));
  }
}
