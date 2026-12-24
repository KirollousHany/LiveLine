import { Component, input, output } from '@angular/core';

export type ConfirmVariant = 'danger' | 'primary';

/**
 * Presentational (Dumb) Component: centered modern confirmation modal
 * reused for Delete Organization, Finish/Cancel Queue, and Sign Out.
 */
@Component({
  selector: 'll-confirm-modal',
  standalone: true,
  template: `
    <div class="ll-modal-backdrop d-flex align-items-center justify-content-center p-3" (click)="cancel.emit()">
      <div
        class="card border-0 shadow-lg rounded-4 bg-white ll-confirm-card position-relative"
        role="alertdialog"
        aria-modal="true"
        (click)="$event.stopPropagation()"
      >
        <button
          type="button"
          class="btn-close position-absolute top-0 ll-close-btn"
          (click)="cancel.emit()"
          aria-label="Close"
        ></button>

        <div class="card-body p-4 text-center">
          <div
            class="ll-icon-ring mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
            [class.ll-ring-danger]="variant() === 'danger'"
            [class.ll-ring-primary]="variant() === 'primary'"
          >
            @if (variant() === 'danger') {
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            }
          </div>

          <h2 class="h5 fw-bold mb-2">{{ title() }}</h2>
          @if (description()) {
            <p class="small text-secondary mb-4">{{ description() }}</p>
          }

          <div class="row g-2">
            <div class="col-6">
              <button
                type="button"
                class="btn btn-light border w-100 fw-semibold py-2"
                [disabled]="isBusy()"
                (click)="cancel.emit()"
              >
                {{ cancelText() }}
              </button>
            </div>
            <div class="col-6">
              <button
                type="button"
                class="btn w-100 fw-semibold py-2"
                [class.btn-danger]="variant() === 'danger'"
                [class.btn-primary]="variant() === 'primary'"
                [disabled]="isBusy()"
                (click)="confirm.emit()"
              >
                {{ confirmText() }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .ll-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1090;
      background-color: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
    }

    .ll-confirm-card {
      width: 100%;
      max-width: 380px;
    }

    .ll-close-btn {
      inset-inline-end: 1rem;
      margin-top: 1rem;
    }

    .ll-icon-ring {
      width: 52px;
      height: 52px;
      border-radius: 50%;
    }

    .ll-ring-danger {
      background-color: #fee2e2;
      color: #dc2626;
      box-shadow: 0 0 0 8px #fef2f2;
    }

    .ll-ring-primary {
      background-color: var(--brand-primary-soft);
      color: var(--brand-primary);
      box-shadow: 0 0 0 8px #f0fdfa;
    }
  `
})
export class ConfirmModalComponent {
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly confirmText = input<string>('Confirm');
  readonly cancelText = input<string>('Cancel');
  readonly variant = input<ConfirmVariant>('primary');
  readonly isBusy = input<boolean>(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
